# Actual Android notification capture and local Hebrew voice

This component collects the notifications that a configured Android device actually receives. It does not claim to capture every push sent by every Israeli outlet. RSS is a separate input. The companion Mac bridge also provides real-time Hebrew text-to-speech with the installed macOS **Carmit** voice, so the local exhibition prototype can speak without a paid API key.

## Delivered and checked

- A dependency-free Android Java app using `NotificationListenerService`, with a configurable news-app allowlist, private on-device SQLite archive, offline retry queue, and a labelled connection-test notification.
- A Python standard-library bridge with an authenticated local archive, cursor-based event endpoint, a same-origin UI proxy, and cached Hebrew WAV generation.
- Signed debug APK at `../../outputs/notification-capture/data-robots-capture-debug.apk`. Compiled against Android 35, minimum Android 8.0 / API 26; v2/v3 signatures verified. It is a development build, not a Play Store release.
- Eight automated checks passed, including the exact seven-outlet registry/filter contract, real Carmit audio generation and cache reuse, archive persistence, exact retry deduplication, revision/group/removal flags, authentication, origin restrictions, and pairing.
- **Verified in a virtual Android phone:** the APK installs and opens; notification access can be enabled; pressing its labelled Hebrew connection-test button produces an Android notification that the native listener forwards to the bridge. The archive records it as `inputKind: "simulated"`, not as a publisher alert. Evidence is saved in `work/notification-capture/emulator-validation.json`.
- **Not yet verified:** installation on the borrowed physical phone, real publisher notification delivery, uninterrupted collection over an exhibition day, TV-browser audio/touch behavior, and audio pronunciation quality heard by a person.

## Run with the touchscreen UI

From the project root, start the touchscreen UI server as described in `../switchboard-touch/README.md`, then:

```sh
python3 code/notification-capture/bridge.py --host 0.0.0.0 --no-print-token
```

The bridge listens on port **8766** and proxies its other UI routes to `http://127.0.0.1:5173`. Open **http://127.0.0.1:8766/** on the Mac. The local Mac browser pairs automatically with an HttpOnly session cookie. No token is embedded in source or stored in the browser's local storage.

On the touch TV, open `http://<Mac-LAN-IP>:8766/` on the same trusted network. It redirects to `/pair` once. To obtain the pairing code, visit **http://127.0.0.1:8766/api/local-pairing** in the already paired browser on the Mac. That endpoint is available only to a paired loopback client; it cannot be retrieved by the TV. Keep the code private. Browser pairing lasts eight hours. A generated code changes when the bridge restarts. For a stable locally managed code, set the `SWITCHBOARD_BRIDGE_TOKEN` environment variable through your process launcher; do not put it in source, a shared document, or a public URL.

The default command without `--no-print-token` prints its new pairing code in the owner's terminal. Avoid using that mode in recordings or shared logs.

Local HTTP transport is intended for a trusted exhibition LAN. Keep the Mac and devices on that LAN; do not expose port 8766 to the public internet. A hosted HTTPS page cannot reliably call this HTTP LAN service because of browser mixed-content/private-network restrictions. Open the local bridge's own UI URL for local capture and Carmit; this keeps UI, audio, and archive requests on one origin. The hosted app uses its separately configured cloud voice route instead.

The bridge storage defaults to `work/notification-capture/notifications.sqlite3` and `work/notification-capture/audio/`, resolved from the project root. These include captured source text and generated audio. Preserve them as project data as appropriate; they are not uploaded by the bridge.

## Install the collector on Android

1. Install your selected official news apps through Google Play. Open each, allow notifications, and choose the alert channels you intend to observe.
2. Transfer `outputs/notification-capture/data-robots-capture-debug.apk` to the phone and install it. Alternatively, with USB debugging enabled and the phone authorizing the Mac, run the installed SDK's `platform-tools/adb install -r` with the APK path.
3. Open **Data Robots Capture**. Set the Mac bridge address to `http://<Mac-LAN-IP>:8766` and paste the private bridge pairing code. Save.
4. Tap **Open notification access** and enable **News notification capture**. Android may require **Allow restricted settings** from the installed app's system information screen first. This is an Android sideload setting, not a permission the app can grant to itself.
5. Use **Send labelled connection test**. On Android 13+, grant the collector notification permission, then tap the test button again. The test is explicitly marked `simulated: true`; it is never presented as a genuine publisher alert.
6. Verify a genuine incoming publisher alert. Compare its Hebrew text on the phone and in the archive. Background the news app, test a bridge outage/reconnection, then test after restarting the phone. Record gaps and settings alongside the session.

For the Android emulator, the special host address is **http://10.0.2.2:8766**. The optional `install_sdk.py --emulator` installs Google's stable Apple Silicon emulator and Android 35 Google Play ARM64 image (about 2.21 GB extra). The configured virtual phone is named **Data_Robots_API35**. It has been booted, paired with the Mac bridge, and used for the explicitly simulated test. Google sign-in and installation of publisher apps have not been performed. A successful simulated test does not verify publisher delivery.

To recreate/launch the installed virtual phone on an Apple Silicon Mac:

```sh
python3 code/notification-capture/install_sdk.py --emulator
python3 code/notification-capture/configure_emulator.py
"$HOME/Library/Android/sdk/emulator/emulator" -avd Data_Robots_API35 -no-snapshot -no-audio -no-metrics -memory 2048 -cores 2
```

The emulator runs as an environment dependency. Its Google Play image and virtual-device state stay under the standard Android SDK / `.android` locations, not in the shared project folder. No Google account credentials are included. Google Play sign-in is a user step before installing official news apps.

The app stores the local pairing code in its private Android preferences (`MODE_PRIVATE`) and disables Android backup. Clearing app data removes the code and the phone's archived events. Notifications from apps outside the allowlist are discarded before persistence or forwarding.

### User-selected seven outlets and verified package identities

- ynet: `com.goldtouch.ynet` — [Google Play](https://play.google.com/store/apps/details?id=com.goldtouch.ynet)
- N12: `com.channel2.mobile.ui` — [Google Play](https://play.google.com/store/apps/details?id=com.channel2.mobile.ui)
- Haaretz: `com.haaretz` — [Google Play](https://play.google.com/store/apps/details?id=com.haaretz)
- Walla: `com.walla` — [Google Play](https://play.google.com/store/apps/details?id=com.walla)
- Maariv: `com.globalbit.maariv.app` — [Google Play](https://play.google.com/store/apps/details?id=com.globalbit.maariv.app)
- Channel 14: `com.gaiamobile.channel20` — [Google Play](https://play.google.com/store/apps/details?id=com.gaiamobile.channel20)
- Channel 13 / current official Reshet 13+ app: `com.applicaster.iReshet` — [Google Play](https://play.google.com/store/apps/details?id=com.applicaster.iReshet)

These are exactly the seven outlets selected by the user. Current official Google Play identities were checked on 4 December 2026 and recorded in `outlets.json`. Identity verification does not establish installation, notification settings, actual alert receipt, or complete publisher coverage. Channel 13's currently listed official Reshet 13+ app emphasizes streaming/entertainment; news-push capability still needs a device test. The historical dedicated `com.news13` listing was inaccessible, so it is not guessed into the allowlist.

Both the Mac bridge's source defaults and a fresh Android installation now use all seven package IDs. Restart an already-running bridge to load changed source defaults. Existing Android preferences are deliberately preserved when an APK is updated; an existing collector installation must explicitly replace and save its allowlist with:

```text
com.goldtouch.ynet
com.channel2.mobile.ui
com.haaretz
com.walla
com.globalbit.maariv.app
com.gaiamobile.channel20
com.applicaster.iReshet
```

Do not clear app data just to change the list: that also removes the phone archive and saved pairing. No publisher app was installed, signed into, or configured while this registry was updated, and no new capture test was generated. The most recent actual readiness audit remains separate in `work/tech-check/android-capture-audit.json`.

Adding a different outlet later requires a user scope change, verification of its current official Play Store package, adding it to the Android allowlist, and launching the bridge with `--package verified.package.name` (repeatable). Enabling every Android permission or every installed app is unnecessary. Linked listings are online references, not offline copies.

## API contract

All event/voice requests require the collector's `Authorization: Bearer <pairing-code>` header or the paired browser's HttpOnly cookie. Requests from an unrelated `Origin` are rejected; use repeatable `--allow-origin` only for explicit trusted development origins.

| Request | Result |
|---|---|
| `GET /api/local-health` or `/health` | `{status,localBridge,voiceConfigured,voice,paired,packages}`; never a token |
| `POST /notifications` | Archive an Android capture; returns `{cursor,duplicate}` |
| `GET /api/capture?after=0` or `/events?after=0` | `{events,nextCursor,latestCursor,hasMore}`; at most 500 events |
| `POST /api/local-voice` or `/speech` with `{text,language:"he"}` | A generated `audio/wav` response; 1–1600 characters |
| `GET /api/local-pairing` | Local paired Mac only: code for configuring the phone/TV |

Capture fields: `packageName`, `notificationKey`, `title`, `text`, `bigText`, `groupKey`, `channelId`, `eventType` (`posted`, `updated`, `removed`), `postedAt` and `capturedAt` in epoch milliseconds, `isGroupSummary`, and `simulated`. The bridge adds `eventId`, `cursor`, `receivedAt`, `inputKind`, and `selectable`. An exact retry/callback is deduplicated even if capture time or posted/updated wording differs. A changed notification revision remains a separate archive event under the same notification key. Group summaries and removal events stay in the archive but have `selectable: false`. The UI must not count them as fresh playable pushes. The server allows synthetic records only from the collector's own package with an explicit simulated flag.

Device/system notification removal is not evidence that a visitor heard or missed an item; visitor interaction states belong to the touchscreen/session engine.

## Build and tests

Environment dependencies: Python 3.9+, a JDK supporting Java 8 source (the existing Temurin 25 was used), and Google's Android SDK platform 35, build-tools 35.0.0, and platform-tools. The SDK subset was installed in the standard macOS `~/Library/Android/sdk` environment location, not copied as project assets. Android Studio, Gradle, and external Android libraries are unnecessary for this app.

```sh
python3 code/notification-capture/install_sdk.py
python3 code/notification-capture/build_android.py
PYTHONPYCACHEPREFIX=work/notification-capture/pycache python3 code/notification-capture/test_bridge.py
```

`install_sdk.py` downloads the three official Google SDK archives and verifies their size and published digest before installation. The SDK download used about 158 MB; the optional emulator plus Google Play image added about 2.21 GB. The build resolves the installed JDK through `/usr/libexec/java_home`; `--sdk` and `--java-home` allow alternatives. It compiles Java, runs D8, packages/aligns the debug APK, and verifies its signature. Generated build intermediates live in `work/notification-capture/android-build/`. The local debug signing keystore is private build state under `work/notification-capture/private/`, with directory mode 0700 and file mode 0600. Its standard debug password is not a production credential. Do not use that key for an eventual store release.

`test_emulator.py` is a developer integration test for the disposable emulator only. It installs the debug APK, grants its development permissions, configures its private preferences through Android's debug-only `run-as`, presses the labelled test button, and checks the bridge for a simulated record. It passes the pairing code directly in memory/stdin and does not write it to source or test output. It does not install news apps, log into Google, or claim genuine publisher receipt.

Archive fields are bounded and notification text can be unavailable in nonstandard/custom notifications. No speech recognition or microphone permission is involved: source notifications are text, and Carmit converts that text into audio.

Primary platform reference: [Android NotificationListenerService](https://developer.android.com/reference/android/service/notification/NotificationListenerService). SDK metadata: [Google Android repository](https://dl.google.com/android/repository/repository2-1.xml). These remain online sources; the saved source/APK and local tests are the portable project deliverables.
