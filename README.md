# DATA ROBOTS — News Switchboard

## Current working version — 7 December 2026

Start with the [PDR and layer/tool map](docs/PDR.md). The restored prototype has 26 fixed outlet zones, 52 sockets (78 optional), a publisher main-category halo, inferred related-topic lamps, pentatonic arrival notes with category instruments, anonymous listener shifts, a cumulative news log, and a blueprint manual.

Requires Node.js 24+, Python 3.9+ and a browser; no npm/pip packages need installing. Run:

```sh
npm run dev -- --port 8810
```

Open **http://127.0.0.1:8810/**. Bundled Hebrew rehearsal speech works without an account. Live input selection is in Setup; Board / Manual / Log navigation is visible in this restored version. The gallery-only revision with separate Stop and Live/Demo controls was rolled back at the user's request.

The default offer window is 60 seconds, with 30 seconds available in Setup. Waiting items remain in the backlog; playing items are protected from expiry. Only completed playback counts as heard. Main-category identity comes from publisher metadata; the related-topic layer uses transparent keyword rules. Twelve of 26 outlet brands have dated RSS verification; RSS is distinct from captured app notifications. See the PDR for current limits and test commands.

## Earlier prototype documentation

The following describes the earlier 20-socket interface, preserved at **/legacy.html**, and its optional Mac/Android bridge. Its older geometry, source list and sound code do not describe the current default face. The current PDR supersedes those details.

A touchscreen prototype for a physical news switchboard. Put on headphones, watch incoming lamps, and choose which news to hear by dragging the orange cord to a lit socket or tapping the socket. One cord follows the active socket. More news arrives while you listen.

**Designer: start with [the handoff](docs/DESIGNER-HANDOFF.md).** The narrator and physical fabrication are still in development.

![Current prototype](outputs/switchboard-demo/headphone-cord-preview.jpg)

## Run the demo

Requires **Node.js 24+**, **Python 3.9+**, and a browser. No application npm/pip packages are required. On a Mac with the installed Hebrew Carmit voice:

```sh
npm run demo
```

Open **http://127.0.0.1:8766/**. Keep the launcher running. For the Mac shortcut, run `chmod +x "Start Switchboard.command"` once after cloning, then double-click **Start Switchboard.command**. Setup → Test Hebrew voice → Begin listening. Rehearsal uses invented examples; Live RSS uses published headlines.

On another OS, `npm run dev` serves the UI at http://127.0.0.1:5173; narration needs a Hebrew browser voice or a configured ElevenLabs account. Sound-code previews work without a narrator key. The Mac-specific Carmit service requires macOS.

For the Android touch TV, use the Mac's LAN address on port8766, pair at `/pair`, and keep the Mac awake. Obtain the private pairing code from `/api/local-pairing` in the paired loopback Mac browser. Do not share that code or expose the bridge publicly.

## Current behavior

- Twenty compact sockets (4×5), one narration at a time, single headphone cord.
- Binary on/off lamps; outlet blink patterns and distinct radar-sound registers; category beep rhythms. No importance ranking.
- Total received / Heard / Missed, plus a separate FIFO waiting meter. Heard means playback finished. Missed includes expired and interrupted items; logs retain the distinction.
- Offered items expire after a configurable answer window (default25s; the author's test browser uses90s). Queued items have no timer; playing items cannot expire mid-sentence.
- Reset clears the board and preserves browser session logs, exportable as JSON/CSV.
- Input modes: labelled rehearsal, live RSS, recorded replay and Android-captured notifications.

## Sources and voice

Selected outlets: **ynet, N12, Haaretz, Walla, Maariv, Channel14, Channel13**. Five RSS connections are verified: ynet/N12/Walla/Maariv/Channel14. Haaretz is blocked; Channel13 RSS remains unconnected. RSS polling is near-live and is not complete phone-push coverage. [Latest check](docs/FEED-CHECK.md).

**Carmit is a temporary test narrator; its Hebrew pronunciation has been rejected as final quality.** The ElevenLabs account narrator picker is built but no account/key is supplied. To connect your own account, copy `code/switchboard-touch/.env.example` to `.env.local` in that same app folder, enter values locally, and restart the UI server. Never commit keys. The creator chooses the final voice after auditioning Hebrew.

[Listen to radar alerts](outputs/switchboard-demo/radar-alerts-preview.wav): seven outlet registers with two-short rhythm, followed by four category patterns at the Walla register. The preview uses the same medium level as the prototype.

## Project map

| Path | Purpose |
| --- | --- |
| `docs/DESIGNER-HANDOFF.md` | Current design direction, decisions, files to edit |
| `docs/PROJECT-PLAN.md` | Current build plan and deferred decisions |
| `code/switchboard-touch/` | UI, state engine, RSS/TTS APIs, tests |
| `code/notification-capture/` | Android listener source and Mac bridge |
| `code/switchboard/controller-patch/` | Six-jack hardware starter; not final12-socket firmware |
| `references/visual/` | User-provided discussion references, not shipped interface assets |
| `outputs/switchboard-demo/` | Current screenshot and generated alert sample |

```sh
npm test
npm run build
npm run test:recorder
```

The touchscreen engine/sound/API suite has62 passing checks. Android publisher capture, actual TV input/audio and the final physical board still need field testing. The hardware starter is not an implemented audio-switching circuit.

This repository is a clean designer-sharing snapshot. It excludes local archives, recordings, runtime audio caches, account credentials, debug signing keys, installed SDKs and the private hosting repository's Git history/configuration. The hosted preview is owner-private and does not automatically grant a designer access. No third-party reference-image reuse licence is granted here.
