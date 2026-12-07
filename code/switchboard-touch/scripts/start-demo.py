#!/usr/bin/env python3
"""Start the screen server and paired Mac bridge together. No third-party packages."""
from pathlib import Path
import signal,subprocess,sys,time,urllib.request

project=Path(__file__).resolve().parents[3]
ui=project/'code'/'switchboard-touch'
bridge=project/'code'/'notification-capture'/'bridge.py'
children=[]

def alive(url):
    try:
        with urllib.request.urlopen(url,timeout=1) as r:return r.status==200
    except Exception:return False

def shutdown(*_):
    for child in reversed(children):
        if child.poll() is None:child.terminate()
    for child in reversed(children):
        try:child.wait(timeout=4)
        except subprocess.TimeoutExpired:child.kill()
    raise SystemExit(0)

for sig in (signal.SIGINT,signal.SIGTERM):signal.signal(sig,shutdown)
subprocess.run(['node','scripts/build-prototype.mjs'],cwd=ui,check=True)
if not alive('http://127.0.0.1:8810/api/health'):
    children.append(subprocess.Popen(['node','scripts/dev.mjs','--port','8810'],cwd=ui))
    for _ in range(40):
        if alive('http://127.0.0.1:8810/api/health'):break
        if children[-1].poll() is not None:shutdown()
        time.sleep(.25)
if not alive('http://127.0.0.1:8766/health'):
    children.append(subprocess.Popen([sys.executable,str(bridge),'--host','0.0.0.0','--no-print-token','--ui-proxy','http://127.0.0.1:8810'],cwd=project))
    for _ in range(40):
        if alive('http://127.0.0.1:8766/health'):break
        if children[-1].poll() is not None:shutdown()
        time.sleep(.25)
print('\nSwitchboard is ready: http://127.0.0.1:8766/')
print('For the TV: use this Mac’s network address on port 8766, then pair at /pair.')
print('Keep this window open. Press Control-C to stop only services started by this launcher.\n')
try:
    while True:
        if any(p.poll() is not None for p in children):
            print('A demo service stopped. Check the message above.');shutdown()
        time.sleep(1)
except KeyboardInterrupt:shutdown()
