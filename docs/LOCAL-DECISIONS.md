# Local decisions and proposals

## Confirmed user decisions

- Earlier fixes were developed in a separately named local folder. On 7 December 2026 the user explicitly requested integration and a verified push to the shared branch; that instruction supersedes the earlier local-only restriction for this update.
- Dense, text-free board; fixed outlet positions, publisher main category and analyzed related topics; technical Manual and readable Log for presentations.
- Touchscreen only, continuously press to listen; actual instrument recordings and item-specific recurring sound until heard or disappearance.
- New listener preserves every tile and queued item. Personal logs plus a combined total.
- Instrument identity follows the media outlet, mostly drums/percussion; different item pitches.
- Shared backlog includes a source whose own slots are full even when other sources are empty.
- Full manual legend. Add Q beneath the backlog counter to mean Queue.
- Queue strips are binary lamps, filling bottom-up one per item. Move Stop into the top bar, remove the top-left logo, add a LIVE / DEMO indicator/button and show real legend colors.
- User observed repeated instruments; remove shared instruments between outlets within each selected palette.

## Current implementation choices, open to revision

- Two slots per outlet by default; three available. Fixed first-empty slot order, oldest audio-ready item within source. This is not editorial priority.
- Selectable 10 / 30 / 60 / 120-second offer window, starting after audio preparation. Backlog is untimed. Only preparation beyond available source capacity counts toward it; preparation for a free socket does not. Twelve bars saturate at 12+.
- Three trial palettes, each 26 unique identities. Palettes may share recordings across alternatives; Wood/Metal are timbral emphases with other percussion filling the set.
- Eight relative drum offsets and pentatonic tuned notes; independent per-item beats with topic-specific extra hits.
- Brief flash acknowledges listener handover; refresh preserves listener identity.
- Ten user topics plus four explicitly proposed additions and Unknown fallback.

## Parked / unimplemented

Final exhibition instrumentation, physical display testing, final narrator, any replacement of keyword tagging by a model, and accelerated replay for denser live presentation. Do not silently treat these as decided features.

Latest user revision: expiration is selectable (10 seconds, 30 seconds, 1 minute or 2 minutes) from offer; remove the top-left logo. Q stays steady and counts source-capacity overflow, including blocked preparation. Preparing for a free socket does not momentarily light Q.

## User revision — listener history and endless mixed demo

- Show all past listeners, including every saved input stream, from one directory.
- Demo should not repeat notifications: use real feed material and generate fillers to keep it running.
- Spell the counter label QUEUE, replacing Q.

Implementation: real and generated headlines alternate, with fresh fictional fillers in a regular alternating mix. Deduplicate normalized titles and persist history/pending pool/generator serial across refresh and listener changes. Fictional status is present in the Log and exports only; source positions are rehearsal assignments. Local Hebrew composition rules provide fresh text without a paid model. This is the chosen implementation of the requested generation layer, not a claim that AI analysis or external LLM integration was requested.

Demo color correction: real feed headlines often omit publisher categories. `public/tile-color.js` keeps publisher fields unchanged but uses an inferred topic color for paced Demo items when possible. The unknown-publisher pixel remains on; Log and CSV identify `demo-inferred-topic`. Known publisher categories always win. Strict Live stays neutral when publisher framing is missing; items with no recognizable topic remain neutral in Demo as well. The category palette itself is unchanged. This is an explicit Demo presentation fallback introduced for the reported beige-button regression.

Steady rhythm / timing update: each item keeps its instrument and pitch; each item runs at its own fixed tempo and phase, with related topics adding distinct quieter extra hits. Timers prepare beats 200 ms ahead and schedule their exact time on the Web Audio clock. Missed background beats are skipped without a catch-up burst. Holding an item, its expiry, speaker mute or Stop cancel its scheduled voices. Pending old burst signals migrate on load; completed archive records keep their original rhythm metadata. Source/listener changes do not scramble an existing item's rhythm.

Setup → Answer window offers 10 seconds, 30 seconds, 1 minute and 2 minutes. The default remains 1 minute, and the selected value persists after refresh. Changing only this setting preserves the board, queue and listener, recalculates pending deadlines from the original offer time and records the change. Shortening may immediately expire an older pending offer; held narration remains protected. New items promoted from the queue receive the selected full window.

Generated main-topic update: every generated scenario has an explicit `raw.demoMainTopic`, matching `primaryCategory` and a non-neutral codebook color. The topic is assigned by the generator, not attributed to a publisher. Missing topics in unresolved older generated items are repaired without changing their socket, deadline, rhythm or listener. Real publisher fields remain intact. Demo now alternates one real headline and one generated scenario while feed headlines are available; during quiet/offline periods it continues generating. The alternating phase persists across refreshes. This 1:1 mix is an implementation choice to prevent category-less real headlines from crowding generated colors out of the presentation.
Current sound direction supersedes the shared-4/4 experiment: each item repeats at its own fixed 0.5–2.06-second base interval, with a stable staggered start offset. First 78 arrivals have distinct base intervals. The result is an overlapping, raindrop-like texture, not a common downbeat. Related-topic accents use subdivisions of each item's own cycle, retaining the topic-to-pattern mapping and the source instrument/item pitch.

Current light/sound contract: dim category color means an unresolved offer is waiting. A bright main flash follows that item's scheduled main hit; a bright related-topic pixel follows that topic's scheduled accent. The small arrival LED marks any actual scheduled hit from that item. Flashes are driven by scheduled Web Audio voice starts and audio-output timestamps, not an independent flashing animation. Stop, mute, hold and expiry clear their scheduled flashes. While held, the listening tile remains steadily visible. Pixel 15 and the top source-status dots are metadata/status markers, not separate voices. Coincident related accents may share one recorded hit.

## User decision — document page visual direction

The user selected the typewriter-fair-flyer reference for **Complete board legend** and **The listening record**: warm paper, black monospaced lettering and ASCII-like framed/dashed dividers. Keep the live switchboard visually distinct, and preserve the actual category colors in the legend. The local reference copy is `references/visual/typewriter-fair-flyer-reference.jpg`.

Narration bug report and fix: the user reported that the designer heard instruments but no speech after the update, and requested a fix. Preserve the designer’s font-only commit. Confirmed regressions: new Demo text needs synthesis while readiness still skipped Demo; the setup speech test used an old bundled WAV; the legacy launcher checked/proxied port 5173 after the app moved to 8810. Fix the actual narration test, delayed-voice/fallback behavior, truthful readiness and retries, and correct launcher wiring. Do not silently replace new headlines with unrelated recorded speech or pretend a missing voice is available.

User wording update: do not include “תרחיש דמיוני להדגמה” in generated headlines or narration. Keep generated/fictional status in Log and export metadata only. Existing unresolved generated copy is cleaned on restore without replaying earlier headlines; finished history remains unchanged.

Test headline narration now reads an actual current headline rather than a canned greeting. The canned spoken greeting has been removed. The old generated announcement is also removed at the final synthesis boundary, covering queued generated text as well as new arrivals. Generated/fictional disclosure remains in Log and export metadata only. Both local previews receive this fix.

Designer launch/hosting: the user requested both a shareable internet link and a no-command VS Code launch. `.vscode/launch.json` runs `scripts/start-vscode.cjs` using the desktop editor's included Node runtime via ELECTRON_RUN_AS_NODE; Node 24+ is checked, a free local port is selected, and the browser opens via serverReadyAction. No installed runtime is copied into project assets. The hosted Worker now collects all public assets recursively, including recently added narration/demo modules. `check-worker.mjs` follows the actual module graph, verifies all instrument WAVs and checks the hosted API. A hosted URL uses browser Hebrew speech or a configured cloud voice, not the developer’s private Mac narrator.

Hosting verification: the current Sites account exposes only custom/workspace audiences and external_visitor_invites_enabled=false. The prepared hosted copy is NOT a working designer-share URL, and no invitation was sent. Do not claim publication or external access. The VS Code route remains independently available.

User revision — 7 December 2026: switching LIVE/DEMO must not turn the speaker off. Remove Stop completely from the UI and remove the QUEUE meter. Implementation: resetStream cancels prior-stream audio and stale unlocks while retaining enabled/muted state. Remove control markup, handlers, styles and legend entries, plus the obsolete queue-meter demo. Internal source-capacity waiting and its Log records remain to avoid silently dropping notifications; the request was applied to the board display.

User approval — 8 December 2026: the reported Demo issue means arrival timing, not failed playback. Replace regular intake with random gaps, clusters and quiet patches. The user explicitly approved news clusters from several sources. Implementation choices: Dense timing ranges of 1–5 s / 180–520 ms / 8–20 s, groups of 4–10 distinct outlets, lexical shared-term grouping for real headlines and separate generated story templates otherwise. Preserve per-item reminder rhythms, strict Live behavior, designer styling and provenance. Save locally for review; do not push this revision while the designer may be working unless asked.

Publication approval — 8 December 2026: user explicitly requested pushing the approved irregular Demo arrivals and cross-source story clusters to Git.

User approval — 8 December 2026: upload the complete shareable project to Git and publish through GitHub Pages. Pages serves docs/index.html and docs/site; code/web-hosting contains the independent Vercel headline service. Build-time rewriting makes asset paths relative and API URLs explicit without changing the local board. No account credentials, phone archives or browser records are published.

User revision — 8 December 2026: the New listener control is a plain filled white square, placed in the top bar before LIVE at the same height as the DEMO highlight (28 px). The board's right-hand control column was removed, so the outlet grid uses the full width.

User revision — 8 December 2026: remove the Manual (complete board legend) and Log tabs together with their content. Removed: both tab buttons, both views, the manual builders (blueprint, pixel map, topic index, sound index and audition, state/control legends) and the Log rendering, filters and JSON/CSV export buttons. Records are still saved in browser storage; only the in-page viewing and export UI is gone. The legacy CSS for those views is left in place, unused. The user will specify a new legend later in a particular form — do not rebuild a legend until they describe it. This supersedes the earlier "Full manual legend" and "readable Log" decisions.

User request — 8 December 2026: while a coloured tile is held and its narration plays, show beneath that outlet's column, stacked: the news source; a large swatch with the main (large-tile) category name; a small swatch with each related-topic (small-pixel) category name. Implementation: a readout lane under the outlet grid, visible only while an item is playing. User revision the same day: no top line, and the readout always sits in the same place at the left rather than following the column; the unknown-publisher pixel is listed when lit, matching the board.

User request — 8 December 2026: add a counter at the bottom right of the board showing incoming, heard, interrupted and missed, with a circular refresh-arrow button beside it that starts a New listener; remove the white square from the top bar. Implementation: counts are the current listener's record (they restart at 0 for each new listener, while the board itself keeps running); Missed = offers that expired unanswered. The refresh button is the same New listener control, moved and re-iconed. The selected-tab grey background was also removed at the user's request.

User decision — 8 December 2026: counter words and the bottom-left readout use a Cambria-like serif that every device can show. Assistant proposal accepted by the user: Caladea (SIL OFL 1.1, metric-compatible with Cambria), bundled at public/fonts/ (and docs/site/fonts/) with its licence as Caladea-OFL.txt, downloaded from the google/fonts repository. Counter numbers stay Helvetica. Bottom texts are 11px with 0.05em letter-spacing; all bottom text is white; numbers centred over their labels. `.ttf` was added to the MIME tables in dev.mjs and build-prototype.mjs so local and hosted builds serve the font.

User trial — 8 December 2026: the counter numbers and words and the bottom-left readout now try Avenir (installed on Apple devices only; other systems fall back to Helvetica/Arial). Avenir is commercial and is not bundled. The Caladea files remain for switching back; Nunito Sans is the assistant-proposed free bundled alternative if Avenir is kept. User asked to push this state to Git.

User revision — 8 December 2026: Set Conditions follows the board's visual language: Avenir, white on black, clear type hierarchy, open spacing, no rectangular frames, and essential copy only. Avenir remains a system font with Helvetica/Arial fallback; it is not bundled. All existing settings and source route information remain available.

User revision — 8 December 2026: slow socket blinking only; leave notification sound rhythms unchanged. Visual pulses sample actual scheduled sound starts with at least 1.2 seconds between flashes per item, lasting 220 ms. Not every sound now has a corresponding flash. Items keep independent timing; hold, mute, expiry and stream changes clear the visual throttle alongside queued flashes.

User typography revision — 8 December 2026: use tracking 50 (0.05em) across all interface text, including Set Conditions, board readouts and counters. This supersedes earlier title-specific negative tracking and wider uppercase tracking.

User revision — 8 December 2026: remove dropdown underlines and rectangular pressed/open frames. Set Conditions now uses borderless, touch and keyboard operable listbox menus backed by the existing form selects; disabled options are gray. Unavailable source routes and sources reporting a failed check are gray; failed feeds are disabled and unchecked in the form until a successful check; background polling still retries the current input configuration. Remove the notification-sound setting; the main speaker button controls mute, and instrument alerts remain the active sound type. Apply is a white 88 × 88 px square with black text.

User revision — 8 December 2026: remove Console Notice, including its popup and floating alert button. Setup retains its inline connection errors and validation; nonvisual status announcements remain for assistive technology.

User clarification — 8 December 2026: unavailable sources cannot be marked. Disable and uncheck them, including feeds that failed the latest connection check. A later successful check enables selection again; Select All skips unavailable sources.

User copy revision — 8 December 2026: remove the “Changes start a new stream, except the answer window.” sentence from Set Conditions.

User revision — 8 December 2026: replace Close in Set Conditions with an X (accessible label: Close settings). Restore Apply to white text on black, without the white square, at the bottom of the form.

Source-selection correction — 8 December 2026: the previous UI only disabled sources that already had a failed report; unchecked sources had never been checked. Set Conditions now checks all 26 routes when opened. Pending, failed, empty and unconfigured routes are gray, unchecked and disabled. Successful non-empty routes become selectable; Select All skips unavailable inputs. The current board keeps its input configuration until Apply. Connection checks do not inject their headlines into the board.
