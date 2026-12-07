# Switchboard touchscreen prototype

The current presentation is a real browser application for a touch-enabled Android smart TV. It is the digital prototype of the final physical board; drag the orange headphone cord to a lit socket or touch the socket directly to connect. The final exhibit still requires fabrication, actual jack/audio electronics, and hardware testing.

## Start on this Mac

After cloning, run `chmod +x "Start Switchboard.command"` once if you want to double-click the root launcher. Or run:

```sh
python3 code/switchboard-touch/scripts/start-demo.py
```

Open **http://127.0.0.1:8766/** on the Mac. Keep the launcher open. The launcher starts only missing services, and stopping it stops only the services it started.

On the touch TV, join the same trusted network as the Mac and open `http://<Mac-network-address>:8766/`. Pair once at `/pair`. Get the private pairing code by opening **http://127.0.0.1:8766/api/local-pairing** in the paired Mac browser. The code is not embedded in source or the published page. Keep the Mac awake during the presentation. No display connection or Android app is needed for the browser demo itself.

Use **Setup → Test Hebrew voice**, then **Begin listening**. Drag the orange cord to a lit socket or touch the socket to connect. Choose another lit socket to interrupt and switch, or use **Disconnect**. **End session** makes the ledger available for review. Caught means playback actually finished, not that someone understood it. Source/group/removal events are preserved as input evidence separately from playable items.

## Modes and explicit prototype rules

- **Rehearsal:** invented Hebrew examples, labelled simulated, no named-outlet attribution. Adjustable arrival interval exercises dense and sparse situations.
- **Live RSS:** ynet, N12, Walla, Maariv and Channel 14. Haaretz RSS is blocked; Channel 13 RSS is not connected. These are publisher headlines, not a recording of every phone push. Initial existing feed items establish a baseline; the optional backlog setting presents existing source entries as explicitly labelled startup backlog. New entries are checked every 30 seconds. Publication time and observation time remain separate.
- **Actual app pushes:** the accompanying Android collector sends the alerts its configured device receives to the paired Mac bridge. See `../notification-capture/README.md` and its build instructions. A debug APK is not included in this source repository. Genuine publisher receipt still needs testing with enabled news apps on the device.
- **Recording import:** a JSON/JSONL notification recording can be replayed at its supplied original relative timing. Replay is labelled. Do not present rehearsal timing as natural publisher timing.

There are twelve offered sockets in three rows of four, with smaller jack/lamp graphics and generous touch targets and a FIFO queue for additional ready items. Lamps are binary on/off, with source pulse codes. Notification pitch identifies outlet; rhythm identifies category. The category classifier uses publisher metadata and a transparent Hebrew keyword baseline with an unclassified fallback; it is not a verified semantic judgement. Ring level is an operator-selected soft/medium/loud setting, not an inferred measure of importance or severity. Speaker/headphone hardware volume remains under the operator's control.

Audio is prepared before a lamp becomes available. Each ready item has a configurable response window (25 seconds by default). The countdown does not interrupt an item already playing. Unanswered offered items expire; a full board queues ready arrivals without starting their response deadline. Switching interrupts the prior item. Infrastructure failures are logged as errors rather than visitor misses. Offered, queued and processing items at session end stay separate from missed items. These are concrete first-prototype rules and can be revised.

The log is saved in this browser on this device, with JSON and CSV export. Export JSON for complete source text, revisions, timing, and event history. Browser storage is not a cloud backup; export important sessions. Actual Android raw inputs and generated local audio are also archived by the bridge under the project's `work/notification-capture/`.

## Notification sound codes

Dry radar/telemetry signals use a rough inharmonic carrier, a transient noise edge and short envelope, without musical chords or reverb. Source registers: ynet647Hz, N12 811Hz, Haaretz997Hz, Walla1231Hz, Maariv1459Hz, Channel14 1733Hz, Channel13 2069Hz. Unknown/synthetic source503Hz, without publisher attribution. These identify sources, not priorities. Disconnected outlet previews do not imply connected feeds.

Category rhythms remain: current affairs short; politics two short; finance three short; world long; science & tech short-long; environment long-short; sport two long; unclassified short-long-short. Short110ms, long460ms, gap130ms. Setup sound previews need no voice key and do not change logs. Legacy musical sound settings migrate to Radar. Medium gain .065, soft .025, loud .11; narration remains separate.

Run `node scripts/export-alert-preview.mjs` to create an 8.77s WAV under the project outputs with the same synthesis/medium level. It plays seven outlet registers at two-short rhythm, then four Walla category rhythms.

## Reset and single headphone cord

The circular reset control stops the run and clears counts/queue while preserving exportable session logs. Drag the orange headphone cord to a lit socket, or touch a socket directly. Exactly one headphone cord follows the currently playing socket. Switching moves the same cord; disconnect, finish and stop park it unplugged. No cable trail accumulates. The detailed listening history stays in the log. Heard increments only on completed playback. Default answer window25s, current browser setting90s; timer begins on offer, not while queued, and never interrupts a playing item.

## Voice

The installed Mac **Carmit** voice generates real Hebrew WAV files at runtime through the local bridge, with a persistent cache. This local route requires no paid API key. A Hebrew device voice can also be used when the actual TV browser exposes one; the app checks and reports its absence.

The narrator panel uses the real account catalogue and sends the selected voice ID. Without a connected account it offers no invented voices. The optional ElevenLabs integration uses server-only `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, and `ELEVENLABS_MODEL_ID` (default `eleven_v3`). Copy `.env.example` to `.env.local` locally and enter your provider values, or configure the hosted Site runtime environment. Restart the local UI server after changing values. Keys are never stored in the client application, shared project source, or hosting manifest. No ElevenLabs account/key has been created and no paid quota was used. Mocked provider tests do not establish real provider credentials or audio quality.

Whisper is speech recognition. This input is already text, so the required conversion is text-to-speech; no microphone/transcription service is needed.

## Code and dependencies

Runtime: **Node 24+**, **Python 3.9+**, and the Mac's installed Hebrew voice plus `/usr/bin/say` and `/usr/bin/afconvert`. No npm or Python packages are needed for the operational prototype. Android SDK/JDK are only needed to rebuild or run the separate capture app; they are environment dependencies, not project assets.

```sh
# Run from code/switchboard-touch
node scripts/build-prototype.mjs
node scripts/dev.mjs
node --experimental-strip-types --test tests/*.test.mjs
```

`public/` is the interface; `lib/switchboard.ts` is the interaction/log engine; `lib/news-feeds.ts` parses and categorizes feeds; `app/api/` contains standard Web Request/Response handlers. `build-prototype.mjs` strips types using Node's bundled TypeScript support, writes browser modules, and embeds the app and handlers into a single deployable Worker at `dist/server/index.js`. The owner-specific hosting manifest is excluded from this portable snapshot; the build works without it. Source, public assets, and build instructions remain portable in this folder. The initial framework installer failed in this environment, so the working version deliberately uses zero external application dependencies.

The local runner uses Python's HTTPS library for the selected upstreams because outbound Node sockets failed on the development host. This compatibility transport is only in the Mac runner. The hosted Worker uses normal platform fetch. Nothing is sent to a public feed-to-JSON proxy. Local HTTP is for a trusted exhibition network; open the bridge's own URL rather than calling it from an HTTPS-hosted page.

Keyboard/remote arrows can move between sockets; Enter activates the focused socket. Touch, audio output, fullscreen, screen wake, and network behaviour must still be checked on the actual TV model/browser.

## Visual direction

See the current brief in `../../docs/DESIGNER-HANDOFF.md`. The latest reference is a dark telephone exchange: compact brass-rimmed sockets, numbered ivory tags, binary lamps and a single headphone cord. Colored lamps, accumulated cables and the earlier synth illustration are superseded. Gauges remain deferred until their parameters are defined. The screen uses procedural CSS/SVG, not the reference photographs.

Source references remain online, not complete offline backups: Android NotificationListenerService, ElevenLabs TTS/model docs, official publisher feeds, and Love Hultén's portfolio. The build does not claim universal coverage of Israeli notifications.
