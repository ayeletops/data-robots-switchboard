#!/usr/bin/env python3
"""Local notification/archive and Hebrew-speech bridge; Python 3.9+, stdlib only."""
import argparse
import hashlib
import hmac
import http.cookies
import http.server
import json
import os
from pathlib import Path
import secrets
import sqlite3
import subprocess
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

PROJECT = Path(__file__).resolve().parents[2]
DEFAULT_STORAGE = PROJECT / 'work' / 'notification-capture'
DEFAULT_PACKAGES = {
    'com.goldtouch.ynet', 'com.channel2.mobile.ui', 'com.haaretz', 'com.walla',
    'com.globalbit.maariv.app', 'com.gaiamobile.channel20', 'com.applicaster.iReshet',
}
PAIR_PAGE = b'''<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect the switchboard</title><style>body{font:20px system-ui;background:#171b1b;color:#eee;max-width:600px;margin:10vh auto;padding:24px}input,button{font:inherit;padding:16px;margin:12px 0;width:100%;box-sizing:border-box}button{background:#e6b964;border:0;border-radius:6px}</style><h1>Connect this screen</h1><p>Enter the pairing code shown in the Mac's bridge terminal. This connects the display to the local notification archive and Hebrew voice.</p><form><label>Pairing code<input type="password" autocomplete="off" required></label><button>Connect</button></form><p id="message"></p><script>document.querySelector('form').onsubmit=async e=>{e.preventDefault();const r=await fetch('/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:document.querySelector('input').value})});if(r.ok)location.href='/';else document.querySelector('#message').textContent='The pairing code was not accepted.'}</script></html>'''


class Bridge:
    def __init__(self, storage=DEFAULT_STORAGE, token=None, origins=(), proxy='http://127.0.0.1:5173', packages=None):
        self.storage = Path(storage).resolve()
        self.storage.mkdir(parents=True, exist_ok=True)
        self.token = token or secrets.token_urlsafe(32)
        self.origins = set(origins)
        self.proxy = proxy.rstrip('/')
        if urllib.parse.urlsplit(self.proxy).hostname not in {'127.0.0.1', 'localhost', '::1'}:
            raise ValueError('The UI proxy must point to a loopback development server.')
        self.packages = set(packages or DEFAULT_PACKAGES)
        self.sessions = {}
        self.lock = threading.RLock()
        self.speech_lock = threading.Lock()
        self.db = self.storage / 'notifications.sqlite3'
        with sqlite3.connect(self.db) as db:
            db.execute('CREATE TABLE IF NOT EXISTS events (cursor INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT UNIQUE NOT NULL, payload TEXT NOT NULL)')
        self.voice = Path('/usr/bin/say').exists() and Path('/usr/bin/afconvert').exists()

    def append(self, data):
        package = str(data.get('packageName', ''))
        simulated = data.get('simulated') is True and package == 'org.datarobots.capture'
        if package not in self.packages and not simulated:
            raise ValueError('This package is not in the configured news-app allowlist.')
        event_type = data.get('eventType', 'posted')
        if event_type not in {'posted', 'updated', 'removed'}:
            raise ValueError('Unknown notification event type.')
        raw = {k: str(data.get(k, ''))[:8000] for k in ('notificationKey', 'title', 'text', 'bigText', 'groupKey', 'channelId')}
        if not raw['notificationKey']:
            raise ValueError('notificationKey is required.')
        for field in ('postedAt', 'capturedAt'):
            if not isinstance(data.get(field), (int, float)) or not 0 < data[field] < 10**15:
                raise ValueError(field + ' must be an epoch-millisecond timestamp.')
        fingerprint = json.dumps([package, raw, 'removed' if event_type == 'removed' else 'upsert', data['postedAt'], data.get('isGroupSummary') is True, simulated], ensure_ascii=False, sort_keys=True)
        event_id = hashlib.sha256(fingerprint.encode()).hexdigest()
        event = dict(raw, eventId=event_id, packageName=package, eventType=event_type,
                     postedAt=int(data['postedAt']), capturedAt=int(data['capturedAt']),
                     receivedAt=int(time.time() * 1000), isGroupSummary=data.get('isGroupSummary') is True,
                     simulated=simulated, inputKind='simulated' if simulated else 'push',
                     selectable=event_type != 'removed' and data.get('isGroupSummary') is not True)
        with self.lock, sqlite3.connect(self.db) as db:
            prior = db.execute('SELECT cursor FROM events WHERE event_id=?', (event_id,)).fetchone()
            if prior:
                return {'cursor': prior[0], 'duplicate': True}
            cur = db.execute('INSERT INTO events(event_id,payload) VALUES (?,?)', (event_id, json.dumps(event, ensure_ascii=False)))
            cursor = cur.lastrowid
        return {'cursor': cursor, 'duplicate': False}

    def events(self, after=0):
        with sqlite3.connect(self.db) as db:
            rows = db.execute('SELECT cursor,payload FROM events WHERE cursor>? ORDER BY cursor LIMIT 500', (after,)).fetchall()
            latest = db.execute('SELECT COALESCE(MAX(cursor),0) FROM events').fetchone()[0]
        return {'events': [dict(json.loads(payload), cursor=cursor) for cursor, payload in rows],
                'nextCursor': rows[-1][0] if rows else after, 'latestCursor': latest, 'hasMore': bool(rows and rows[-1][0] < latest)}

    def speech(self, text):
        if not self.voice:
            raise RuntimeError('The local macOS speech tools are unavailable.')
        digest = hashlib.sha256(('Carmit:' + text).encode()).hexdigest()
        folder = self.storage / 'audio'
        folder.mkdir(exist_ok=True)
        wav = folder / (digest + '.wav')
        with self.speech_lock:
            if wav.exists():
                return wav.read_bytes()
            source = folder / (digest + '.txt')
            aiff = folder / (digest + '.aiff')
            source.write_text(text, encoding='utf-8')
            try:
                subprocess.run(['/usr/bin/say', '-v', 'Carmit', '-f', str(source), '-o', str(aiff)],
                               check=True, capture_output=True, timeout=35)
                subprocess.run(['/usr/bin/afconvert', '-f', 'WAVE', '-d', 'LEI16', str(aiff), str(wav)],
                               check=True, capture_output=True, timeout=15)
                return wav.read_bytes()
            except (subprocess.SubprocessError, OSError):
                wav.unlink(missing_ok=True)
                raise RuntimeError('Local Hebrew speech generation failed. Check the installed Carmit voice.')
            finally:
                source.unlink(missing_ok=True)
                aiff.unlink(missing_ok=True)


def make_handler(state):
    class Handler(http.server.BaseHTTPRequestHandler):
        server_version = 'DataRobotsBridge/1'

        def log_message(self, fmt, *args):
            # Never log request bodies, headers, tokens, or notification contents.
            print('%s %s' % (self.command, urllib.parse.urlsplit(self.path).path))

        def allowed_origin(self):
            origin = self.headers.get('Origin')
            return not origin or origin in state.origins or origin == 'http://' + self.headers.get('Host', '')

        def authorized(self):
            bearer = self.headers.get('Authorization', '')
            if bearer.startswith('Bearer ') and hmac.compare_digest(bearer[7:], state.token):
                return True
            cookie = http.cookies.SimpleCookie()
            try:
                cookie.load(self.headers.get('Cookie', ''))
            except http.cookies.CookieError:
                return False
            session = cookie.get('switchboard_bridge')
            return bool(session and state.sessions.get(session.value, 0) > time.time())

        def respond(self, status, body, content_type='application/json', extra=None):
            if not isinstance(body, bytes):
                body = json.dumps(body, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            if self.headers.get('Origin') and self.allowed_origin():
                self.send_header('Access-Control-Allow-Origin', self.headers['Origin'])
                self.send_header('Access-Control-Allow-Credentials', 'true')
                self.send_header('Vary', 'Origin')
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self):
            if not self.allowed_origin():
                return self.respond(403, {'error': 'Origin is not allowed.'})
            self.respond(204, b'', extra={'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
                                        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
                                        'Access-Control-Allow-Private-Network': 'true'})

        def read_json(self):
            length = int(self.headers.get('Content-Length', '0'))
            if length <= 0 or length > 65536:
                raise ValueError('A JSON request body of at most 64 KB is required.')
            value = json.loads(self.rfile.read(length))
            if not isinstance(value, dict):
                raise ValueError('A JSON object is required.')
            return value

        def do_POST(self):
            if not self.allowed_origin():
                return self.respond(403, {'error': 'Origin is not allowed.'})
            path = urllib.parse.urlsplit(self.path).path
            try:
                if path == '/pair':
                    data = self.read_json()
                    if not hmac.compare_digest(str(data.get('token', '')).encode(), state.token.encode()):
                        return self.respond(401, {'error': 'Pairing code was not accepted.'})
                    session = secrets.token_urlsafe(32)
                    state.sessions[session] = time.time() + 8 * 3600
                    return self.respond(200, {'paired': True}, extra={'Set-Cookie': 'switchboard_bridge=%s; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800' % session})
                if not self.authorized():
                    return self.respond(401, {'error': 'Pair this browser at /pair, or send the collector bearer token.'})
                if path in {'/notifications', '/api/capture'}:
                    return self.respond(200, state.append(self.read_json()))
                if path in {'/speech', '/api/local-voice'}:
                    data = self.read_json()
                    text = str(data.get('text', '')).strip()
                    if not text or len(text) > 1600:
                        raise ValueError('Speech text must be 1–1600 characters.')
                    if data.get('language', 'he') not in {'he', 'he-IL'}:
                        raise ValueError('This local voice endpoint supports Hebrew only.')
                    return self.respond(200, state.speech(text), 'audio/wav')
                self.proxy_request()
            except (ValueError, json.JSONDecodeError):
                self.respond(400, {'error': 'Invalid request fields or JSON.'})
            except RuntimeError as error:
                self.respond(503, {'error': str(error)})

        def do_GET(self):
            parts = urllib.parse.urlsplit(self.path)
            if not self.allowed_origin():
                return self.respond(403, {'error': 'Origin is not allowed.'})
            if parts.path in {'/health', '/api/local-health'}:
                return self.respond(200, {'status': 'ok', 'localBridge': True, 'voice': 'Carmit',
                                          'voiceConfigured': state.voice, 'paired': self.authorized(),
                                          'inputKind': 'push', 'packages': sorted(state.packages)})
            if parts.path == '/pair':
                return self.respond(200, PAIR_PAGE, 'text/html; charset=utf-8')
            if parts.path == '/api/local-pairing':
                if self.client_address[0] not in {'127.0.0.1', '::1'} or not self.authorized():
                    return self.respond(403, {'error': 'Open the switchboard on the Mac first; this code is available only to its paired local browser.'})
                return self.respond(200, {'pairingCode': state.token, 'instructions': 'Use this code in the Android collector or the TV pairing page. Keep it private.'})
            if parts.path in {'/events', '/api/capture'}:
                if not self.authorized():
                    return self.respond(401, {'error': 'Pair this browser at /pair.'})
                try:
                    after = int(urllib.parse.parse_qs(parts.query).get('after', ['0'])[0])
                    if after < 0:
                        raise ValueError()
                    return self.respond(200, state.events(after))
                except ValueError:
                    return self.respond(400, {'error': 'after must be a nonnegative cursor.'})
            if parts.path.startswith('/api/local-'):
                return self.respond(404, {'error': 'Not found.'})
            if not self.authorized():
                if self.client_address[0] in {'127.0.0.1', '::1'}:
                    # The local Mac is trusted to open its own bridge UI.
                    session = secrets.token_urlsafe(32)
                    state.sessions[session] = time.time() + 8 * 3600
                    return self.respond(302, b'', extra={'Location': self.path,
                        'Set-Cookie': 'switchboard_bridge=%s; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800' % session})
                return self.respond(302, b'', extra={'Location': '/pair'})
            self.proxy_request()

        def proxy_request(self):
            try:
                headers = {'Accept': self.headers.get('Accept', '*/*'), 'Accept-Encoding': 'identity'}
                body = None
                if self.command == 'POST':
                    length = int(self.headers.get('Content-Length', '0'))
                    if length < 0 or length > 65536:
                        return self.respond(413, {'error': 'Request body too large.'})
                    body = self.rfile.read(length)
                    headers['Content-Type'] = self.headers.get('Content-Type', 'application/json')
                request = urllib.request.Request(state.proxy + self.path, data=body, headers=headers, method=self.command)
                with urllib.request.urlopen(request, timeout=60) as upstream:
                    body = upstream.read(20 * 1024 * 1024 + 1)
                    if len(body) > 20 * 1024 * 1024:
                        raise ValueError('UI response too large.')
                    return self.respond(upstream.status, body, upstream.headers.get('Content-Type', 'application/octet-stream'))
            except urllib.error.HTTPError as error:
                return self.respond(error.code, error.read(), error.headers.get('Content-Type', 'text/plain'))
            except (urllib.error.URLError, OSError, ValueError):
                return self.respond(502, {'error': 'Start the touchscreen UI development server, then reload.', 'proxy': state.proxy})
    return Handler


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=8766)
    parser.add_argument('--storage', type=Path, default=DEFAULT_STORAGE)
    parser.add_argument('--ui-proxy', default='http://127.0.0.1:5173')
    parser.add_argument('--allow-origin', action='append', default=[])
    parser.add_argument('--package', action='append', default=[], help='Allow an additional verified news-app package (repeatable).')
    parser.add_argument('--no-print-token', action='store_true', help='Keep the pairing code out of process output; view /api/local-pairing from a paired browser on this Mac.')
    args = parser.parse_args()
    token = os.environ.get('SWITCHBOARD_BRIDGE_TOKEN')
    state = Bridge(args.storage, token=token, origins=args.allow_origin, proxy=args.ui_proxy, packages=DEFAULT_PACKAGES | set(args.package))
    server = http.server.ThreadingHTTPServer((args.host, args.port), make_handler(state))
    print('Local switchboard bridge listening on port %s.' % args.port)
    print('Open http://127.0.0.1:%s/ on this Mac; use its LAN IP on the TV.' % args.port)
    if args.no_print_token:
        print('Pairing code is hidden from output. View /api/local-pairing in the paired local Mac browser.')
    else:
        print('Pairing code for Android collector / TV (private; changes on restart unless supplied via environment):')
        print(state.token)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
