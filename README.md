# DATA ROBOTS — News Switchboard

A dense, text-free touchscreen news board. **Press and continuously hold a blinking notification tile to listen. Release to stop.** Only a headline completed while held counts as heard; an early release is logged as interrupted. No operator shift is required. There is no headphone cord or drag mechanism.

The reset button below Stop archives the current stream in the log and starts a fresh board with the same input settings. Existing records are preserved.

Start with the [designer handoff](docs/DESIGNER-HANDOFF.md) and [PDR: tools and analysis layers](docs/PDR.md).

The prototype has 26 fixed outlet zones and 52 touch buttons (78 optional). The background, main button and idle perimeter pixels rest at 92% black (`#141414`). Each button morphs into a square as it blinks in its socket. Fifteen square or horizontal rectangular subcategory pixels fill their separate layout cells without overlapping. The main square and active subcategory pixels flash together, each in its own category color. The app also has a cumulative news log and a blueprint manual; the square Stop control stops headline playback. Current navigation exposes Board / Manual / Log; input selection is in Setup.

Alerts use **recordings of actual acoustic instruments**: piano, drums, harp, marimba and others. Arrival order creates a pentatonic sequence; each item repeats its own stable tone and rhythm, with unpitched percussion retaining its natural pitch. New arrivals add patterns; held or finished items stop calling. Recordings are bundled locally under CC0, with [source provenance and checksums](references/instruments/manifest.json). Use **Manual → Run changing demo** for shuffled arrivals every four seconds, or audition instruments individually. Narrated Hebrew exercise headlines use a separate temporary test voice.

## Run locally

Requires **Node.js 24+**, **Python 3.9+**, and a browser. No npm/pip application packages need installing.

```sh
npm run dev -- --port 8810
```

Open **http://127.0.0.1:8810/**. Rehearsal audio needs no provider account. Setup also offers Live RSS and the paired Android notification bridge. RSS is distinct from captured app pushes; twelve of the 26 brand positions have dated RSS verification. See the PDR for live narration, bridge requirements and remaining limits.

```sh
npm run build
npm test
npm run test:recorder
```

Pending notification tiles blink in place, with the large square and related pixels flashing together, until pressed by touch or mouse or they expire 30 seconds after being offered. Queued items start their countdown only when they receive a socket; a held, playing item is protected from expiry. Incoming/heard/expired/interrupted/error histories are saved in this browser; shift records from older archives remain preserved. Export JSON/CSV before moving computers; browser records do not sync with this repository.

## Files to edit

| Path | Purpose |
| --- | --- |
| `docs/DESIGNER-HANDOFF.md` | Current interaction, visual and sound specification |
| `docs/PDR.md` | Tools used at each analysis/code layer, limitations and verification |
| `code/switchboard-touch/public/console.css` | Touchscreen and technical manual styling |
| `code/switchboard-touch/public/codebook.js` | Shared topic-to-light mapping, instruments, musical scale and source positions |
| `code/switchboard-touch/public/console.js` | Direct press-and-hold interaction, manual and event log |
| `code/switchboard-touch/public/musical-sound.js` | Recorded instrument loading and playback |
| `code/switchboard-touch/lib/` | Queue state and RSS/topic analysis sources |
| `code/notification-capture/` | Existing Android listener and Mac bridge |
| `references/instruments/` | CC0 licence, pinned sample manifest and upstream reference |

The previous 20-socket interface remains at **/legacy.html** as historical reference. The current face supersedes its headphone cord, click/drag behavior, radar sounds and older source list. The rolled-back gallery-only layout remains a local ignored revision, not the current shipped layout.

This sharing repository excludes credentials, private archives, installed SDKs and runtime caches. Final Hebrew narration, actual publisher-app push delivery and physical touch-display input/audio still need field testing. Reference photos are discussion material, not licensed interface backgrounds.
