#!/usr/bin/env python3
"""Install the small official SDK subset used by build_android.py (no Android Studio)."""
import argparse
import hashlib
from pathlib import Path
import platform
import shutil
import tempfile
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
import zipfile

REPOSITORY = 'https://dl.google.com/android/repository/'
PACKAGES = [('platforms;android-35', 'platforms/android-35'),
            ('build-tools;35.0.0', 'build-tools/35.0.0'),
            ('platform-tools', 'platform-tools')]


def install(sdk, include_emulator=False):
    # Package metadata and archive checksums come from Google's SDK repository.
    with urllib.request.urlopen(REPOSITORY + 'repository2-3.xml', timeout=45) as response:
        root = ET.fromstring(response.read())
    packages = {e.get('path'): (e, REPOSITORY) for e in root.findall('remotePackage')
                if e.find('channelRef') is None or e.find('channelRef').get('ref') == 'channel-0'}
    selected = list(PACKAGES)
    if include_emulator:
        image_repo = REPOSITORY + 'sys-img/google_apis_playstore/'
        with urllib.request.urlopen(image_repo + 'sys-img2-1.xml', timeout=45) as response:
            images = ET.fromstring(response.read())
        image_id = 'system-images;android-35;google_apis_playstore;arm64-v8a'
        image = next(p for p in images.findall('remotePackage') if p.get('path') == image_id)
        packages[image_id] = (image, image_repo)
        selected.extend([('emulator', 'emulator'), (image_id, 'system-images/android-35/google_apis_playstore/arm64-v8a')])
    for package_id, relative in selected:
        target = sdk / relative
        if (target / 'source.properties').exists():
            print('Already installed:', package_id)
            continue
        package, archive_base = packages[package_id]
        host_arch = 'aarch64' if platform.machine() == 'arm64' else 'x64'
        archive = next(a for a in package.findall('./archives/archive')
                       if a.findtext('host-os') in (None, 'macosx') and a.findtext('host-arch') in (None, host_arch))
        url = archive.findtext('./complete/url')
        size = int(archive.findtext('./complete/size'))
        checksum = archive.find('./complete/checksum')
        algorithm = checksum.get('type', 'sha1')
        expected = checksum.text.strip()
        print('Downloading %s (%.1f MB) from Google.' % (package_id, size / 1000000), flush=True)
        with tempfile.TemporaryDirectory(prefix='data-robots-sdk-') as temporary:
            archive_path = Path(temporary) / 'sdk.zip'
            digest = hashlib.new(algorithm)
            received = 0
            with urllib.request.urlopen(urllib.parse.urljoin(archive_base, url), timeout=90) as response, archive_path.open('wb') as output:
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    output.write(chunk)
                    digest.update(chunk)
                    received += len(chunk)
            if received != size or digest.hexdigest().lower() != expected.lower():
                raise RuntimeError('Google package archive size/checksum did not match metadata.')
            unpack = Path(temporary) / 'unpacked'
            with zipfile.ZipFile(archive_path) as archive_file:
                for entry in archive_file.infolist():
                    resolved = (unpack / entry.filename).resolve()
                    if not resolved.is_relative_to(unpack.resolve()):
                        raise RuntimeError('Archive contains an unsafe path.')
                    archive_file.extract(entry, unpack)
                    permissions = entry.external_attr >> 16
                    if permissions:
                        resolved.chmod(permissions & 0o777)
            children = list(unpack.iterdir())
            source = children[0] if len(children) == 1 and children[0].is_dir() else unpack
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(source, target, dirs_exist_ok=True)
        print('Installed:', package_id, flush=True)
    print('SDK:', sdk)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sdk', type=Path, default=Path.home() / 'Library/Android/sdk')
    parser.add_argument('--emulator', action='store_true', help='Also install the Apple Silicon emulator and Android 35 Google Play image (~2.2 GB).')
    args = parser.parse_args()
    install(args.sdk.resolve(), args.emulator)
