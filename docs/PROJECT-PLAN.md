> Current implementation update, 7 December 2026: [Designer handoff](DESIGNER-HANDOFF.md) and [PDR](PDR.md) supersede earlier interaction/sound plans below. The default face now uses touchscreen-only continuous press to listen, recorded acoustic instruments, and a stable individual rhythm for every item. Manual → Run changing demo starts shuffled arrivals. The previous headphone cord and click/drag mechanism remain only in the historical legacy interface.

# Current project plan

4 December 2026. This document summarizes current decisions rather than carrying forward older concept history.

1. **Digital prototype:** browser on a touch-enabled Android smart TV; Mac supplies local collection, text-to-speech and archives. Current 20 sockets in a compact 4×5 grid, single headphone cord, binary lamps, radar alerts, FIFO backlog, counters and retained logs are implemented.
2. **Inputs:** five verified publisher RSS feeds plus explicitly disconnected Haaretz/Channel13. RSS checks every30s with20s API cache; publisher latency is additional. Android listener/bridge is built, but complete genuine publisher-push coverage is unverified. Rehearsal is synthetic. Recorded replay preserves observation timing and is labelled.
3. **Text and voice:** RSS/captured alerts are already text, so this pipeline needs TTS, not Whisper transcription. Category assignment is publisher metadata/transparent keyword baseline with unclassified fallback. No invented intensity or importance score. Carmit is temporary; ElevenLabs account/key, narrator audition and pronunciation approval remain outstanding.
4. **Interaction:** a ready item gets a free socket or FIFO queue position. Offered items have a configurable answer window. Selecting another socket interrupts the previous narration. Heard requires completed playback. Logs preserve arrival/source times, revisions and state changes; Reset keeps archives. Source errors are technical errors, not visitor misses.
5. **Sound mapping:** unique outlet registers and category short/long patterns. Radar/telemetry synthesis is dry and inharmonic. No priority hierarchy or colored-light coding.
6. **Physical phase:** fabricate an actual panel with insertion-detect audio jacks, binary lamps and an Arduino-compatible controller. Computer owns feed/TTS/logging. The six-jack firmware starter reports insertion and drives lamps; it is not final12-jack firmware or a safe headphone audio router. Circuit design, isolated insertion sensing, audio switching, fabrication and hardware tests remain required.
7. **Deferred:** creator-defined gauge parameters, final narrator, final style guide, physical socket count, fabrication dimensions, verified phone apps/channels and longer busy-period recordings. Tweets/X are research only, not connected.
8. **Sharing:** user explicitly authorizes GitHub now. Repository defaults private for designer collaboration. Credentials, publisher archives, browser records, private hosting identifiers and local Git history are excluded. This does not constitute approval of the final narrator or fabrication plan.

## Dependencies

Core: Node24+, Python3.9+, modern browser. No third-party application packages. Mac speech uses installed Carmit plus macOS say/afconvert. ElevenLabs is optional and needs server-side account credentials. Android rebuild needs JDK and Android SDK35. Do not copy SDKs or account credentials into this repository.

## API/runtime boundaries

Local UI5173; paired Mac bridge8766. `GET /api/feeds`, `GET /api/health`, `GET /api/voices`, `POST /api/voice`; paired bridge provides local speech and captured event endpoints. Local pairing code is generated privately, never committed. Cloud and local inputs remain distinguishable. The current app can build a Worker bundle, but the owner's private hosting binding is not included.
