import importlib.util
import json
from pathlib import Path
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
import http.server
import io
import re
import wave

spec = importlib.util.spec_from_file_location('bridge', Path(__file__).with_name('bridge.py'))
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)
TEST_TOKEN = 'test-only-pairing-token-not-a-real-credential'


def item(**changes):
    data = {'packageName': 'com.goldtouch.ynet', 'notificationKey': 'test:key:1', 'title': 'כותרת לבדיקה',
            'text': 'טקסט של הודעת בדיקה', 'bigText': '', 'postedAt': 1800000000000,
            'capturedAt': 1800000001000, 'isGroupSummary': False, 'eventType': 'posted'}
    data.update(changes)
    return data


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory(dir=bridge.PROJECT / 'work/notification-capture')
        self.state = bridge.Bridge(self.folder.name, token=TEST_TOKEN)
    def tearDown(self): self.folder.cleanup()

    def test_allowlist_before_persistence(self):
        with self.assertRaises(ValueError): self.state.append(item(packageName='personal.messages'))
        self.assertEqual(self.state.events()['events'], [])

    def test_seven_outlet_registry_matches_both_capture_filters(self):
        source = Path(__file__).parent
        registry = json.loads((source / 'outlets.json').read_text(encoding='utf-8'))['outlets']
        self.assertEqual([o['id'] for o in registry], ['ynet', 'n12', 'haaretz', 'walla', 'maariv', 'channel14', 'channel13'])
        packages = {o['packageId'] for o in registry}
        self.assertEqual(len(packages), 7)
        self.assertTrue(all(o['identityVerified'] and o['officialStoreUrl'].startswith('https://play.google.com/') for o in registry))
        self.assertEqual(packages, bridge.DEFAULT_PACKAGES)
        java = (source / 'android/src/org/datarobots/capture/MainActivity.java').read_text(encoding='utf-8')
        declaration = re.search(r'public static final String DEFAULT_PACKAGES = "([^"]+)";', java).group(1)
        self.assertEqual(set(declaration.split('\\n')), packages)
        for package in packages:
            self.state.append(item(packageName=package))
        self.assertEqual(len(self.state.events()['events']), 7)

    def test_retries_and_duplicate_callbacks_do_not_inflate_archive(self):
        first = self.state.append(item())
        retry = self.state.append(item(capturedAt=1800000002000))
        repost = self.state.append(item(eventType='updated', capturedAt=1800000003000))
        self.assertEqual(first['cursor'], retry['cursor'])
        self.assertTrue(retry['duplicate'])
        self.assertTrue(repost['duplicate'])
        self.assertEqual(len(self.state.events()['events']), 1)

    def test_revision_summary_removal_and_simulation_are_explicit(self):
        self.state.append(item())
        self.state.append(item(eventType='updated', text='כותרת מעודכנת'))
        self.state.append(item(notificationKey='summary', isGroupSummary=True))
        self.state.append(item(eventType='removed'))
        self.state.append(item(packageName='org.datarobots.capture', notificationKey='test', simulated=True))
        events = self.state.events()['events']
        self.assertEqual(len(events), 5)
        self.assertEqual(events[1]['eventType'], 'updated')
        self.assertFalse(events[2]['selectable'])
        self.assertFalse(events[3]['selectable'])
        self.assertEqual(events[4]['inputKind'], 'simulated')
        self.assertEqual([x['cursor'] for x in self.state.events(after=3)['events']], [4, 5])

    def test_archive_survives_restart(self):
        self.state.append(item())
        fresh = bridge.Bridge(self.folder.name, token=TEST_TOKEN)
        self.assertEqual(len(fresh.events()['events']), 1)


class HttpTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory(dir=bridge.PROJECT / 'work/notification-capture')
        self.state = bridge.Bridge(self.folder.name, token=TEST_TOKEN)
        self.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), bridge.make_handler(self.state))
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.url = 'http://127.0.0.1:%s' % self.server.server_address[1]
    def tearDown(self):
        self.server.shutdown(); self.server.server_close(); self.thread.join(); self.folder.cleanup()
    def request(self, path, payload=None, headers=None):
        data = None if payload is None else json.dumps(payload).encode()
        return urllib.request.urlopen(urllib.request.Request(self.url + path, data=data, headers=headers or {}), timeout=10)

    def test_auth_and_allowed_origin(self):
        with self.assertRaises(urllib.error.HTTPError) as caught: self.request('/events')
        self.assertEqual(caught.exception.code, 401)
        with self.assertRaises(urllib.error.HTTPError) as caught:
            self.request('/events', headers={'Authorization': 'Bearer ' + TEST_TOKEN, 'Origin': 'https://unrelated.example'})
        self.assertEqual(caught.exception.code, 403)
        with self.request('/notifications', item(), {'Authorization': 'Bearer ' + TEST_TOKEN}) as response:
            self.assertEqual(json.load(response)['cursor'], 1)
        with self.request('/pair', {'token': TEST_TOKEN}) as response:
            cookie = response.headers['Set-Cookie'].split(';')[0]
            self.assertIn('HttpOnly', response.headers['Set-Cookie'])
        with self.request('/api/capture?after=0', headers={'Cookie': cookie}) as response:
            self.assertEqual(len(json.load(response)['events']), 1)

    def test_pairing_code_never_appears_in_health(self):
        with self.request('/health') as response:
            self.assertNotIn(TEST_TOKEN, response.read().decode())
        with self.assertRaises(urllib.error.HTTPError) as caught: self.request('/pair', {'token': 'קוד לא נכון'})
        self.assertEqual(caught.exception.code, 401)


class SpeechIntegrationTest(unittest.TestCase):
    @unittest.skipUnless(Path('/usr/bin/say').exists(), 'macOS voice test')
    def test_real_hebrew_waveform_and_cache(self):
        with tempfile.TemporaryDirectory(dir=bridge.PROJECT / 'work/notification-capture') as folder:
            state = bridge.Bridge(folder, token=TEST_TOKEN)
            audio = state.speech('זוהי הודעת בדיקה למרכזיית החדשות.')
            self.assertEqual(audio[:4], b'RIFF')
            with wave.open(io.BytesIO(audio), 'rb') as wav:
                self.assertGreater(wav.getnframes(), wav.getframerate())
                self.assertTrue(any(wav.readframes(wav.getnframes())))
            self.assertEqual(state.speech('זוהי הודעת בדיקה למרכזיית החדשות.'), audio)


if __name__ == '__main__':
    (bridge.PROJECT / 'work/notification-capture').mkdir(parents=True, exist_ok=True)
    unittest.main()
