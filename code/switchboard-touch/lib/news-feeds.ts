/** RSS headlines are publisher feed items, not a record of phone push delivery. */
export type FeedDefinition = { id: string; name: string; url: string; defaultCategory?: string; format?: "rss" | "publisher-page" | "indexed-rss"; publisherDomain?: string };
export type OutletDefinition = {
  id: string; name: string; displayName: string; hebrewName: string; website: string;
  rssAvailable: boolean; rssUrl: string | null; rssStatus: "verified" | "blocked" | "unverified";
  indexedUrl?: string; indexedAvailable?: boolean; indexedCheckedAt?: string;
  headlinesUrl?: string; headlinesAvailable?: boolean; headlinesCheckedAt?: string;
  rssLabel: string; evidenceNote: string; checkedAt: string; pushStatus: "collector-test-required";
};
/** Exact user-selected outlets. Availability records a dated direct check, not a delivery guarantee. */
export const OUTLETS: readonly OutletDefinition[] = [
  {
    "id": "ynet",
    "name": "ynet",
    "displayName": "ynet",
    "hebrewName": "ynet",
    "website": "https://www.ynet.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.ynet.co.il/Integration/StoryRss2.xml",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:30:39.556377+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "n12",
    "name": "N12",
    "displayName": "N12",
    "hebrewName": "חדשות 12",
    "website": "https://www.n12.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://www.n12.co.il/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "channel13",
    "name": "Channel 13",
    "displayName": "Channel 13",
    "hebrewName": "חדשות 13",
    "website": "https://13tv.co.il/news/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://13tv.co.il/news/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "kan",
    "name": "Kan News",
    "displayName": "Kan News",
    "hebrewName": "כאן חדשות",
    "website": "https://www.kan.org.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "blocked",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Direct publisher access returned HTTP 403. Public Google News RSS index returned HTTP 200 with exact-publisher metadata. Indexed headlines are filtered to the requested publisher domain and may be delayed; this is not direct RSS or actual app push receipt.",
    "checkedAt": "2026-12-07T15:47:12.271435+00:00",
    "pushStatus": "collector-test-required",
    "indexedAvailable": true,
    "indexedUrl": "https://news.google.com/rss/search?q=site%3Akan.org.il+when%3A7d&hl=he&gl=IL&ceid=IL%3Ahe",
    "indexedCheckedAt": "2026-12-07T15:53:01.973208+00:00"
  },
  {
    "id": "channel14",
    "name": "Channel 14",
    "displayName": "Channel 14",
    "hebrewName": "עכשיו 14",
    "website": "https://www.c14.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.c14.co.il/feed/",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:30:39.557263+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "i24news",
    "name": "i24NEWS",
    "displayName": "i24NEWS",
    "hebrewName": "i24NEWS",
    "website": "https://www.i24news.tv/he",
    "rssAvailable": true,
    "rssUrl": "https://www.i24news.co.il/feed",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Hebrew feed linked by the official .tv homepage; publisher feed host changed to i24news.co.il.",
    "checkedAt": "2026-12-07T09:43:09.992965+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "walla",
    "name": "Walla",
    "displayName": "Walla",
    "hebrewName": "וואלה",
    "website": "https://www.walla.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.walla.co.il/rss/homepagetaste",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:30:39.556994+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "haaretz",
    "name": "Haaretz",
    "displayName": "Haaretz",
    "hebrewName": "הארץ",
    "website": "https://www.haaretz.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "blocked",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Direct publisher access returned HTTP 403. Public Google News RSS index returned HTTP 200 with exact-publisher metadata. Indexed headlines are filtered to the requested publisher domain and may be delayed; this is not direct RSS or actual app push receipt.",
    "checkedAt": "2026-12-07T15:47:12.271435+00:00",
    "pushStatus": "collector-test-required",
    "indexedAvailable": true,
    "indexedUrl": "https://news.google.com/rss/search?q=site%3Ahaaretz.co.il+when%3A7d&hl=he&gl=IL&ceid=IL%3Ahe",
    "indexedCheckedAt": "2026-12-07T15:53:01.973208+00:00"
  },
  {
    "id": "israel-hayom",
    "name": "Israel Hayom",
    "displayName": "Israel Hayom",
    "hebrewName": "ישראל היום",
    "website": "https://www.israelhayom.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.israelhayom.co.il/rss.xml",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:42:09.745626+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "maariv",
    "name": "Maariv",
    "displayName": "Maariv",
    "hebrewName": "מעריב",
    "website": "https://www.maariv.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.maariv.co.il/rss/rssfeedsmivzakichadashot",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:30:39.557139+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "hamal",
    "name": "Hamal",
    "displayName": "Hamal",
    "hebrewName": "חמ״ל",
    "website": "https://hamal.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://hamal.co.il/main",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "mako",
    "name": "mako",
    "displayName": "mako",
    "hebrewName": "מאקו",
    "website": "https://www.mako.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://rcs.mako.co.il/rss/31750a2610f26110VgnVCM1000005201000aRCRD.xml",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Earlier audit calls this n12; actual RSS channel title is mako news. Do not count it as both brands.",
    "checkedAt": "2026-12-07T09:30:39.556847+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "v1",
    "name": "V1",
    "displayName": "V1",
    "hebrewName": "V1",
    "website": "https://www.v-1.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://www.v-1.co.il/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "calcalist",
    "name": "Calcalist",
    "displayName": "Calcalist",
    "hebrewName": "כלכליסט",
    "website": "https://www.calcalist.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://www.calcalist.co.il/home/0,7340,L-8,00.html",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "globes",
    "name": "Globes",
    "displayName": "Globes",
    "hebrewName": "גלובס",
    "website": "https://www.globes.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=2",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:42:09.095792+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "themarker",
    "name": "TheMarker",
    "displayName": "TheMarker",
    "hebrewName": "TheMarker",
    "website": "https://www.themarker.com/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "blocked",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Direct publisher access returned HTTP 403. Public Google News RSS index returned HTTP 200 with exact-publisher metadata. Indexed headlines are filtered to the requested publisher domain and may be delayed; this is not direct RSS or actual app push receipt.",
    "checkedAt": "2026-12-07T15:47:12.271435+00:00",
    "pushStatus": "collector-test-required",
    "indexedAvailable": true,
    "indexedUrl": "https://news.google.com/rss/search?q=site%3Athemarker.com+when%3A7d&hl=he&gl=IL&ceid=IL%3Ahe",
    "indexedCheckedAt": "2026-12-07T15:53:01.973208+00:00"
  },
  {
    "id": "bizportal",
    "name": "Bizportal",
    "displayName": "Bizportal",
    "hebrewName": "ביזפורטל",
    "website": "https://www.bizportal.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://www.bizportal.co.il/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "ice",
    "name": "ICE",
    "displayName": "ICE",
    "hebrewName": "ICE",
    "website": "https://www.ice.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://www.ice.co.il/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "arutz7",
    "name": "Arutz 7",
    "displayName": "Arutz 7",
    "hebrewName": "ערוץ 7",
    "website": "https://www.inn.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.inn.co.il/Rss.aspx?act=.1",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:42:09.562768+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "srugim",
    "name": "Srugim",
    "displayName": "Srugim",
    "hebrewName": "סרוגים",
    "website": "https://www.srugim.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.srugim.co.il/feed",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:42:10.531664+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "kikar",
    "name": "Kikar HaShabbat",
    "displayName": "Kikar HaShabbat",
    "hebrewName": "כיכר השבת",
    "website": "https://www.kikar.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.kikar.co.il/feed",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:42:10.495823+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "bhol",
    "name": "Behadrei Haredim",
    "displayName": "Behadrei Haredim",
    "hebrewName": "בחדרי חרדים",
    "website": "https://www.bhol.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "blocked",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Direct publisher access returned HTTP 403. Public Google News RSS index returned HTTP 200 with exact-publisher metadata. Indexed headlines are filtered to the requested publisher domain and may be delayed; this is not direct RSS or actual app push receipt.",
    "checkedAt": "2026-12-07T15:47:12.271435+00:00",
    "pushStatus": "collector-test-required",
    "indexedAvailable": true,
    "indexedUrl": "https://news.google.com/rss/search?q=site%3Abhol.co.il+when%3A7d&hl=he&gl=IL&ceid=IL%3Ahe",
    "indexedCheckedAt": "2026-12-07T15:53:01.973208+00:00"
  },
  {
    "id": "0404",
    "name": "0404",
    "displayName": "0404",
    "hebrewName": "חדשות 0404",
    "website": "https://www.0404.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://0404.co.il/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "hidabroot",
    "name": "Hidabroot",
    "displayName": "Hidabroot",
    "hebrewName": "הידברות",
    "website": "https://www.hidabroot.org/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://www.hidabroot.org/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  },
  {
    "id": "one",
    "name": "ONE",
    "displayName": "ONE",
    "hebrewName": "ONE",
    "website": "https://www.one.co.il/",
    "rssAvailable": true,
    "rssUrl": "https://www.one.co.il/rss",
    "rssStatus": "verified",
    "rssLabel": "RSS headlines",
    "evidenceNote": "Direct publisher XML access checked 7 December 2026; not app push delivery.",
    "checkedAt": "2026-12-07T09:42:10.886904+00:00",
    "pushStatus": "collector-test-required"
  },
  {
    "id": "sport5",
    "name": "Sport 5",
    "displayName": "Sport 5",
    "hebrewName": "ספורט 5",
    "website": "https://www.sport5.co.il/",
    "rssAvailable": false,
    "rssUrl": null,
    "rssStatus": "unverified",
    "rssLabel": "RSS not connected",
    "evidenceNote": "Public publisher headline listing returned HTTP 200; structured JSON/headline anchors parsed directly. This is publisher-page polling, not RSS or captured app pushes.",
    "checkedAt": "2026-12-07T09:42:00Z",
    "pushStatus": "collector-test-required",
    "headlinesUrl": "https://www.sport5.co.il/",
    "headlinesAvailable": true,
    "headlinesCheckedAt": "2026-12-07T15:47:12.271435+00:00"
  }
];
export const FEEDS: readonly FeedDefinition[] = OUTLETS.filter(o=>o.rssAvailable&&o.rssUrl||o.headlinesAvailable&&o.headlinesUrl||o.indexedAvailable&&o.indexedUrl).map(o=>({id:o.id,name:o.name,url:o.rssAvailable?o.rssUrl!:o.headlinesAvailable?o.headlinesUrl!:o.indexedUrl!,format:o.rssAvailable?'rss' as const:o.headlinesAvailable?'publisher-page' as const:'indexed-rss' as const,publisherDomain:new URL(o.website).hostname.replace(/^www\./,'')}));
export type NewsItem = {
  id: string; source: string; sourceName: string; sourceId: string;
  title: string; body: string; text: string; url: string | null;
  publishedAt: string | null; category: string; categoryMethod: "publisher" | "keyword-baseline" | "unclassified";
  inputKind: "rss" | "publisher-page" | "indexed-rss";
  publisherCategories: string[]; primaryCategory: string | null; primaryCategoryMethod: string; relatedTopics: string[]; analysisMethod: string;
};
export const MAX_FEED_BYTES = 1_500_000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, entity: string) => {
    if (!entity.startsWith("#")) return ENTITIES[entity.toLowerCase()] ?? whole;
    const n = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
    return Number.isFinite(n) && n >= 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "�";
  });
}

/** Decode XML text, strip publisher HTML, and normalize layout whitespace only. */
export function plainText(value: string): string {
  return decodeEntities(decodeEntities(value).replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ").replace(/<[^>]*>/g, " ")).replace(/[\s\u00a0]+/g, " ").trim();
}

type XmlNode = { name: string; attrs: Record<string, string>; children: XmlNode[]; parts: (string | XmlNode)[] };
function xmlTree(xml: string): XmlNode {
  if (xml.length > MAX_FEED_BYTES || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("Unsupported or oversized XML feed");
  const root: XmlNode = { name: "#document", attrs: {}, children: [], parts: [] };
  const stack = [root];
  const token = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/[\w:.-]+\s*>|<[\w:.-]+(?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?\s*\/?>|[^<]+/g;
  let position = 0, nodes = 0;
  for (const match of xml.matchAll(token)) {
    if (match.index !== position) throw new Error("Malformed XML feed");
    const s = match[0]; position += s.length;
    const parent = stack[stack.length - 1];
    if (s.startsWith("<![CDATA[")) { parent.parts.push(match[1]); continue; }
    if (s.startsWith("<!--") || s.startsWith("<?")) continue;
    if (s.startsWith("</")) {
      if (stack.length === 1 || stack.pop()!.name !== s.slice(2, -1).trim().toLowerCase()) throw new Error("Malformed XML feed");
      continue;
    }
    if (!s.startsWith("<")) { parent.parts.push(s); continue; }
    if (++nodes > 35_000 || stack.length > 60) throw new Error("XML feed is too complex");
    const name = /^<([\w:.-]+)/.exec(s)![1].toLowerCase();
    const attrs: Record<string, string> = {};
    for (const a of s.matchAll(/([\w:.-]+)\s*=\s*(["'])([\s\S]*?)\2/g)) attrs[a[1].toLowerCase()] = decodeEntities(a[3]);
    const child: XmlNode = { name, attrs, children: [], parts: [] };
    parent.children.push(child);
    parent.parts.push(child);
    if (!s.endsWith("/>")) stack.push(child);
  }
  if (position !== xml.length || stack.length !== 1 || root.children.length !== 1) throw new Error("Malformed XML feed");
  return root.children[0];
}
function localName(n: XmlNode): string { return n.name.split(":").pop()!; }
function child(n: XmlNode, ...names: string[]): XmlNode | undefined { return n.children.find(c => names.includes(localName(c))); }
function content(n: XmlNode | undefined): string { return n ? n.parts.map(p => typeof p === "string" ? p : content(p)).join("") : ""; }
function safeUrl(value: string, base: string): string | null {
  if (!value.trim()) return null;
  try { const u = new URL(decodeEntities(value.trim()), base); return ["http:", "https:"].includes(u.protocol) ? u.href : null; } catch { return null; }
}
function dateString(value: string): string | null { const t = Date.parse(value.trim()); return Number.isFinite(t) ? new Date(t).toISOString() : null; }
function hash(value: string): string { let h = 2166136261, j = 0x9e3779b9; for (const c of value) { h ^= c.codePointAt(0)!; h = Math.imul(h, 16777619); j = Math.imul(j ^ c.codePointAt(0)!, 2246822519); } return (h >>> 0).toString(36) + (j >>> 0).toString(36); }

const CATEGORY_RULES: [string, RegExp][] = [
  ["sport", /כדורגל|כדורסל|ליגת|אליפות|אולימפי|ספורט|גביע|נבחרת|טניס|הפועל|מכבי|football|basketball|sports/i],
  ["finance", /כלכל|בורסה|מניות|ריבית|אינפלציה|שקל|תקציב|בנק ישראל|מס הכנסה|finance|economy|stocks/i],
  ["environment", /מזג[ -]האוויר|גשם|שרב|טמפרטור|אקלים|זיהום|סביבה|התחממות|שיטפו|weather|climate|environment/i],
  ["science-tech", /טכנולוג|מדע|מחקר|בינה מלאכותית|חלל|נאס["״]?א|רובוט|סייבר|science|technology|artificial intelligence/i],
  ["politics", /ממשלה|כנסת|בחירות|קואליציה|אופוזיציה|מפלג|נתניהו|ליברמן|בנט|שר החוץ|שר הביטחון|politic|election/i],
  ["foreign-affairs", /ארה["״]?ב|ארצות הברית|אירופ|אוקראינ|רוסיה|בריטניה|צרפת|סין|האו["״]?ם|נאט["״]?ו|טראמפ|world|international/i],
  ["current-affairs", /צבא|צה["״]?ל|ביטחו|פיגוע|משטרה|תאונה|פצוע|הרוג|אזעקה|טיל|רקטה|ירי|חקירה|חטופ|עזה|לבנון|איראן|חדשות|breaking/i],
];
export function classifyCategory(text: string, publisherCategories: string[] = [], fallback?: string): {category: string; categoryMethod: NewsItem["categoryMethod"]} {
  const supplied = publisherCategories.join(" ");
  const publisher = CATEGORY_RULES.find(([, regex]) => regex.test(supplied));
  if (publisher) return { category: publisher[0], categoryMethod: "publisher" };
  if (fallback) return { category: fallback, categoryMethod: "publisher" };
  const keyword = CATEGORY_RULES.find(([, regex]) => regex.test(text));
  return keyword ? {category: keyword[0], categoryMethod: "keyword-baseline"} : {category: "unclassified", categoryMethod: "unclassified"};
}

/** Multi-label baseline, independent of publisher framing. No paid model/key needed. */
export function analyzeTopics(text: string, publisherCategories: string[] = [], publisherSection?: string) {
  const sections: Record<string, string> = {
    "politics":"politics", "פוליטי":"politics", "פוליטיקה":"politics", "פוליטי מדיני":"politics",
    "local":"local", "בארץ":"local", "חדשות בארץ":"local", "מקומי":"local",
    "world":"world", "בעולם":"world", "חדשות בעולם":"world", "foreign-affairs":"world",
    "economics":"economics", "finance":"economics", "כלכלה":"economics", "עסקים":"economics",
    "health":"health", "בריאות":"health", "science-tech":"science-tech", "מדע":"science-tech", "טכנולוגיה":"science-tech",
    "sport":"sport", "sports":"sport", "ספורט":"sport", "culture":"culture", "תרבות":"culture", "תרבות ובידור":"culture",
    "environment":"environment", "סביבה":"environment", "weather":"weather", "מזג אוויר":"weather",
    "security":"security", "צבא וביטחון":"security", "ביטחוני":"security", "justice":"justice", "משפט ופלילים":"justice",
    "society":"society", "חינוך":"society", "religion":"religion", "יהדות":"religion"
  };
  const mapped = (value: string) => sections[value.trim().toLowerCase()] || null;
  const primaryCategory = publisherSection ? mapped(publisherSection) : publisherCategories.length === 1 ? mapped(publisherCategories[0]) : null;
  const rules: [string, RegExp][] = [
    ["politics", /ממשלה|כנסת|בחירות|קואליציה|אופוזיציה|מפלג|תקציב המדינה|\bpolitic|government|election|parliament/i],
    ["local", /עיריי|מועצה מקומית|תושבי|שכונ|רחוב|תחבורה ציבורית|\bcity\b|municipal|local council|neighborhood/i],
    ["world", /ארצות הברית|ארה[״"׳']?ב|אירופ|אוקראינ|בריטניה|צרפת|רוסיה|\bworld\b|international|foreign|united states/i],
    ["economics", /כלכל|בורסה|מניות|ריבית|אינפלציה|תקציב|מימון|שקל|בנק|econom|budget|funding|inflation|stocks/i],
    ["health", /בריאות|רפוא|בית חולים|בתי חולים|חיסון|מגפה|חולה|hospital|health|medical|vaccine/i],
    ["science-tech", /מדע|טכנולוג|מחקר|חלל|סייבר|בינה מלאכותית|רובוט|science|research|technology|artificial intelligence|cyber/i],
    ["sport", /ספורט|כדורגל|כדורסל|ליגה|אליפות|מכבי|הפועל|אולימפי|\bsport|football|basketball|championship/i],
    ["culture", /תרבות|קולנוע|מוזיק|מוסיק|תיאטרון|מוזיאון|סרט חדש|פסטיבל|ספריי|library|culture|cinema|music|theatre|festival/i],
    ["environment", /סביבה|אקלים|זיהום|פליטות|מיחזור|שימור|environment|climate|pollution|emissions|conservation/i],
    ["weather", /מזג[ -]האוויר|מזג אוויר|גשם|שרב|סופה|סוער|שיטפון|הצפ(?:ה|ות|ת)|תחזית|weather|storm|rain|flood|heatwave/i],
    ["security", /צה[״"]?ל|ביטחו|צבא|מלחמה|טיל|רקטה|חטופ|פיגוע|military|security|missile|army|hostage/i],
    ["justice", /משטרה|חקירה|משפט|מעצר|נעצר|פלילי|בית המשפט|police|court|arrest|crime|justice/i],
    ["society", /חינוך|תלמיד|בית ספר|בתי ספר|רווחה|מורים|זכויות|education|school|welfare|students|civil rights/i],
    ["religion", /יהדות|רבנות|הלכה|ישיבה|בית כנסת|religion|faith|synagogue|rabbi/i]
  ];
  return {publisherCategories:[...publisherCategories], primaryCategory,
    primaryCategoryMethod:primaryCategory ? publisherSection ? "publisher-feed-section" : "single-publisher-category" : "not-supplied-or-ambiguous",
    relatedTopics:rules.filter(([id,rule]) => id !== primaryCategory && rule.test(text)).map(([id])=>id),
    analysisMethod:"transparent-keyword-multitag-v1"};
}

export function parseFeed(xml: string, source: FeedDefinition): NewsItem[] {
  const root = xmlTree(xml.replace(/^\uFEFF/, "").trim());
  const atom = localName(root) === "feed";
  if (!atom && !["rss", "rdf"].includes(localName(root))) throw new Error("Source did not return an RSS or Atom feed");
  const container = atom ? root : child(root, "channel") ?? root;
  const entries = (localName(root) === "rdf" ? root : container).children.filter(n => localName(n) === (atom ? "entry" : "item")).slice(0, 100);
  const unique = new Map<string, NewsItem>();
  for (const item of entries) {
    let title = plainText(content(child(item, "title")));
    if(source.format==='indexed-rss'){
      const publisher=child(item,'source');let domain='';try{domain=new URL(publisher?.attrs.url||'').hostname.replace(/^www\./,'');}catch{}
      if(!source.publisherDomain||domain!==source.publisherDomain)continue;
      const suffix=' - '+plainText(content(publisher));if(title.endsWith(suffix))title=title.slice(0,-suffix.length);
    }
    const body = plainText(content(child(item, "description", "summary", "encoded", "content")));
    if (!title && !body) continue;
    const linkNode = atom ? item.children.find(n => localName(n) === "link" && (!n.attrs.rel || n.attrs.rel === "alternate")) : child(item, "link");
    const url = safeUrl(atom ? linkNode?.attrs.href ?? "" : content(linkNode), source.url);
    const publishedAt = dateString(content(child(item, "pubdate", "published", "updated", "date")));
    const sourceId = decodeEntities(content(child(item, "guid", "id")).trim()) || url || `${publishedAt ?? "undated"}:${title || body}`;
    const id = `${source.id}:${hash(sourceId)}`;
    const publisherCategories = item.children.filter(n => localName(n) === "category").map(n => n.attrs.term || plainText(content(n)));
    const classification = classifyCategory(`${title} ${body}`, publisherCategories, source.defaultCategory);
    unique.set(id, { id, source: source.id, sourceName: source.name, sourceId, title, body, text: title || body, url, publishedAt, ...classification, ...analyzeTopics(`${title} ${body}`, publisherCategories, source.defaultCategory), inputKind:source.format==='indexed-rss'?"indexed-rss":"rss" });
  }
  return [...unique.values()];
}

/** Read only public headline listings. No article bodies, paywalls or blocked-page workarounds. */
export function parsePublisherPage(html: string, source: FeedDefinition): NewsItem[] {
  if(html.length>MAX_FEED_BYTES)throw new Error("Publisher page exceeds size limit");
  const records = new Map<string, NewsItem>();
  const accepted: Record<string, RegExp> = {
    n12: /^\/news[-/].*(?:article|liveblog)-/i,
    channel13: /^\/item\/news\//i,
    hamal: /^\/main\/[^/]+-\d+$/,
    v1: /\/shorts-[\w-]+\.htm$/i,
    calcalist: /\/article\/[\w-]+$/i,
    bizportal: /\/news\/article\/\d+$/i,
    ice: /\/news\/article\/\d+$/i,
    '0404': /^\/article\/\d+$/,
    hidabroot: /^\/article\/\d+$/,
    sport5: /^\/articles\.aspx$/i,
  };
  const domains: Record<string, string[]> = {n12:['n12.co.il','mako.co.il']};
  const baseHost = new URL(source.url).hostname.replace(/^www\./,'');
  function add(titleValue: unknown, linkValue: unknown, dateValue?: unknown) {
    if(typeof titleValue!=='string'||typeof linkValue!=='string')return;
    const title=plainText(titleValue);if(title.length<8||title.length>400||/^(?:מדיניות פרטיות|תנאי שימוש|תקנון|אודות|הצהרת נגישות|צור קשר)$/.test(title))return;
    let url: URL;try{url=new URL(decodeEntities(linkValue),source.url);}catch{return;}
    const host=url.hostname.replace(/^www\./,'');
    if(url.protocol!=='https:'||!(domains[source.id]||[baseHost]).includes(host)||!accepted[source.id]?.test(url.pathname))return;
    if(source.id==='sport5'&&![...url.searchParams.keys()].some(k=>k.toLowerCase()==='docid'))return;
    url.hash='';for(const key of [...url.searchParams.keys()])if(/^utm_|^ref$|^partner$|^main_article$/i.test(key))url.searchParams.delete(key);
    url.searchParams.sort();const canonical=url.href;
    let publishedAt: string|null=null;
    if(typeof dateValue==='number'&&dateValue>1000000000000&&Number.isFinite(dateValue))publishedAt=new Date(dateValue).toISOString();
    else if(typeof dateValue==='string'&&/T.*(?:Z|[+-]\d\d:\d\d)$/.test(dateValue)&&Number.isFinite(Date.parse(dateValue)))publishedAt=new Date(dateValue).toISOString();
    const prior=records.get(canonical);if(prior){if(!prior.publishedAt&&publishedAt)prior.publishedAt=publishedAt;return;}
    const publisherCategories: string[]=[];
    // These path segments are explicit publisher sections, not text-derived topic guesses.
    const section=source.id==='channel13'?(/^\/item\/news\/politics\/politics\//.test(url.pathname)?'politics':/^\/item\/news\/world\//.test(url.pathname)?'world':undefined):undefined;
    const analysis=analyzeTopics(title,publisherCategories,section);
    records.set(canonical,{id:`${source.id}:${hash(canonical)}`,source:source.id,sourceName:source.name,sourceId:canonical,title,body:'',text:title,url:canonical,publishedAt,category:analysis.primaryCategory||'unclassified',categoryMethod:analysis.primaryCategory?'publisher':'unclassified',...analysis,inputKind:'publisher-page'});
  }
  const next=/<script\b[^>]*\bid\s*=\s*["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script\s*>/i.exec(html);
  if(next){
    try{
      const data=JSON.parse(next[1]);let visited=0;
      function walk(value: any,depth=0){
        if(!value||typeof value!=='object'||depth>30||++visited>40000)return;
        if(Array.isArray(value)){for(const item of value)walk(item,depth+1);return;}
        if(source.id==='hamal'&&Array.isArray(value.body)&&value.metaData?.slug&&!value.hideFromMain&&value.active!==false){
          const heading=value.body.find((x:any)=>x.type==='title'&&typeof x.value==='string');
          if(heading)add(heading.value,`/main/${encodeURIComponent(value.metaData.slug)}`,value.publishedAt);
        }else{
          const title=typeof value.title==='string'?value.title:typeof value.title?.text==='string'?value.title.text:typeof value.headline==='string'?value.headline:null;
          add(title,value.itemUrl?.url||value.shareUrl||value.link||value.url,value.publishDate||value.publishedAt||value.date?.datetime);
        }
        for(const child of Object.values(value))walk(child,depth+1);
      }
      walk(data.props?.pageProps||data);
    }catch{/* A malformed hydration script may still have usable public headline anchors. */}
  }
  const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,'');
  for(const anchor of markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)){
    const attrs: Record<string,string>={};for(const a of anchor[1].matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g))attrs[a[1].toLowerCase()]=a[3];
    const heading=/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]\s*>/i.exec(anchor[2]);
    add(attrs['aria-label']||attrs.title||heading?.[1]||anchor[2],attrs.href);
  }
  return [...records.values()].slice(0,60);
}

async function readBounded(response: Response, signal: AbortSignal): Promise<string> {
  if (Number(response.headers.get("content-length")) > MAX_FEED_BYTES) throw new Error("Feed exceeds size limit");
  if (!response.body) throw new Error("Empty feed response");
  const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      if (signal.aborted) throw new Error("Feed request timed out");
      const {done, value} = await reader.read(); if (done) break;
      size += value.length; if (size > MAX_FEED_BYTES) throw new Error("Feed exceeds size limit"); chunks.push(value);
    }
  } catch (e) { await reader.cancel().catch(() => {}); throw e; }
  const result = new Uint8Array(size); let offset = 0; for (const chunk of chunks) {result.set(chunk, offset); offset += chunk.length;}
  return new TextDecoder("utf-8", {fatal: false}).decode(result);
}
export async function fetchFeed(source: FeedDefinition): Promise<NewsItem[]> {
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(source.url, { signal: controller.signal, redirect: "error", headers: { "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml", "User-Agent": "DataRobotsSwitchboard/1.0 (educational prototype)" } });
    if (!response.ok) throw new Error(`Publisher returned HTTP ${response.status}`);
    const document=await readBounded(response, controller.signal);
    const items=source.format==="publisher-page"?parsePublisherPage(document,source):parseFeed(document,source);
    if(source.format==="publisher-page"&&!items.length)throw new Error("Publisher page contains no supported headlines");
    return items;
  } finally {clearTimeout(timeout);}
}

export type FeedSourceStatus = {id: string; name: string; ok: boolean; count: number; rssAvailable: boolean; rssStatus: OutletDefinition["rssStatus"]; error?: string};
export type FeedResult = { checkedAt: string; items: NewsItem[]; sources: FeedSourceStatus[]; classification: string; inputKind: "rss" };
const cached = new Map<string, {until: number; result: Promise<FeedResult>}>();
export async function getFeeds(ids: string[] = FEEDS.map(s => s.id)): Promise<FeedResult> {
  if (!ids.length || ids.some(id => !OUTLETS.some(s => s.id === id))) throw new Error("Unknown feed source");
  const sources = OUTLETS.filter(s => ids.includes(s.id));
  const key = sources.map(s => s.id).join(","); const existing = cached.get(key);
  if (existing && existing.until > Date.now()) return existing.result;
  const result = Promise.all(sources.map(async source => {
    const status = {id: source.id, name: source.name, rssAvailable: source.rssAvailable, rssStatus: source.rssStatus, transport:source.rssAvailable?"rss":source.headlinesAvailable?"publisher-page":"indexed-rss"};
    const definition = FEEDS.find(feed => feed.id === source.id);
    if (!definition) return {items: [] as NewsItem[], status: {...status, ok: false, count: 0, error: `${source.rssLabel}. ${source.evidenceNote}`}};
    try { const items = await fetchFeed(definition); return {items, status: {...status, ok: true, count: items.length}}; }
    catch (error) { return {items: [] as NewsItem[], status: {...status, ok: false, count: 0, error: error instanceof Error && error.message.startsWith("Publisher returned") ? error.message : "Feed unavailable, blocked, invalid, or timed out"}}; }
  })).then(results => ({ checkedAt: new Date().toISOString(), items: results.flatMap(r => r.items).sort((a,b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")), sources: results.map(r => r.status), classification: "publisher categories or transparent keyword baseline; not a factual assessment", inputKind: "rss" as const }));
  cached.set(key, {until: Date.now() + 20_000, result});
  return result;
}

export const loadFeeds = getFeeds;
