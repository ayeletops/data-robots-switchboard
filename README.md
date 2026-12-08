# DATA ROBOTS — News Switchboard

A dense touchscreen news instrument. **Press and continuously hold a calling tile to listen.** Completion while held counts as Heard; releasing early records Interrupted. Each of 26 media outlets has a fixed zone with two slots (52 total), or three in Setup (78 total).

The [complete technical legend](outputs/manual/complete-legend.html) explains every source position, category color, fifteen topic pixels, sound assignment, rhythm accent, signal and control. It is also available in the application's Manual tab. Start with the [designer handoff](docs/DESIGNER-HANDOFF.md) and [PDR: tools and analysis layers](docs/PDR.md).

For a designer-friendly launch with no terminal commands, use [START-HERE.md](START-HERE.md): open the project in desktop VS Code and press F5. The launch configuration uses VS Code’s included Node runtime.

## Run locally

Requires **Node.js 24+**, **Python 3.9+** and a browser. No npm/pip application packages need installing.

```sh
npm run dev
```

Open **http://localhost:8810/**. Use `npm run dev -- --port 8814` to choose another port. Enable the speaker to hear notification instruments. Setup → Answer window offers **10 seconds, 30 seconds, 1 minute and 2 minutes**; the default is one minute. The choice survives refresh. Changing only the window preserves the board/listener and recalculates pending deadlines from the original offer time.

```sh
npm run build
npm test
npm run test:recorder
npm run manual:export
```

## Narration setup for designers

In VS Code, open this repository and run **`npm run dev` in its terminal**, then use **http://localhost:8810/**. VS Code Live Server and double-clicking the HTML serve only files; they do not start the Mac speech backend.

**Setup → Test narration** now synthesizes and plays new text through the selected narrator. A completed test confirms that route, rather than merely playing an old bundled WAV. Automatic mode tries available local/cloud routes and can fall back to a Hebrew browser voice. Delayed browser voices are awaited; temporarily unready new items stay in preparation and retry.

For a hosted URL, the user's browser must provide a Hebrew voice or the host must configure a speech provider. A website cannot use the developer's private Mac speech server automatically. When no route is available, Demo and Live report narration unavailable rather than claiming readiness. The instrument samples alone do not prove that speech works. Press and **keep holding** a lit cube to hear its headline.

## Current behavior

- **Position** identifies source. The next free slot in that outlet's fixed zone receives its oldest audio-ready item. Another outlet cannot borrow it. No position indicates urgency or priority.
- **Main tile color** follows the publisher category; **small pixels** show related-topic analysis. Generated demo scenarios always have an explicit main topic and matching color. Paced real headlines in Demo may use a labelled inferred color while preserving unknown publisher framing. Strict Live keeps missing framing neutral.
- **Instrument** identifies the outlet. Each trial palette has 26 different recorded instruments, mostly drums/percussion. Same-source items vary pitch. Every item has its own fixed interval and staggered phase, creating an overlapping raindrop-like texture. Related topics add extra hits within that item's cycle. There is no shared downbeat.
- **Bright flashes** follow the actual scheduled audio. Dim color means waiting. The main tile flashes its main beats; related pixels flash their own accents. Source-status dots and the unknown-publisher pixel are status markers, not extra voices.
- Waiting items stay off-board until their own source has a free socket. The Log retains exact waiting counts; the board has no queue meter. New items never evict an offered item.
- **New listener** keeps every tile, queue item, deadline and sound pattern. The Log lists every saved listener across all streams, including empty records, plus combined totals. Received/inherited/handed-over/heard outcomes stay distinct.
- **LIVE / DEMO** shows and switches input while preserving the current speaker setting. There is no Stop button or queue meter. Use the speaker to mute reminders; release a held tile to end narration. Waiting records remain in the Log.

Demo uses irregular individual arrivals, 4–10-item cross-source story bursts and occasional quiet patches. Ordinary arrivals alternate real headlines and generated scenarios. Bursts group related real publisher headlines when enough distinct sources share headline terms; otherwise they follow one independent generated fictional story across assigned source positions. Dense arrival gaps: roughly 1–5 seconds ordinarily, 0.18–0.52 seconds within bursts, and 8–20 seconds for quiet patches. Medium/Sparse stretch gaps rather than setting a fixed interval. Generation continues during feed gaps. Used headline history, generator position, pending story updates and the arrival schedule persist across listener changes and refreshes. Item reminder rhythms are independent of arrival timing. Switching input resets the arrival schedule and returns any reserved unoffered real headlines to the pool. Real titles retain source/link/publication time and paced-demo provenance; generated status is shown in the Log and exports and is not attributed as publisher reporting. Strict Live never adds fillers.

Instrument recordings are bundled under CC0 with [source provenance and checksums](references/instruments/manifest.json). The [raindrop audio example](outputs/switchboard-demo/raindrop-rhythms.wav) uses the same rhythm map and bundled samples. Current narration reads the actual item text; the local Mac preview supports installed Carmit through say/afconvert, while device/configured cloud and paired-collector routes remain separate.

## Files and collaboration

| Path | Purpose |
| --- | --- |
| `code/switchboard-touch/public/codebook.js` | Source positions, category colors and pixel geometry |
| `code/switchboard-touch/public/source-sounds.js` | Instrument mapping and trial palettes |
| `code/switchboard-touch/public/item-signal.js` | Independent item rhythm and topic accents |
| `code/switchboard-touch/public/signal-visuals.js` | Audio-timed bright flashes |
| `code/switchboard-touch/public/operator-state.js` | Listener attribution, queue reporting and exports |
| `code/switchboard-touch/public/demo-stream.js` | Non-repeating mixed demo |
| `code/switchboard-touch/lib/` | Feed adapters, classification and queue engine |
| `docs/DESIGNER-SYNC-WORKFLOW.md` | Shared Git workflow and separate experimental copy |

This repository contains the shared implementation on `feature/operator-console`. Runtime caches, browser records, credentials and installed tools are excluded. Browser logs belong to the browser and origin; export JSON/CSV before transferring computers. Live publishers need internet; real phone pushes need installed apps and a paired collector. Physical touchscreen behavior and the final exhibition narrator still need field testing. Historical layouts/snapshots are reference material and may describe superseded interactions.

User wording update: do not include “תרחיש דמיוני להדגמה” in generated headlines or narration. Keep generated/fictional status in Log and export metadata only. Existing unresolved generated copy is cleaned on restore without replaying earlier headlines; finished history remains unchanged.

Test headline narration now reads an actual current headline rather than a canned greeting. The canned spoken greeting has been removed. The old generated announcement is also removed at the final synthesis boundary, covering queued generated text as well as new arrivals. Generated/fictional disclosure remains in Log and export metadata only. Both local previews receive this fix.

## Shared website

Open and share the board: https://ayeletops.github.io/data-robots-switchboard/

GitHub Pages entry point: `docs/index.html`; its complete board assets are in `docs/site/`. Rebuild with `npm run build:pages` after updating the app. The publication source is `feature/operator-console`, folder `/docs`.

Public headline APIs run at https://switchboard-web-eight.vercel.app/; their complete source and deployment instructions are in `code/web-hosting/README.md`. Pages supplies the board files; the hosted service supplies public headlines. Hosted speech uses an available Hebrew browser voice or a configured cloud narrator. Android phone pushes still require the collector connection.

GitHub Pages updates when its publishing branch is pushed with rebuilt assets. The separate API service needs its own Vercel deployment after server changes. Personal browser logs, device archives, account keys and installed runtimes are excluded from Git.
