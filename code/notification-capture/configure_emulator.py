#!/usr/bin/env python3
"""Create the local, disposable Google Play virtual phone used for capture tests."""
import argparse
from pathlib import Path


def configure(sdk, avd_home, name):
    image = sdk / 'system-images/android-35/google_apis_playstore/arm64-v8a'
    if not (image / 'system.img').exists():
        raise RuntimeError('Run install_sdk.py --emulator first.')
    avd = avd_home / (name + '.avd')
    avd.mkdir(parents=True, exist_ok=True)
    config = {
        'AvdId': name, 'avd.ini.displayname': 'Data Robots — Android 35', 'avd.ini.encoding': 'UTF-8',
        'PlayStore.enabled': 'true', 'abi.type': 'arm64-v8a', 'hw.cpu.arch': 'arm64', 'hw.cpu.ncore': '2',
        'hw.ramSize': '2048', 'hw.gpu.enabled': 'yes', 'hw.gpu.mode': 'auto',
        'hw.keyboard': 'yes', 'hw.mainKeys': 'no', 'hw.lcd.width': '1080', 'hw.lcd.height': '1920',
        'hw.lcd.density': '420', 'hw.initialOrientation': 'Portrait', 'hw.battery': 'yes',
        'hw.camera.back': 'none', 'hw.camera.front': 'none', 'hw.audioInput': 'no', 'hw.audioOutput': 'no',
        'disk.dataPartition.size': '4G', 'image.sysdir.1': str(image) + '/',
        'tag.id': 'google_apis_playstore', 'tag.display': 'Google Play', 'target': 'android-35',
        'skin.dynamic': 'yes', 'skin.name': '1080x1920', 'showDeviceFrame': 'no',
        'runtime.network.latency': 'none', 'runtime.network.speed': 'full',
        'fastboot.forceColdBoot': 'yes', 'fastboot.forceFastBoot': 'no', 'snapshot.present': 'no',
    }
    (avd / 'config.ini').write_text(''.join(k + '=' + v + '\n' for k, v in config.items()), encoding='utf-8')
    (avd_home / (name + '.ini')).write_text('avd.ini.encoding=UTF-8\npath=' + str(avd) + '\ntarget=android-35\n', encoding='utf-8')
    print('Configured virtual phone:', name)
    print('Launch with:', sdk / 'emulator/emulator', '-avd', name, '-no-snapshot -no-audio -memory 2048 -cores 2')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sdk', type=Path, default=Path.home() / 'Library/Android/sdk')
    parser.add_argument('--avd-home', type=Path, default=Path.home() / '.android/avd')
    parser.add_argument('--name', default='Data_Robots_API35')
    args = parser.parse_args()
    configure(args.sdk.resolve(), args.avd_home.resolve(), args.name)
