"""Rebuild the small CC0 acoustic sample bank (macOS afconvert; Python stdlib)."""
from array import array
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from urllib.parse import quote
import wave

ROOT = Path(__file__).resolve().parents[3]
APP = ROOT / 'code/switchboard-touch'
REFERENCE = ROOT / 'references/instruments'
WORK = ROOT / 'work/instruments'
DEST = APP / 'public/audio/instruments'


def fetch(url, target):
    if not target.exists():
        subprocess.run(['curl', '-fsSL', '--retry', '2', '--max-time', '90', url, '-o', str(target)], check=True)


def main():
    manifest = json.loads((REFERENCE / 'manifest.json').read_text())
    for folder in [WORK / 'originals', WORK / 'converted', DEST]:
        folder.mkdir(parents=True, exist_ok=True)
    base = 'https://raw.githubusercontent.com/sgossner/VCSL/' + manifest['revision'] + '/'
    fetch(base + 'LICENSE', REFERENCE / 'LICENSE-CC0.txt')
    fetch(base + 'README.md', REFERENCE / 'VCSL-README.md')

    def prepare(sample):
        original = WORK / 'originals' / sample['file']
        converted = WORK / 'converted' / sample['file']
        fetch(base + quote(sample['sourcePath'], safe='/'), original)
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@44100', '-c', '1', str(original), str(converted)], check=True)
        with wave.open(str(converted), 'rb') as src:
            assert src.getsampwidth() == 2 and src.getnchannels() == 1
            rate = src.getframerate()
            frames = array('h', src.readframes(src.getnframes()))
        if sys.byteorder != 'little':
            frames.byteswap()
        peak = max(abs(v) for v in frames)
        if peak < 100:
            raise ValueError('Silent recording: ' + sample['file'])
        # Retain 5 ms of lead-in; shorten tails only, preserving the recorded attack.
        onset = next(i for i, v in enumerate(frames) if abs(v) >= peak * .015)
        begin = max(0, onset - int(rate * .005))
        frames = frames[begin:begin + int(rate * 1.6)]
        scale = 27850 / peak
        fade = min(len(frames) // 3, int(rate * .09))
        for i in range(len(frames)):
            envelope = min(1, i / 44, (len(frames) - 1 - i) / fade)
            frames[i] = round(frames[i] * scale * max(0, envelope))
        if sys.byteorder != 'little':
            frames.byteswap()
        output = DEST / sample['file']
        with wave.open(str(output), 'wb') as dst:
            dst.setnchannels(1)
            dst.setsampwidth(2)
            dst.setframerate(rate)
            dst.writeframes(frames.tobytes())
        return {**sample, 'url': '/audio/instruments/' + sample['file'],
                'sourceSha256': hashlib.sha256(original.read_bytes()).hexdigest(),
                'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
                'duration': round(len(frames) / rate, 5)}

    with ThreadPoolExecutor(max_workers=4) as pool:
        manifest['samples'] = list(pool.map(prepare, manifest['samples']))
    manifest['processing'] = 'Mono PCM16 / 44100 Hz; onset trim; peak normalization; max 1.6 s; edge fades. No synthesized instrument audio.'
    (REFERENCE / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    bank = [{k: s[k] for k in ['instrument', 'rootMidi', 'url']} for s in manifest['samples']]
    (APP / 'public/instrument-samples.js').write_text('// Recorded CC0 acoustic instruments. Provenance: references/instruments/manifest.json\nexport const INSTRUMENT_SAMPLES=' + json.dumps(bank, indent=2) + ';\n')
    print(json.dumps({'recordings': len(bank), 'bytes': sum(p.stat().st_size for p in DEST.glob('*.wav'))}))


if __name__ == '__main__':
    main()
