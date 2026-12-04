#!/usr/bin/env python3
"""Build the dependency-free Android collector with Google's SDK and an installed JDK."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).resolve().parent / 'android'
WORK = ROOT / 'work/notification-capture/android-build'
OUTPUT = ROOT / 'outputs/notification-capture'


def run(args, **kwargs):
    subprocess.run([str(a) for a in args], check=True, **kwargs)


def build(sdk, java_home):
    tools = sdk / 'build-tools/35.0.0'
    platform = sdk / 'platforms/android-35/android.jar'
    if not platform.exists() or not (tools / 'aapt2').exists():
        raise RuntimeError('Run install_sdk.py first, or provide --sdk with Android platform 35 and build-tools 35.0.0.')
    java_home = java_home.resolve()
    env = dict(os.environ, JAVA_HOME=str(java_home))
    env['PATH'] = str(java_home / 'bin') + os.pathsep + env.get('PATH', '')
    if WORK.exists():
        shutil.rmtree(WORK)
    for folder in ('classes', 'generated', 'dex'):
        (WORK / folder).mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    unsigned = WORK / 'unsigned.apk'
    run([tools / 'aapt2', 'link', '--debug-mode', '-o', unsigned, '-I', platform, '--manifest', SOURCE / 'AndroidManifest.xml', '--java', WORK / 'generated'], env=env)
    java_sources = sorted((SOURCE / 'src').rglob('*.java')) + sorted((WORK / 'generated').rglob('*.java'))
    run([java_home / 'bin/javac', '--release', '8', '-encoding', 'UTF-8', '-classpath', platform, '-d', WORK / 'classes'] + java_sources, env=env)
    classes = sorted((WORK / 'classes').rglob('*.class'))
    run([tools / 'd8', '--min-api', '26', '--lib', platform, '--output', WORK / 'dex'] + classes, env=env)
    with zipfile.ZipFile(unsigned, 'a', zipfile.ZIP_DEFLATED) as package:
        for dex in (WORK / 'dex').glob('*.dex'):
            package.write(dex, dex.name)
    aligned = WORK / 'aligned.apk'
    run([tools / 'zipalign', '-f', '4', unsigned, aligned], env=env)
    # Debug signing only. The keystore is private local build state, never source.
    key_folder = ROOT / 'work/notification-capture/private'
    key_folder.mkdir(parents=True, exist_ok=True)
    key_folder.chmod(0o700)
    keystore = key_folder / 'debug.keystore'
    if not keystore.exists():
        run([java_home / 'bin/keytool', '-genkeypair', '-keystore', keystore, '-storepass', 'android', '-keypass', 'android',
             '-alias', 'androiddebugkey', '-dname', 'CN=Data Robots Debug', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000'], env=env)
        keystore.chmod(0o600)
    apk = OUTPUT / 'data-robots-capture-debug.apk'
    run([tools / 'apksigner', 'sign', '--ks', keystore, '--ks-key-alias', 'androiddebugkey', '--ks-pass', 'pass:android', '--key-pass', 'pass:android', '--out', apk, aligned], env=env)
    run([tools / 'apksigner', 'verify', '--verbose', apk], env=env)
    print('Built debug APK:', apk)
    return apk


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sdk', type=Path, default=Path.home() / 'Library/Android/sdk')
    parser.add_argument('--java-home', type=Path)
    args = parser.parse_args()
    java_home = args.java_home
    if java_home is None:
        java_home = Path(subprocess.check_output(['/usr/libexec/java_home'], text=True).strip())
    build(args.sdk.resolve(), java_home)
