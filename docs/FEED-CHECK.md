# Fresh RSS/API check — 4 December 2026

Observation window: **17:24:44–17:26:33 Asia/Jerusalem** (108.8 seconds), four samples approximately 36 seconds apart. This exceeds the server's 20-second cache and the browser's 30-second polling interval.

| Outlet | Direct feed / API items | ID coverage across 4 checks | New IDs |
| --- | --- | --- | --- |
| ynet | 30 / 30 | matched in all 4 | 0 |
| N12 | 20 / 20 | matched in all 4 | 0 |
| Walla | 13 / 13 | matched in all 4 | 0 |
| Maariv | 20 / 20 | matched in all 4 | 1 |
| Channel14 | 10 / 10 | matched in all 4 | 0 |
| Haaretz | unconnected | API explicitly reports blocked RSS | unknown |
| Channel13 | unconnected | API explicitly reports unverified RSS | unknown |

All 93 items exposed by each combined snapshot reached the local API without missing IDs. Counts are rolling snapshot sizes, not a notification arrival rate or a cumulative count. A new Maariv ID replaced an older entry in its 20-item window.

**Actual new-item observation:** Maariv sourceId `1395393`, publication timestamp `2026-12-04T15:24:52Z` (17:24:52 Jerusalem), first present in both direct source and API at sample 4, ending 17:26:33. This is roughly 101 seconds after its publication timestamp. Observation timing is bounded by sampling and publisher caches; this is not a measurement of exact publisher send-to-browser or send-to-audio latency. The check did not inject synthetic events or change the input mode.

Source headline: ילד בן 6 נפצע בינוני מפגיעת רכב בנתיבות ופונה לביה"ח סורוקה  
Source: https://www.maariv.co.il/breaking-news/article-1395393

RSS is near-live polling. The application requests new RSS while a session is running, every 30 seconds; the API cache is 20 seconds. Publisher update/cache delays are additional. This check proves a new RSS item reached the API, not every app push or every item published between samples. It does not prove the particular new item was voiced in the visitor board.

Real publisher-push delivery is not verified; configure/test the selected apps before claiming push coverage.

Narrator check: local bridge identifies **Carmit**. ElevenLabs API and catalogue report unconfigured, zero connected catalogue voices. User confirmed they do not yet have an ElevenLabs account. Free-plan/account options were researched separately; no new narrator or account has been connected.

Raw local evidence is not included in this designer-sharing repository. The four-sample comparison and limitations above summarize the check.
