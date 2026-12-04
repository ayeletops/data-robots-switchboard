#!/usr/bin/env python3
"""Developer-only: verify the collector's labelled test on a running emulator."""
import argparse
import http.cookiejar
import json
from pathlib import Path
import re
import subprocess
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
PACKAGE = 'org.datarobots.capture'


def run_test(adb, serial, base):
    def command(*args, **kwargs):
        return subprocess.run([str(adb), '-s', serial] + list(args), check=True, capture_output=True, timeout=kwargs.pop('timeout', 30), **kwargs)
    command('wait-for-device', timeout=120)
    deadline = time.time() + 180
    while time.time() < deadline:
        if command('shell', 'getprop', 'sys.boot_completed').stdout.strip() == b'1':
            break
        time.sleep(1)
    else:
        raise RuntimeError('Android did not finish booting in three minutes.')

    cookies = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookies))
    try:
        opener.open(base + '/', timeout=30).read(1)
    except urllib.error.HTTPError:
        pass  # Root pairs the local cookie even if its UI proxy is not ready.
    with opener.open(base + '/api/local-pairing', timeout=10) as response:
        token = json.load(response)['pairingCode']
    with opener.open(base + '/api/capture?after=0', timeout=10) as response:
        baseline = json.load(response)['latestCursor']
    apk = ROOT / 'outputs/notification-capture/data-robots-capture-debug.apk'
    command('install', '-r', str(apk), timeout=90)
    command('shell', 'am', 'force-stop', PACKAGE)
    command('shell', 'run-as', PACKAGE, 'mkdir', '-p', 'shared_prefs')
    prefs = ET.Element('map')
    registry = json.loads((Path(__file__).parent / 'outlets.json').read_text(encoding='utf-8'))
    selected_packages = '\n'.join(outlet['packageId'] for outlet in registry['outlets'])
    for key, value in [('endpoint', 'http://10.0.2.2:8766'), ('token', token),
                       ('packages', selected_packages)]:
        ET.SubElement(prefs, 'string', {'name': key}).text = value
    # Pairing secret is sent on stdin directly to private Android preferences;
    # never written in source, host arguments, a screenshot, or test output.
    command('shell', 'run-as', PACKAGE, 'tee', 'shared_prefs/capture.xml', input=ET.tostring(prefs, encoding='utf-8'))
    command('shell', 'pm', 'grant', PACKAGE, 'android.permission.POST_NOTIFICATIONS')
    command('shell', 'cmd', 'notification', 'allow_listener', PACKAGE + '/.CaptureService')
    command('shell', 'am', 'start', '-n', PACKAGE + '/.MainActivity')
    time.sleep(2)
    target = None
    for _ in range(5):
        command('shell', 'uiautomator', 'dump', '/sdcard/data-robots-window.xml')
        xml = command('exec-out', 'cat', '/sdcard/data-robots-window.xml').stdout
        tree = ET.fromstring(xml)
        password_nodes = [n for n in tree.iter('node') if n.get('password') == 'true']
        if not password_nodes or any(token in n.get('text', '') for n in password_nodes):
            raise RuntimeError('The pairing-code field did not retain its password masking.')
        target = next((n for n in tree.iter('node') if n.get('text') == 'Send labelled connection test'), None)
        if target is not None:
            break
        command('shell', 'input', 'swipe', '540', '1600', '540', '600', '350')
    if target is None:
        raise RuntimeError('The collector test button was not found on screen.')
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', target.get('bounds', '')))
    command('shell', 'input', 'tap', str((x1+x2)//2), str((y1+y2)//2))
    deadline = time.time() + 35
    caught = None
    while time.time() < deadline:
        with opener.open(base + '/api/capture?after=' + str(baseline), timeout=10) as response:
            events = json.load(response)['events']
        caught = next((e for e in events if e['packageName'] == PACKAGE and e.get('simulated') is True and e['eventType'] != 'removed'), None)
        if caught:
            break
        time.sleep(1)
    if caught is None:
        raise RuntimeError('The simulated notification did not reach the bridge.')
    assert caught['inputKind'] == 'simulated' and caught['selectable'] is True
    command('shell', 'rm', '/sdcard/data-robots-window.xml')
    result = {'status': 'passed', 'device': serial, 'testKind': 'simulated-notification',
              'publisherDeliveryVerified': False, 'apkInstalled': True, 'listenerGranted': True,
              'bridgeReceived': True, 'inputKind': caught['inputKind'], 'cursor': caught['cursor'],
              'pairingCodeMasked': True,
              'packageName': PACKAGE, 'testedAt': int(time.time()*1000)}
    output = ROOT / 'work/notification-capture/emulator-validation.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--adb', type=Path, default=Path.home() / 'Library/Android/sdk/platform-tools/adb')
    parser.add_argument('--serial', default='emulator-5554')
    parser.add_argument('--bridge', default='http://127.0.0.1:8766')
    args = parser.parse_args()
    run_test(args.adb, args.serial, args.bridge)
