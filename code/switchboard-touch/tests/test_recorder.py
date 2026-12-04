"""Recorder fixtures are synthetic test data, never publisher-attributed demo files."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import http.server
import threading

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/record-feeds.py'
spec = importlib.util.spec_from_file_location('rss_recorder', SCRIPT)
recorder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recorder)


def item(identifier='fixture:one', text='Synthetic fixture text', source='fixture'):
    return {'id':identifier,'source':source,'sourceName':'Synthetic fixture — test only','title':text,
            'text':text,'body':'Synthetic fixture body','category':'unclassified','publishedAt':'2026-12-01T10:00:00Z','url':'https://example.test/'+identifier}


def snapshot(items, statuses=None):
    return {'checkedAt':'2026-12-04T10:00:00Z','items':items,
            'sources':statuses if statuses is not None else [{'id':'fixture','name':'Synthetic fixture','ok':True,'count':len(items)}]}


class RecorderTests(unittest.TestCase):
    def setUp(self):
        folder = recorder.PROJECT / 'work/recorder-check'
        folder.mkdir(parents=True,exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=folder)
        self.path = Path(self.temp.name) / 'fixture.jsonl'
        self.r = recorder.Recorder(self.path,['fixture'],now=1000)
    def tearDown(self):
        self.r.close(at=100000)
        self.temp.cleanup()
    def events(self): return [json.loads(line) for line in self.path.read_text().splitlines()]

    def test_baseline_excluded_new_observation_keeps_source_time(self):
        self.r.poll(snapshot([item()]),2000)
        self.assertEqual(self.events(),[])
        self.assertEqual(self.r.meta['baselines']['fixture']['itemCount'],1)
        self.r.poll(snapshot([item('fixture:two'),item()]),32000)
        row=self.events()[0]
        self.assertEqual(row['arrivedAt'],32000)
        self.assertEqual(row['capturedAt'],32000)
        self.assertEqual(row['publishedAt'],'2026-12-01T10:00:00Z')
        self.assertEqual(row['source'],'rss')
        self.assertEqual(row['raw']['captureContext'],'newly-observed')
        self.assertEqual(row['raw']['sourceItem']['body'],'Synthetic fixture body')

    def test_late_first_success_is_a_baseline_not_false_new_arrivals(self):
        self.r.poll(snapshot([], [{'id':'fixture','ok':False,'error':'Fixture outage'}]),2000,http_status=502)
        self.r.poll(snapshot([item()]),32000)
        self.assertEqual(self.events(),[])
        self.assertEqual(self.r.meta['baselines']['fixture']['observedAt'],32000)
        self.assertEqual(self.r.meta['polls'][0]['sources'][0]['error'],'Fixture outage')

    def test_retries_dedup_but_revision_and_reversion_keep_same_id(self):
        self.r.poll(snapshot([item()]),2000)
        self.r.poll(snapshot([item()]),32000)
        self.r.poll(snapshot([item(text='Changed synthetic fixture')]),62000)
        self.r.poll(snapshot([item(text='Changed synthetic fixture')]),92000)
        self.r.poll(snapshot([item()]),122000)
        rows=self.events()
        self.assertEqual(len(rows),2)
        self.assertEqual(rows[0]['externalId'],rows[1]['externalId'])
        self.assertTrue(all(r['raw']['revision'] for r in rows))
        self.assertEqual(self.r.meta['revisionCount'],2)

    def test_startup_backlog_is_explicit_and_never_overwritten(self):
        other=Path(self.temp.name)/'backlog.jsonl'
        r=recorder.Recorder(other,['fixture'],include_existing=True,now=1000)
        r.poll(snapshot([item()]),2000)
        r.close(at=3000)
        row=json.loads(other.read_text())
        self.assertEqual(row['raw']['captureContext'],'startup-baseline')
        self.assertEqual(r.meta['startupBacklogCount'],1)
        with self.assertRaises(FileExistsError): recorder.Recorder(other,['fixture'])

    def test_network_gap_is_metadata_not_invented_news_and_close_flushes(self):
        self.r.poll({},2000,http_status=None,error='Fixture network gap')
        self.r.close('interrupted',3000)
        self.assertEqual(self.events(),[])
        meta=json.loads(self.path.with_suffix('.meta.json').read_text())
        self.assertEqual(meta['status'],'interrupted')
        self.assertEqual(meta['polls'][0]['error'],'Fixture network gap')
        self.assertEqual(meta['polls'][0]['missingSourceStatuses'],['fixture'])

    def test_real_http_fixture_transport_and_bounded_local_origin(self):
        class Handler(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                body=json.dumps(snapshot([item()])).encode()
                self.send_response(200);self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
            def log_message(self,*args): pass
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        try:
            code,payload=recorder.fetch_snapshot('http://127.0.0.1:%s/api/feeds'%server.server_port,['fixture'])
            self.assertEqual(code,200);self.r.poll(payload,2000)
            self.assertEqual(self.r.meta['baselines']['fixture']['itemCount'],1)
            with self.assertRaises(ValueError): recorder.fetch_snapshot('https://example.test/api/feeds',['fixture'])
        finally:
            server.shutdown();server.server_close();thread.join()


if __name__ == '__main__': unittest.main()
