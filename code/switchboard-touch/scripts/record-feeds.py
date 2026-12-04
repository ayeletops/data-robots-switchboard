#!/usr/bin/env python3
"""Record genuine RSS observations from the local switchboard API for labelled replay."""
import argparse
import datetime
import hashlib
import json
import math
import os
from pathlib import Path
import signal
import time
import urllib.error
import urllib.parse
import urllib.request

PROJECT = Path(__file__).resolve().parents[3]
DEFAULT_SOURCES = ['ynet', 'n12', 'walla', 'maariv', 'channel14']
MAX_RESPONSE = 8 * 1024 * 1024


def iso(epoch_ms):
    return datetime.datetime.fromtimestamp(epoch_ms / 1000, datetime.timezone.utc).isoformat()


def clock_ms():
    return int(time.time() * 1000)


def fingerprint(item):
    # Poll status, response order and observation time are not source revisions.
    fields = [item.get(key) for key in ('title', 'text', 'body', 'category', 'url', 'publishedAt')]
    return hashlib.sha256(json.dumps(fields, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def fetch_snapshot(api_url, sources, timeout=30):
    parsed = urllib.parse.urlsplit(api_url)
    if parsed.scheme != 'http' or parsed.hostname not in {'127.0.0.1', 'localhost', '::1'} or parsed.username or parsed.password:
        raise ValueError('Use the local HTTP switchboard API; no account credentials belong in this URL.')
    query = urllib.parse.parse_qs(parsed.query)
    query['sources'] = [','.join(sources)]
    url = urllib.parse.urlunsplit((parsed.scheme, parsed.netloc, parsed.path, urllib.parse.urlencode(query, doseq=True), ''))
    request = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'DataRobotsRssRecorder/1.0'})
    try:
        response = urllib.request.urlopen(request, timeout=timeout)
    except urllib.error.HTTPError as error:
        response = error  # A partial/all-source failure can still contain useful status JSON.
    with response:
        body = response.read(MAX_RESPONSE + 1)
        if len(body) > MAX_RESPONSE:
            raise ValueError('The local feed response exceeded 8 MB.')
        payload = json.loads(body)
        if not isinstance(payload, dict):
            raise ValueError('The local feed response must be a JSON object.')
        return response.code, payload


class Recorder:
    def __init__(self, output, sources, interval=30, include_existing=False, api_url='http://127.0.0.1:5173/api/feeds', now=None):
        self.output = Path(output).resolve()
        if not self.output.is_relative_to(PROJECT.resolve()):
            raise ValueError('The recording must stay inside the DATA ROBOTS project.')
        if self.output.suffix.lower() != '.jsonl':
            raise ValueError('Use a .jsonl output filename.')
        self.output.parent.mkdir(parents=True, exist_ok=True)
        self.metadata_path = self.output.with_suffix('.meta.json')
        if self.output.exists() or self.metadata_path.exists():
            raise FileExistsError('Choose a new filename; existing recordings are never overwritten.')
        self.file = self.output.open('x', encoding='utf-8')
        self.sources = list(dict.fromkeys(sources))
        self.latest_fingerprints = {}
        self.include_existing = include_existing
        at = clock_ms() if now is None else now
        self.meta = {'schemaVersion': 1, 'inputKind': 'recorded-rss', 'status': 'recording',
                     'recordingFile': str(self.output.relative_to(PROJECT)), 'startedAt': at, 'startedAtUtc': iso(at),
                     'endedAt': None, 'sources': self.sources, 'pollIntervalSeconds': interval,
                     'includeExisting': include_existing, 'apiUrl': api_url, 'eventCount': 0, 'newItemCount': 0,
                     'revisionCount': 0, 'startupBacklogCount': 0, 'baselines': {}, 'polls': [],
                     'semantics': 'Genuine RSS content, not app pushes. Arrival/capture times are local observation times. Publication times stay separate. Replay uses recorded relative observation timing; no speed change is applied by this recorder.',
                     'limits': 'A polling recording cannot establish every publisher item or exact original send time. Entries can appear and disappear between polls. Per-source errors and collection gaps are retained.'}
        self.flush()

    def flush(self):
        self.file.flush()
        os.fsync(self.file.fileno())
        temporary = self.metadata_path.with_suffix('.json.tmp')
        temporary.write_text(json.dumps(self.meta, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        temporary.replace(self.metadata_path)

    def poll(self, payload, at, started_at=None, http_status=200, error=None):
        statuses = payload.get('sources', []) if isinstance(payload, dict) else []
        items = payload.get('items', []) if isinstance(payload, dict) else []
        if not isinstance(statuses, list) or not isinstance(items, list):
            statuses, items, error = [], [], 'The local API returned an invalid feed schema.'
        statuses = [s for s in statuses if isinstance(s, dict) and s.get('id') in self.sources]
        observed = {'requestedAt': at if started_at is None else started_at, 'observedAt': at,
                    'observedAtUtc': iso(at), 'apiCheckedAt': payload.get('checkedAt') if isinstance(payload, dict) else None,
                    'httpStatus': http_status, 'sources': statuses, 'recordedEvents': 0}
        if error:
            observed['error'] = str(error)[:1000]
        elif isinstance(payload, dict) and payload.get('error'):
            observed['error'] = str(payload['error'])[:1000]
        success = {s['id'] for s in statuses if s.get('ok') is True}
        missing = [s for s in self.sources if not any(status.get('id') == s for status in statuses)]
        if missing:
            observed['missingSourceStatuses'] = missing
        for source in self.sources:
            if source not in success:
                continue
            source_items = [item for item in items if isinstance(item, dict) and item.get('source') == source and item.get('id') and (item.get('title') or item.get('text'))]
            first_success = source not in self.meta['baselines']
            if first_success:
                self.meta['baselines'][source] = {'observedAt': at, 'observedAtUtc': iso(at),
                    'apiCheckedAt': observed['apiCheckedAt'], 'itemCount': len(source_items), 'items': source_items}
            for item in source_items:
                identity = (source, str(item['id']))
                version = fingerprint(item)
                prior = self.latest_fingerprints.get(identity)
                if prior == version:
                    continue
                self.latest_fingerprints[identity] = version
                if first_success and not self.include_existing:
                    continue
                context = 'startup-baseline' if first_success else 'newly-observed'
                revision = prior is not None
                title = str(item.get('title') or item.get('text'))
                record = {'externalId': str(item['id']), 'source': 'rss',
                          'outlet': str(item.get('sourceName') or source), 'title': title, 'text': title,
                          'category': str(item.get('category') or 'unclassified'),
                          'publishedAt': item.get('publishedAt'), 'url': item.get('url'),
                          'arrivedAt': at, 'capturedAt': at,
                          'raw': {'sourceItem': item, 'inputMode': 'recorded-rss', 'captureContext': context,
                                  'sourceId': source, 'sourceFingerprint': version, 'revision': revision,
                                  'apiCheckedAt': observed['apiCheckedAt']}}
                self.file.write(json.dumps(record, ensure_ascii=False) + '\n')
                self.meta['eventCount'] += 1
                self.meta['startupBacklogCount' if first_success else 'revisionCount' if revision else 'newItemCount'] += 1
                observed['recordedEvents'] += 1
        self.meta['polls'].append(observed)
        self.flush()
        return observed

    def close(self, status='completed', at=None):
        if self.file.closed:
            return
        ended = clock_ms() if at is None else at
        self.meta.update(status=status, endedAt=ended, endedAtUtc=iso(ended), elapsedSeconds=max(0, (ended-self.meta['startedAt'])/1000))
        self.flush()
        self.file.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sources', default=','.join(DEFAULT_SOURCES), help='Comma-separated connected source IDs.')
    parser.add_argument('--minutes', type=float, default=30, help='Bounded capture duration; default 30 minutes.')
    parser.add_argument('--interval', type=float, default=30, help='Seconds between polls; default 30.')
    parser.add_argument('--once', action='store_true', help='Take one snapshot and stop; default snapshot is metadata baseline only.')
    parser.add_argument('--include-existing', action='store_true', help='Include first snapshots as clearly labelled startup backlog; not fresh arrivals.')
    parser.add_argument('--output', type=Path, help='New .jsonl path relative to project root; default outputs/recordings/rss-UTCSTAMP.jsonl.')
    parser.add_argument('--api-url', default='http://127.0.0.1:5173/api/feeds')
    args = parser.parse_args()
    if not math.isfinite(args.interval) or not math.isfinite(args.minutes) or args.interval <= 0 or (not args.once and args.minutes <= 0):
        parser.error('Use a positive interval and duration, or --once.')
    sources = [value.strip() for value in args.sources.split(',') if value.strip()]
    if not sources or any(not value.replace('-', '').replace('_', '').isalnum() for value in sources):
        parser.error('Provide comma-separated source IDs.')
    at = clock_ms()
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%SZ')
    output = args.output or Path('outputs/recordings') / ('rss-' + stamp + '.jsonl')
    output = output if output.is_absolute() else PROJECT / output
    recorder = Recorder(output, sources, args.interval, args.include_existing, args.api_url, at)
    recorder.meta['recordingMode'] = 'startup-snapshot' if args.once and args.include_existing else 'baseline-check' if args.once else 'observed-rss'
    if args.once and args.include_existing:
        recorder.meta['startupSnapshotWarning'] = 'This is genuine existing RSS content observed in one snapshot. Shared observation times are not evidence of a natural simultaneous publisher-notification burst; do not present this as a live-arrival class recording.'
    print('Recording genuine RSS observations to', output.relative_to(PROJECT), flush=True)
    print('Existing headlines are ' + ('included as labelled startup backlog.' if args.include_existing else 'saved as metadata baselines only.'), flush=True)
    stop_at = time.monotonic() + args.minutes * 60
    next_poll = time.monotonic()
    status = 'completed'
    def interrupted(signum, frame):
        raise KeyboardInterrupt()
    signal.signal(signal.SIGTERM, interrupted)
    try:
        while True:
            requested = clock_ms()
            try:
                code, payload = fetch_snapshot(args.api_url, sources)
                result = recorder.poll(payload, clock_ms(), requested, code)
            except (urllib.error.URLError, OSError, ValueError) as error:
                result = recorder.poll({}, clock_ms(), requested, None, type(error).__name__ + ': local feed API unavailable or invalid')
            good = sum(s.get('ok') is True for s in result['sources'])
            print('%s | %s/%s sources responding | %s events this poll | %s total' %
                  (result['observedAtUtc'], good, len(sources), result['recordedEvents'], recorder.meta['eventCount']), flush=True)
            if args.once or time.monotonic() >= stop_at:
                break
            next_poll = max(next_poll + args.interval, time.monotonic())
            delay = min(next_poll, stop_at) - time.monotonic()
            if delay > 0:
                time.sleep(delay)
            if time.monotonic() >= stop_at:
                break
    except KeyboardInterrupt:
        status = 'interrupted'
    finally:
        recorder.close(status)
    print('Saved %s events and %s poll records. Metadata: %s' %
          (recorder.meta['eventCount'], len(recorder.meta['polls']), recorder.metadata_path.relative_to(PROJECT)))
    if recorder.meta['eventCount'] == 0:
        print('No replay events were observed. Baselines/errors remain in the metadata; no news was fabricated.')


if __name__ == '__main__':
    main()
