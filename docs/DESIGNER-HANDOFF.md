# Designer handoff — local listening board

Shared implementation, 7 December 2026. Designer appearance baseline: `a2f3ce2` on `feature/operator-console`. The complete technical legend is in Manual and `outputs/manual/complete-legend.html`. That legend and the live board use the same codebook, pixel geometry and source sound mappings.

## Experience and face

A crowded, text-free touchscreen demands sustained attention to many simultaneous news calls. Fixed position identifies the outlet. The large button color identifies its publisher-supplied main category; the small pixels show independently inferred related topics. Several pixels can illuminate together. Source identity also has a fixed instrument within the selected trial palette. Pitch and recurring rhythm distinguish items. No location, pitch, blink or color indicates urgency or editorial priority.

There are 26 fixed outlet zones in codebook order, read left to right across rows. Two slots per source give 52 buttons; Setup can enable three per source, giving 78. Within a source, the first empty slot in display order is filled. There is no priority among the two or three sockets. The oldest audio-ready item from that source gets its next free slot; an earlier item still preparing can be overtaken. Other sources cannot borrow this zone.

Retain the designer's black field, square geometry, category colors and fixed pixel positions. Idle buttons are dark circles. A calling button pulses and morphs toward a square; its related-topic pixels pulse together in their own colors. While held, the main square and related pixels stay visible. No outlet or category text appears on the board. The requested white **QUEUE** beneath the backlog bars is the queue abbreviation. Strips switch fully off/on; the bottom N strips light for N waiting items. Readable Manual and Log support presentation and explanation.

## Touch and timing

Hold continuously to hear a prepared headline. Its own reminder stops while held; other calls continue. Natural completion while held counts as Heard in full. Early release, touch cancellation, focus loss or interrupted playback records Interrupted and clears that item; it does not pause or return to the queue. Holding after completion never starts a replacement automatically. Mouse hold and held Space/Enter provide equivalents.

Setup offers 10 seconds, 30 seconds, 1 minute (default) or 2 minutes from the time a prepared item reaches a tile. Playing audio may finish beyond the deadline. New arrivals never displace current items. The shared queue is untimed and includes audio-ready items awaiting their source’s slots and preparation beyond its available capacity. Each of twelve bars represents one off-board item; full means 12 or more. The log keeps the exact total. A full Haaretz zone can create queue pressure while every other source is empty.

Stop cancels all reminder instruments, scheduled auditions and narration immediately. Input, board deadlines and logging continue. The speaker control enables or mutes reminders. A deliberate hold can still start narration.

## Listener and records

The former Reset control now means New listener. It acknowledges handover with a brief flash and begins the next numbered listener record. Every tile, waiting item, pitch sequence, intake cursor and response deadline continues. Refresh restores the same listener. This button must not clear the board.

Each listener record separates arrivals during that listener, inherited unresolved items, heard outcomes, expiry/interruption and handover. If Listener 1 receives a headline and Listener 2 completes it, only Listener 2 receives the heard credit. Listener 1 retains Handed over. The log defaults to the current listener and allows previous listeners, all listeners in the stream, and combined totals across saved streams. JSON retains full events; CSV follows the selected view. Records stay in this browser, not in Git or the designer checkout.

## Sound legend

The current rule is **instrument per outlet**, replacing the older category-to-instrument design. Within each of the three palettes, all 26 outlets use distinct recorded instrument identities. Palettes can reuse recordings across their alternative sets. Drums & percussion is the default. Wood & skin and Mallets & metal emphasize those timbres, supplemented with other percussion to keep all outlet identities distinct.

Same-source arrivals advance eight relative percussion offsets: −5, −3, 0, +2, +4, +7, +9 and +12 semitones, then repeat. Tuned mallets follow the C-major pentatonic sequence. These offsets do not claim every drum has a precise musical note. Each item has its own fixed interval and staggered phase; related topics add quieter extra hits within that independent pattern. Related-topic patterns are listed alongside their colors in the manual. Reminders preserve that item's pitch and pattern until heard, expired or deliberately changed by palette selection. There is no backing orchestration loop.

Manual offers low/mid/high auditions for every source and an all-source sequence. Palette changes preserve the board/listener and update unresolved items with a recorded sound-change boundary. Completed items retain their recorded sound metadata. Bundled CC0 VCSL recordings are actual acoustic samples; sample loading failures remain system errors rather than synthetic beep substitutes.

## Full legend and analysis provenance

Manual contains: outlet zone numbering and socket order; a tile drawing; numbered 7×7 pixel map; all fifteen pixel positions, dimensions and hex colors; all source instrument assignments; pitch examples; every signal state and control; listener/log rules; shared queue and offer timing; and input/analysis meanings. Ten topics come from the user's list, four are marked proposed additions, and Unknown is a fallback. Pixel 15 marks unknown main category; pixels 1–14 show inferred topics.

Missing/ambiguous publisher framing remains Unknown. Hebrew/English keyword rules can assign multiple related topics without replacing publisher categories. Direct RSS, public publisher listing, Google News indexed headline, synthetic demo, timed replay and actual paired Android capture retain distinct provenance. Startup snapshots are labelled and excluded by default. Quiet live periods are possible. Connection errors belong to the system, not listener misses.

## Local collaboration boundary

This is the shared implementation. Fetch/pull before editing and follow `DESIGNER-SYNC-WORKFLOW.md`. Physical touchscreen behavior, final Hebrew narration choice and actual publisher app delivery still need field verification.

Current top bar: Stop outside the board; LIVE / DEMO button highlights and switches the active input. Switching input archives the previous stream and preserves its logs. The complete legend shows actual category colors, without the earlier grayscale filter.

Latest user revision: expiration is selectable (10 seconds, 30 seconds, 1 minute or 2 minutes) from offer; remove the top-left logo. QUEUE stays steady and counts source-capacity overflow, including blocked preparation. Preparing for a free socket does not momentarily light Q.

## Current listener directory and continuous demo

The Log opens with All listeners, listing every locally saved listener across all input streams, including those who received zero new items. Each row shows start date/time, input, status, incoming/heard/missed totals and an Open listener button. Listener numbers remain local to their original stream; date/time and input distinguish matching numbers. Opening a row switches archive and listener together and clears stale text/status filters. Current-listener and whole-stream selectors remain available. Browser records from a different origin/computer require export/import or the original browser; this directory does not claim cloud access.

Demo alternates unused real publisher headlines with newly generated topic-tagged scenarios from the connected feeds, paced at the selected demo cadence. It includes existing feed headlines as demonstration material rather than pretending they arrived simultaneously as pushes. Real outlet, supplied category, link and publication time remain intact. When the pool is empty or feeds are unavailable, newly composed fictional Hebrew fillers keep arrivals going. Generated status appears only in the Log and exports, not in the headline or spoken text. A filler’s source position is an assigned rehearsal position, never a statement that the outlet published it. The Log explicitly distinguishes REAL PUBLISHER HEADLINE / paced demo delivery and GENERATED FICTIONAL FILLER.

A browser-wide demo history preserves used normalized headlines, pending real headlines and the generator’s sequence across new listeners, refreshes and input changes. Duplicate headlines across outlets/polls are not replayed. Fillers vary action, topic, setting, sentence form and participation details; a non-wrapping serial continues composition instead of recycling the fourteen old exercise WAVs. Narration reads the actual new text, using the local Carmit preview route or an available configured voice. Instrument identity, item rhythms, continuous hold and selectable offer-window rules are unchanged. Strict LIVE never adds generated fillers.

Demo color correction: real feed headlines often omit publisher categories. `public/tile-color.js` keeps publisher fields unchanged but uses an inferred topic color for paced Demo items when possible. The unknown-publisher pixel remains on; Log and CSV identify `demo-inferred-topic`. Known publisher categories always win. Strict Live stays neutral when publisher framing is missing; items with no recognizable topic remain neutral in Demo as well. The category palette itself is unchanged. This is an explicit Demo presentation fallback introduced for the reported beige-button regression.

Steady rhythm / timing update: each item keeps its instrument and pitch; each item runs at its own fixed tempo and phase, with related topics adding distinct quieter extra hits. Timers prepare beats 200 ms ahead and schedule their exact time on the Web Audio clock. Missed background beats are skipped without a catch-up burst. Holding an item, its expiry, speaker mute or Stop cancel its scheduled voices. Pending old burst signals migrate on load; completed archive records keep their original rhythm metadata. Source/listener changes do not scramble an existing item's rhythm.

Setup → Answer window offers 10 seconds, 30 seconds, 1 minute and 2 minutes. The default remains 1 minute, and the selected value persists after refresh. Changing only this setting preserves the board, queue and listener, recalculates pending deadlines from the original offer time and records the change. Shortening may immediately expire an older pending offer; held narration remains protected. New items promoted from the queue receive the selected full window.

Generated main-topic update: every generated scenario has an explicit `raw.demoMainTopic`, matching `primaryCategory` and a non-neutral codebook color. The topic is assigned by the generator, not attributed to a publisher. Missing topics in unresolved older generated items are repaired without changing their socket, deadline, rhythm or listener. Real publisher fields remain intact. Demo now alternates one real headline and one generated scenario while feed headlines are available; during quiet/offline periods it continues generating. The alternating phase persists across refreshes. This 1:1 mix is an implementation choice to prevent category-less real headlines from crowding generated colors out of the presentation.
Current sound direction supersedes the shared-4/4 experiment: each item repeats at its own fixed 0.5–2.06-second base interval, with a stable staggered start offset. First 78 arrivals have distinct base intervals. The result is an overlapping, raindrop-like texture, not a common downbeat. Related-topic accents use subdivisions of each item's own cycle, retaining the topic-to-pattern mapping and the source instrument/item pitch.

Current light/sound contract: dim category color means an unresolved offer is waiting. A bright main flash follows that item's scheduled main hit; a bright related-topic pixel follows that topic's scheduled accent. The small arrival LED marks any actual scheduled hit from that item. Flashes are driven by scheduled Web Audio voice starts and audio-output timestamps, not an independent flashing animation. Stop, mute, hold and expiry clear their scheduled flashes. While held, the listening tile remains steadily visible. Pixel 15 and the top source-status dots are metadata/status markers, not separate voices. Coincident related accents may share one recorded hit.

Narration portability fix: both Demo and Live need a working voice for new text. In VS Code run npm run dev and open localhost:8810; Live Server is only a static preview. Hosted previews can use a Hebrew browser voice or a configured cloud route. Setup’s Test narration uses the same actual preparation route as headlines, reports the engine that started and completes only after real playback. The prior bundled-WAV test is removed. Temporary absence of a narrator keeps newly received items preparing, shows an operator warning and retries rather than discarding them as visitor misses. Browser voices that load later trigger recovery. Instrument calls are not scheduled for restored items lacking prepared speech. The user must keep holding a cube for narration, as before.

User wording update: do not include “תרחיש דמיוני להדגמה” in generated headlines or narration. Keep generated/fictional status in Log and export metadata only. Existing unresolved generated copy is cleaned on restore without replaying earlier headlines; finished history remains unchanged.

Test headline narration now reads an actual current headline rather than a canned greeting. The canned spoken greeting has been removed. The old generated announcement is also removed at the final synthesis boundary, covering queued generated text as well as new arrivals. Generated/fictional disclosure remains in Log and export metadata only. Both local previews receive this fix.
