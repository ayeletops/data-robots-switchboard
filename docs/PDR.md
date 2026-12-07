# PDR — System design and analysis tools

Working implementation, 7 December 2026. Latest user decisions: recorded acoustic instruments, touchscreen only, direct press to listen without an operator shift. These supersede the headphone/drag interaction, oscillator alerts and explicit shift control. Legacy shift data remains readable in archived records. The current app is on the local `feature/operator-console` branch. The design is a reviewable prototype; the exact codebook and instrument timbres are editable choices.

## Layers and their tools

| Layer | Tool / implementation | Input and output | What its result means |
| --- | --- | --- | --- |
| Publisher RSS intake | Node 24 server; Python standard-library HTTPS compatibility transport; TypeScript XML/Atom parser in `lib/news-feeds.ts` | Publisher XML → dated items with source ID, title, text, link and supplied categories | Published RSS items, not proof of app-push delivery |
| Android push intake | Existing Java `NotificationListenerService`, Python HTTP bridge and SQLite archive | App notifications → preserved posted/updated/removed events | Actual device receipt requires installed official apps, notification access and a paired bridge; those publisher delivery tests remain outstanding |
| Publisher main category | Explicit normalized section dictionary in `analyzeTopics` | A single unambiguous recognized publisher category, or an explicitly supplied feed section → primary category | Publisher framing. Missing or ambiguous framing stays unknown; the text classifier cannot fill it silently |
| Related-topic analysis | Independent Hebrew/English regular-expression rules in `analyzeTopics`; generated into browser `classification.js` | Available headline/summary → several related-topic IDs with method `transparent-keyword-multitag-v1` | Transparent keyword estimates. Negation, ambiguous names, incomplete headlines and context can produce mistakes; no numerical confidence is invented |
| Source identity / spatial code | Editable `public/codebook.js`, dated `outlets.js` generated from the TypeScript registry | Exact source IDs/names and known app packages → one of 26 fixed source zones | Identity rather than editorial priority; two or three sockets per zone |
| Queue / availability | Pure TypeScript state machine in `lib/switchboard.ts`, generated as `public/engine.js` | Received → preparing → queued → offered → playing → heard/interrupted/expired/error | FIFO among eligible ready items within source zones. New items do not evict offered ones. Response clock starts at offer; playing audio is protected |
| Legacy operator shifts | Pure `public/operator-state.js` | Archived shift start/end plus item events → preserved shift records and event attribution | New activity does not require or create shifts; existing archives retain their original shift data |
| Musical note assignment | Deterministic `noteForArrival` in `public/codebook.js` | Unique intake ordinal → C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 for pitched instruments; an independent recurring item rhythm | Arrival-order musical sequence. Retries, source revisions and repeated reminders retain the original item's note; a new shift does not restart it |
| Category instrument | `public/musical-sound.js`, Web Audio `AudioBufferSourceNode`, `decodeAudioData`, gain envelopes and a notification compressor | Publisher primary category → locally bundled acoustic recording | 18 CC0 VCSL recordings, 15 instrument identities. Pitched instruments use nearest-anchor transposition; unpitched percussion stays at recorded pitch; every item has an independent repeating rhythm. Unknown category uses claves. No oscillator/beep fallback |
| Continuous press to listen | Pointer capture and keyboard handlers in `public/console.js`; existing connect/disconnect/finish state transitions | Held button → headline playback; release/cancellation/focus loss → interruption | No headphone mechanism. Only successful completion while held counts as heard. Early release clears the item rather than pausing or requeuing it |
| Instrument asset preparation | Python standard library, `curl` download and macOS `afconvert`; `scripts/prepare-instrument-samples.py` | Pinned upstream WAV → trimmed/normalised mono PCM16 WAV and browser manifest | Source/output SHA-256 hashes, CC0 licence and source paths in `references/instruments/manifest.json`. No preparation tool is needed to play the checked-in files |
| Recurring item rhythm | Pure `public/item-signal.js`, persisted by `operator-state.js`, scheduled by `console.js` | Arrival ordinal → three strike offsets and an independent 2.8–4.18 second cycle; next pulse → same recorded tone | Each item repeats its own fixed pattern and drives its arrival light. The first 78 patterns are distinct. New arrivals add patterns; held or terminal items stop their own voices. No fixed orchestral backing loop |
| Changing rehearsal | Shuffled category/outlet bags and four-second cadence in `console.js`; bundled spoken fixtures | Run changing demo → archived prior stream, fresh exercise, changing arrivals | All 14 categories/26 outlets appear before a bag refills. Fixture text remains synthetic. Reload resumes after the last exercise ID, avoiding duplicate-ID stalls |
| Spoken headlines | Bundled synthetic Hebrew WAV fixtures; optional existing Mac Carmit, browser SpeechSynthesis or configured ElevenLabs route | Item text → narration | Carmit is a temporary test voice. Cloud narration uses the configured account and selected account voice; provider keys stay server-side |
| Live face / Blueprint / log | Browser-native HTML, CSS, SVG and JavaScript | Same source/category codebook → text-free face, technical manual and readable history | No separate copied manual palette: the codebook drives both. Exact visual mappings remain open to designer revision |
| Persistence / export | Browser `localStorage`, JSON and formula-escaped CSV | Stream, items, original text, revisions, shifts and events → browser archives / downloads | Local to this browser and origin. Browser data is not cross-device cloud backup; export before moving computers |
| Local build / verification | Node built-in TypeScript stripping and `node:test`; Python standard library for recorder checks | Source → browser modules and optional bundled Worker build | No application npm/pip dependencies. Runtime-generated files remain reproducible from source |
| Shared development | Git branch, source documentation and checked-in original rehearsal assets | Reviewable changes → designer collaboration | Credentials, caches, recordings and installed runtimes stay excluded by `.gitignore` |

## Publisher category and inferred tags

RSS permits multiple flat category tags without identifying a primary one. This version recognizes a main category only when there is one unambiguous mapped publisher category or an explicit publisher/feed section. It preserves the original category strings separately. The legacy single-category classifier remains for compatibility, but the new face and instruments use the distinct `primaryCategory` field.

The related-topic baseline evaluates all topic rules independently. It requires no external analysis service or account. It is deliberately labelled as rule-based analysis in the log. A future model can replace this layer behind the same fields while retaining method/version, source text coverage and publisher provenance.

The working vocabulary has the user's ten categories, plus four clearly marked proposed additions. Source-sector groupings do not automatically become item topics.

## Timing and recording boundaries

The new face defaults to 52 sockets and a 30-second offer window; Setup supports 78 sockets with the same window. These are implementation settings for review, not claims that the final exhibition values were selected.

RSS polls establish a baseline, excluding old headlines unless Setup explicitly includes a labelled startup backlog. Newly observed entries in a poll are ordered by supplied publication time before ingestion. The musical ordinal therefore records this client's intake order; it does not establish a perfect real-time chronology across publishers. Rehearsal fixtures and imported recordings retain their synthetic/replay provenance.

All received items enter the archive before preparation. Infrastructure errors remain errors, not visitor misses. Global archives survive stream changes. New transitions are not grouped by shift; imported or earlier archived records keep their existing operator associations.

The gallery-only navigation revision was rolled back at the user's request and preserved under ignored `work/revisions/`. The current version keeps visible Board / Manual / Log navigation and input selection in Setup. Subsequent user instructions replace the headphone mechanism with direct press-and-hold touch buttons and recorded instruments; a separate shift control is not required. A square Stop control now stops the current headline. A front-panel Live/Demo selector from the saved revision is not shipped.

## Files a designer is likely to edit

- `code/switchboard-touch/public/console.css`: geometry, material, colors and responsive layout.
- `code/switchboard-touch/public/codebook.js`: topic colors, source lookup, musical scale and instrument assignments.
- `code/switchboard-touch/public/index.html`: page and manual structure.
- `code/switchboard-touch/public/console.js`: direct live interaction, manual drawing and event log.
- `code/switchboard-touch/public/musical-sound.js`: recorded acoustic sampler, pitch transposition, per-item voice cancellation and instrument playback.
- `code/switchboard-touch/public/item-signal.js`: each item’s stable repeating rhythm, synchronized light pulses and rehearsal shuffle bags.
- `code/switchboard-touch/lib/news-feeds.ts`: source registry and analysis rules.
- `code/switchboard-touch/lib/switchboard.ts`: queue and listening state rules.

The earlier designer interface remains at `/legacy.html`; its original CSS is retained. `engine.js` and `classification.js` are generated by the build—edit their TypeScript sources.

## Run and check

Requires Node.js 24+, Python 3.9+, and a browser. The new rehearsal face works with bundled original Hebrew speech files and needs no account.

```sh
npm run dev -- --port 8810
npm run build
npm test
npm run test:recorder
```

Open `http://127.0.0.1:8810/`. Live narration on the standalone Node port requires a Hebrew device voice or configured cloud narrator; the paired Mac bridge is a separate existing route. The older `npm run demo` launcher uses ports 5173/8766 and can encounter another running project on those ports; use the explicit dev port for this working branch.

Rebuild the original rehearsal speech on a Mac with the installed Carmit voice:

```sh
python3 code/switchboard-touch/scripts/export-rehearsal-audio.py
```

The exporter checks for real audio frames and refuses to claim empty speech files are valid. Generated WAV files are kept in `public/audio/` so a collaborator can run rehearsal without installing the voice.

## Verification and limits

At an earlier validation point, the restored implementation passed 82 application tests and six recorder tests. That browser check exercised shift-based interactions; the current design permits direct listening without requiring a shift, and the reset control archives the current stream before starting a fresh board without deleting prior records. Legacy shift records remain preserved. Focused regression tests cover 30-second deadlines and direct connections without shift attribution. The notification blink now runs as a CSS animation independent of the board refresh loop: 350 ms per cycle with a 35 ms dark phase; reduced-motion users see steady tiles. Node.js is unavailable in the current environment, so the updated suite could not be rerun. The earlier checks also covered fixed zones and queue promotion, note stability, primary-versus-related provenance, 78-socket restore, interruption handling, CSV protection, bundled speech audio, and rehearsal behavior.

The most recent user-directed layout restoration keeps visible board/manual/log navigation, verified in the browser. The user subsequently authorized pushing this restored version for designer collaboration.

Twelve of the 26 source brands have a dated RSS address verified on 7 December; the other brands remain explicitly disconnected rather than substituted. The mako feed is counted once as mako, not reused as N12. Actual publisher-app push receipt, final Hebrew narrator quality, television touch input and physical audio routing remain unverified.

## Latest interaction and sound decisions

The user requires continuous physical holding, rather than a toggle. Touch `pointerdown` starts prepared playback and captures that pointer; `pointerup`, `pointercancel`, capture loss, button/window blur or a hidden page release the hold. Space/Enter have equivalent down/up behavior; repeated keydown events do not restart playback. Completion clears the hold so a newly promoted item cannot autoplay beneath an unchanged finger. Stale asynchronous playback callbacks are guarded by a playback version and stream ID. Early release is terminal Interrupted, not a resumable pause; the log retains the original item.

Recorded instruments replace the default face's electronic alert code. Source recordings are pinned to VCSL commit `c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e`. Processed recordings ship in `public/audio/instruments/`; the full upstream library is external, while the downloaded originals used here are local in ignored `work/instruments/originals/`. The complete upstream library is not an offline backup in this repository. See the source manifest and included CC0 licence. Regenerate on a Mac with `python3 code/switchboard-touch/scripts/prepare-instrument-samples.py`; this requires network access plus installed `curl` and `afconvert`, and produces the browser sample manifest. Checked-in playback works without those preparation tools or an audio CDN.

Piano, harpsichord and recorder have two recorded anchors. Other pitched instruments have one, so transposition changes their attack/duration; this is a compact prototype sample bank rather than a full multi-sampled concert instrument. Every item repeats a single tone in its own stable rhythm; percussion retains its natural recorded pitch. Three-strike patterns and cycle lengths are editable implementation choices for the user’s per-item rhythm requirement. Source filename octaves differ from scientific notation, so runtime MIDI anchors were checked against sounding piano/recorder/saxophone/marimba recordings and corrected by an octave. Category-to-instrument assignments remain editable. Related topic lights do not add voices. The default face has recorded instruments and silence options; the historical legacy interface retains its old alert implementation.
