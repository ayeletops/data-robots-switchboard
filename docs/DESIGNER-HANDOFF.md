# Designer handoff

**7 December update:** Start with [the current PDR](PDR.md), which supersedes the earlier visual and interaction specifications below. The current prototype uses 26 fixed outlet zones with 52 sockets (78 optional), category halos and related-topic lamps, pentatonic arrival notes with category instruments, anonymous shifts, a cumulative log, and a blueprint manual. The restored version has visible Board / Manual / Log navigation and input selection in Setup. Run `npm run dev -- --port 8810` and open `http://127.0.0.1:8810/`. The earlier interface is preserved at `/legacy.html`.

The rest of this document records the earlier prototype for context.

Current direction, 4 December 2026. User has explicitly authorized this GitHub sharing; the prototype's final voice and physical design are still open.

## Experience

A news switchboard with the atmosphere of a phone exchange / war room / COMINT listening post. It should communicate pressure, divided attention and missed information. Drag the headphone cord to a lit socket or touch the socket to hear its Hebrew headline; switching interrupts the previous item. Only one item can play at a time.

## Confirmed visual and interaction decisions

- Use the latest dark telephone-exchange reference: worn dark metal, brass jack rims, ivory numbered tags and small domed lamps.
- Twenty closely spaced sockets in a 4×5 touchscreen grid, without row divider lines or visible number tags. This is the implemented demo layout; final fabricated grid still open.
- Lights are on/off only. No category/outlet color or brightness encoding.
- Exactly one headphone cord. It can be dragged to a lit socket and follows the active socket; it rests unplugged after finish, disconnect or stop. No accumulated cables or listening trail.
- Main-board text stays minimal: legends, Total received / Heard / Missed and the separate waiting meter. Setup, narrator chooser and session records stay in dialogs behind icon controls.
- No priority ranking or personalized editorial ordering. Ready items queue FIFO when all sockets are occupied.
- Analogue gauges were requested, but the creator will define their parameters later. Do not invent intensity, relevance or anxiety scores.
- A later style guide can refine the screen without rewriting the state engine.

The old colorful synth direction and accumulating patch leads are superseded. The design is implemented with CSS/SVG; reference photos are discussion material, not backgrounds to paste into the screen.

## Sound and narration

Alerts should be dry, rough and electronic, like radar/control-room signals, without musical chords or reverb. Outlet controls register, category controls short/long rhythm. Both mappings are identification codes and carry no importance meaning. Setup provides sound auditions independent of narration.

Carmit is the current Mac test voice and has unacceptable final pronunciation. ElevenLabs narrator selection is implemented but unconnected. The creator chooses a voice and will approve pronunciation through actual Hebrew listening, especially names, numbers and acronyms. Do not treat Carmit or any invented narrator portrait as approved.

## Files to change

| File under `code/switchboard-touch/public/` | Role |
| --- | --- |
| `operator-panel.css` | Current visual overrides; loaded last |
| `switchboard.css` | Base and dialog styles; older rules can be superseded |
| `index.html` | Board structure, counters, setup and log dialogs |
| `switchboard.js` | UI wiring, socket grid, playback and cord positioning |
| `board-view.js` | Binary lamp codes, display counts, single cord geometry |
| `notification-sound.js` | Outlet registers, category patterns, radar synthesis |
| `narrator-panel.js`, `.css` | Account voice catalogue and Hebrew auditions |

Preserve stable DOM IDs, accessible labels, touch targets, notification states, and backend contracts. At1920×1080 the layout should fit without scrolling; at narrow widths it must avoid horizontal overflow. Test actual touch/audio on the exhibition TV.

## Current counts and timing

Heard increments only at the end of audio playback. Interruptions and expiry are Missed in the summary; the log keeps individual statuses. Ready-but-unoffered items are Waiting, not Missed. Processing/errors are separate. Answer window options15/25/45/90 seconds begin when a lamp is offered, not when queued; playing audio is protected. The screenshot is a technical test session, not a live-news arrival-rate claim.

## Review deliverables

Please propose visual refinements around the current mechanism, including scale, material treatment, legends and icon controls. Keep gauge values and final voice uncommitted until the creator defines/approves them. No physical dimensions or production circuit are finalized.
