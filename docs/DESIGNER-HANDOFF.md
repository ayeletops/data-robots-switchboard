# Designer handoff — touchscreen listening board

Current direction, 7 December 2026. This revision implements the user's latest decisions: recorded acoustic instruments, touchscreen controls only, and continuous **press to listen**. The headphone cord, plug, drag interaction and click-to-play behavior are superseded. [PDR](PDR.md) maps the tools used at every analysis and code layer.

## The experience

A crowded, text-free listening board gives a gallery visitor many simultaneous demands on their attention. The visitor presses and holds any blinking notification tile to listen; no operator shift is required. A headline plays only while that button is held. Other incoming signals continue. Listening costs time and sustained physical attention; the board keeps receiving news.

The pixel-style reset control sits below Stop. It archives the current stream in the log and starts a fresh board with the same input settings; existing records are preserved.

Use a frameless pixel-inspired instrument panel with a black field and crisp square geometry. Keep socket rings and sidebar instrument markings; make all sidebar markings white and distribute its controls evenly. The reset square matches the Stop square in size. Remove the outer frame, zone separators, and top/bottom rulers. Each signal has one 92%-black (`#141414`) circular touch button without an outline at rest, surrounded by 15 92%-black square or horizontal rectangular subcategory pixels. Pixels fill their assigned grid cells, touching at edges without overlapping. On every call pulse, the main button flashes its main-category color and morphs into a square; active subcategory pixels flash their own subcategory colors instead. While held for listening, the category-colored square and active subcategory pixels remain visible without a center play icon or border. Preserve the outlet layout and category-color assignments. There is no simulated lead, jack, patching gesture or headphone-based interaction.

The main face has no visible topic or outlet text. Source identity comes from stable position. The central control morphs between circle and square with the signal; fixed pixel positions identify detected related topics. Sound reinforces the primary category. The readable Manual and Log are available for teaching and explanation. The current restored navigation exposes all three views; do not silently reintroduce the rolled-back gallery-only layout.

## Geometry and meaning

There are 26 fixed outlet zones, in codebook order, read left to right across rows. Each zone has two buttons: **52 total**. Setup also supports three per outlet: **78 total**. New items use a free button within their own outlet zone. Other zones cannot borrow that location. A source's location does not imply importance, political alignment or an assigned topic.

The source roster is ynet, N12, Channel 13, Kan, Channel 14, i24NEWS, Walla, Haaretz, Israel Hayom, Maariv, Hamal, mako, V1, Calcalist, Globes, TheMarker, Bizportal, ICE, Arutz 7, Srugim, Kikar HaShabbat, Behadrei Haredim, 0404, Hidabroot, ONE and Sport 5. A position reserves a brand identity; it does not establish that its live transport is connected.

The page and instrument background, main button and idle subcategory pixels are 92% black (`#141414`). The button is round at rest and flashes the publisher's supplied main-category color as it morphs into a square while calling. Unknown or ambiguous publisher framing uses the Unknown / Unclassified fallback. Related topics are independently inferred by Hebrew/English keyword rules; their fixed square/rectangular positions identify them, and each active pixel flashes its own subcategory color, distinct from the main category. Several can illuminate together. Inferred labels must never silently replace missing publisher framing.

## Press to listen

1. A pending notification's large square and related pixels blink together in the same socket for up to 30 seconds.
2. Press and keep holding any calling tile. Its own flicker stops as the prepared headline plays; other calls continue.
3. Release to stop immediately. Release before completion records **Interrupted**, clears that tile and allows a waiting item from that source to take its place. It does not pause or requeue the interrupted item.
4. Only natural playback completion while held records **Heard in full**. Holding after completion does not automatically start a replacement item.
5. The square **Stop** control stops current headline playback. Touch cancellation, loss of pointer capture, focus loss or hiding the page also stop an unfinished hold.

A mouse hold and a held Space/Enter key on a focused button provide equivalents during development. A short tap is a short attempt, never a command to play a whole headline. Historical shift records remain in archived logs, but new activity is not grouped by shift. The final touch display still needs field testing, especially long presses, accidental release and touch target size.

## Recorded instrument codebook

Instrument assignment follows the **main category**. Related-topic lamps add no extra sounds. These assignments are editable working choices; the requirement to use instrument recordings is the user's decision.

| Main category | Instrument |
| --- | --- |
| Politics & government | Grand piano |
| Local news | Woodblock |
| World news | Concert harp |
| Economics | Harpsichord |
| Health | Soprano recorder |
| Science & technology | Vibraphone |
| Sport | Snare drum |
| Culture | Marimba |
| Environment | Kalimba |
| Weather | Glockenspiel |
| Security / military — proposed topic | Timpani |
| Crime / justice — proposed topic | Bass drum |
| Society / education — proposed topic | Tenor saxophone |
| Religion / faith — proposed topic | Tubular bells |
| Publisher category unknown | Claves; no inferred primary category |

Every unique incoming item advances the musical sequence: **C4 D4 E4 G4 A4 C5 D5 E5 G5 A5**, then repeats. Pitched instruments transpose a recording from the nearest bundled anchor. Drums, woodblock and claves retain their recorded pitch. Timpani is treated as percussion because this selected recording has no verified root pitch. Every item, pitched or unpitched, gets its own three-strike rhythm and independent 2.8–4.18 second repeat cycle. That rhythm repeats unchanged and also drives its white arrival light. The first 78 arrival patterns are distinct. The exact three-strike patterns and cycle lengths are assistant implementation choices; the user requires a distinct recurring rhythm per item.

A single item repeats the same recorded tone in its assigned rhythm; it does not play a tune internally. Reminders retain their original instrument, note and rhythm. New items add different patterns; held items stop their own pattern immediately, and completed, interrupted or expired items leave the soundscape. Revisions and new shifts do not restart the sequence. Intake order is this client's observed order, not a guaranteed global chronology between outlets. The manual includes individual instrument auditions, a one-pass instrument palette, and **Run changing demo**. The latter archives the current stream and starts new shuffled category/outlet arrivals every four seconds. It is a changing rehearsal rather than a repeating orchestral clip. Repeated fixture texts remain labelled synthetic.

The source library uses a different octave naming convention: filename C4 sounds at MIDI 72. The runtime anchors use sounding MIDI pitch, verified from the recordings.

The 18 bundled WAV recordings come from the **Versilian Community Sample Library**, released as CC0. There are 15 distinct instrument identities, including the unknown-category signal; piano, harpsichord and recorder have two anchors. [Provenance and processing](../references/instruments/manifest.json) includes pinned source paths, checksums and the licence. Audio works from local files with no instrument-service account or runtime audio CDN. A failed load produces a notice and silence, never a replacement electronic beep. Headline narration remains a separate layer.

## Time, backlog and record

Pending notification tiles blink in place, with the large square and related pixels flashing together, until pressed by touch or mouse or they expire 30 seconds after being offered. Queued items start their countdown only when offered a socket; new arrivals do not evict existing items. A held, playing headline can finish beyond its offer deadline.

The backlog gauge measures prepared items waiting off the board, from zero to 52; its upper marker means the scale is exceeded. The other gauge remains reserved: no invented urgency or importance score is implemented.

The log retains every incoming item, publisher framing, related-topic analysis, observed timing, source revisions, shifts and outcomes. It distinguishes heard, expired, interrupted, unresolved and system-error records. An interrupted item remains readable in the log after its button clears. Receiving, offering and listening can occur in different shifts. Unattended events remain separate. JSON and protected CSV exports travel between machines; browser storage itself does not sync through Git.

## Working together

Edit `code/switchboard-touch/public/console.css` for the face and printed-manual appearance, `codebook.js` for shared positions/colors/instrument assignments, `console.js` for interaction and rendering, and `musical-sound.js` for sample playback. Edit the TypeScript state/feed sources instead of generated `engine.js` and `classification.js`.

Run `npm run dev -- --port 8810`; open `http://127.0.0.1:8810/`. No npm or pip application packages need installing. The bundled exercise is synthetic and labelled as rehearsal in the manual and log. Setup selects live RSS or the Android bridge. Twelve RSS addresses have dated verification; the others remain disconnected. Real publisher-app push delivery, final narrator quality and the physical touch screen require field validation.

The earlier 20-socket interface remains at `/legacy.html` as historical reference. Its cord, alert beeps and older design rules do not describe this default touchscreen face.
