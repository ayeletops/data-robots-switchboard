/** RSS headlines are publisher feed items, not a record of phone push delivery. */
                                                                                                 
                                
                                                                                     
                                                                                                 
                                                                                                   
  
/** Exact user-selected outlets. Availability records a dated direct check, not a delivery guarantee. */
export const OUTLETS                              = [
  { id: "ynet", name: "ynet", displayName: "ynet", hebrewName: "ynet", website: "https://www.ynet.co.il/", rssAvailable: true, rssUrl: "https://www.ynet.co.il/Integration/StoryRss2.xml", rssStatus: "verified", rssLabel: "News headlines", evidenceNote: "Publisher XML returned HTTP 200 with 30 dated RSS items. RSS headlines are not captured app pushes.", checkedAt: "2026-12-04T14:50:19Z", pushStatus: "collector-test-required" },
  { id: "n12", name: "N12", displayName: "N12", hebrewName: "חדשות 12", website: "https://www.n12.co.il/", rssAvailable: true, rssUrl: "https://rcs.mako.co.il/rss/31750a2610f26110VgnVCM1000005201000aRCRD.xml", rssStatus: "verified", rssLabel: "N12 / mako news headlines", evidenceNote: "Publisher-hosted mako general-news RSS returned HTTP 200 with 20 dated items. It is not an archive of N12 app pushes.", checkedAt: "2026-12-04T14:51:25Z", pushStatus: "collector-test-required" },
  { id: "haaretz", name: "Haaretz", displayName: "Haaretz", hebrewName: "הארץ", website: "https://www.haaretz.co.il/", rssAvailable: false, rssUrl: null, rssStatus: "blocked", rssLabel: "RSS not connected", evidenceNote: "The Hebrew /srv/htz---all-articles and /srv/rss---feedly endpoints returned HTTP 403 in this environment. No substitute, bypass, or simulated Haaretz feed is used.", checkedAt: "2026-12-04T14:50:19Z", pushStatus: "collector-test-required" },
  { id: "walla", name: "Walla", displayName: "Walla", hebrewName: "וואלה", website: "https://www.walla.co.il/", rssAvailable: true, rssUrl: "https://www.walla.co.il/rss/homepagetaste", rssStatus: "verified", rssLabel: "Homepage headlines", evidenceNote: "Publisher XML returned HTTP 200 with 13 dated items. The old rss.walla.co.il URL redirects to this canonical endpoint; headlines include multiple sections.", checkedAt: "2026-12-04T14:50:19Z", pushStatus: "collector-test-required" },
  { id: "maariv", name: "Maariv", displayName: "Maariv", hebrewName: "מעריב", website: "https://www.maariv.co.il/", rssAvailable: true, rssUrl: "https://www.maariv.co.il/rss/rssfeedsmivzakichadashot", rssStatus: "verified", rssLabel: "Breaking-news headlines", evidenceNote: "The lowercase publisher endpoint returned HTTP 200 with 20 dated RSS items. The old mixed-case endpoint redirects; RSS is distinct from app push capture.", checkedAt: "2026-12-04T14:50:20Z", pushStatus: "collector-test-required" },
  { id: "channel14", name: "Channel 14", displayName: "Channel 14", hebrewName: "עכשיו 14", website: "https://www.c14.co.il/", rssAvailable: true, rssUrl: "https://www.c14.co.il/feed/", rssStatus: "verified", rssLabel: "Publisher headlines", evidenceNote: "Publisher RSS returned HTTP 200 with 10 dated items. now14.co.il/feed redirects to the canonical c14.co.il endpoint; this is not an app-push archive.", checkedAt: "2026-12-04T14:50:20Z", pushStatus: "collector-test-required" },
  { id: "channel13", name: "Channel 13", displayName: "Channel 13", hebrewName: "חדשות 13", website: "https://13tv.co.il/news/", rssAvailable: false, rssUrl: null, rssStatus: "unverified", rssLabel: "RSS not connected", evidenceNote: "No usable official RSS endpoint was verified. Tested feed paths returned 404 or HTML, and the news page advertised no RSS/Atom link. This does not establish that no feed exists.", checkedAt: "2026-12-04T14:51:25Z", pushStatus: "collector-test-required" },
];
export const FEEDS                            = OUTLETS.filter(outlet => outlet.rssAvailable && outlet.rssUrl).map(outlet => ({id: outlet.id, name: outlet.name, url: outlet.rssUrl }));
                        
                                                                   
                                                                
                                                                                                                  
                   
  
export const MAX_FEED_BYTES = 1_500_000;

const ENTITIES                         = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function decodeEntities(value        )         {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, entity        ) => {
    if (!entity.startsWith("#")) return ENTITIES[entity.toLowerCase()] ?? whole;
    const n = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
    return Number.isFinite(n) && n >= 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "�";
  });
}

/** Decode XML text, strip publisher HTML, and normalize layout whitespace only. */
export function plainText(value        )         {
  return decodeEntities(decodeEntities(value).replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ").replace(/<[^>]*>/g, " ")).replace(/[\s\u00a0]+/g, " ").trim();
}

                                                                                                                 
function xmlTree(xml        )          {
  if (xml.length > MAX_FEED_BYTES || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("Unsupported or oversized XML feed");
  const root          = { name: "#document", attrs: {}, children: [], parts: [] };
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
      if (stack.length === 1 || stack.pop() .name !== s.slice(2, -1).trim().toLowerCase()) throw new Error("Malformed XML feed");
      continue;
    }
    if (!s.startsWith("<")) { parent.parts.push(s); continue; }
    if (++nodes > 35_000 || stack.length > 60) throw new Error("XML feed is too complex");
    const name = /^<([\w:.-]+)/.exec(s) [1].toLowerCase();
    const attrs                         = {};
    for (const a of s.matchAll(/([\w:.-]+)\s*=\s*(["'])([\s\S]*?)\2/g)) attrs[a[1].toLowerCase()] = decodeEntities(a[3]);
    const child          = { name, attrs, children: [], parts: [] };
    parent.children.push(child);
    parent.parts.push(child);
    if (!s.endsWith("/>")) stack.push(child);
  }
  if (position !== xml.length || stack.length !== 1 || root.children.length !== 1) throw new Error("Malformed XML feed");
  return root.children[0];
}
function localName(n         )         { return n.name.split(":").pop() ; }
function child(n         , ...names          )                      { return n.children.find(c => names.includes(localName(c))); }
function content(n                     )         { return n ? n.parts.map(p => typeof p === "string" ? p : content(p)).join("") : ""; }
function safeUrl(value        , base        )                {
  if (!value.trim()) return null;
  try { const u = new URL(decodeEntities(value.trim()), base); return ["http:", "https:"].includes(u.protocol) ? u.href : null; } catch { return null; }
}
function dateString(value        )                { const t = Date.parse(value.trim()); return Number.isFinite(t) ? new Date(t).toISOString() : null; }
function hash(value        )         { let h = 2166136261, j = 0x9e3779b9; for (const c of value) { h ^= c.codePointAt(0) ; h = Math.imul(h, 16777619); j = Math.imul(j ^ c.codePointAt(0) , 2246822519); } return (h >>> 0).toString(36) + (j >>> 0).toString(36); }

const CATEGORY_RULES                     = [
  ["sport", /כדורגל|כדורסל|ליגת|אליפות|אולימפי|ספורט|גביע|נבחרת|טניס|הפועל|מכבי|football|basketball|sports/i],
  ["finance", /כלכל|בורסה|מניות|ריבית|אינפלציה|שקל|תקציב|בנק ישראל|מס הכנסה|finance|economy|stocks/i],
  ["environment", /מזג[ -]האוויר|גשם|שרב|טמפרטור|אקלים|זיהום|סביבה|התחממות|שיטפו|weather|climate|environment/i],
  ["science-tech", /טכנולוג|מדע|מחקר|בינה מלאכותית|חלל|נאס["״]?א|רובוט|סייבר|science|technology|artificial intelligence/i],
  ["politics", /ממשלה|כנסת|בחירות|קואליציה|אופוזיציה|מפלג|נתניהו|ליברמן|בנט|שר החוץ|שר הביטחון|politic|election/i],
  ["foreign-affairs", /ארה["״]?ב|ארצות הברית|אירופ|אוקראינ|רוסיה|בריטניה|צרפת|סין|האו["״]?ם|נאט["״]?ו|טראמפ|world|international/i],
  ["current-affairs", /צבא|צה["״]?ל|ביטחו|פיגוע|משטרה|תאונה|פצוע|הרוג|אזעקה|טיל|רקטה|ירי|חקירה|חטופ|עזה|לבנון|איראן|חדשות|breaking/i],
];
export function classifyCategory(text        , publisherCategories           = [], fallback         )                                                                 {
  const supplied = publisherCategories.join(" ");
  const publisher = CATEGORY_RULES.find(([, regex]) => regex.test(supplied));
  if (publisher) return { category: publisher[0], categoryMethod: "publisher" };
  if (fallback) return { category: fallback, categoryMethod: "publisher" };
  const keyword = CATEGORY_RULES.find(([, regex]) => regex.test(text));
  return keyword ? {category: keyword[0], categoryMethod: "keyword-baseline"} : {category: "unclassified", categoryMethod: "unclassified"};
}

export function parseFeed(xml        , source                )             {
  const root = xmlTree(xml.replace(/^\uFEFF/, "").trim());
  const atom = localName(root) === "feed";
  if (!atom && !["rss", "rdf"].includes(localName(root))) throw new Error("Source did not return an RSS or Atom feed");
  const container = atom ? root : child(root, "channel") ?? root;
  const entries = (localName(root) === "rdf" ? root : container).children.filter(n => localName(n) === (atom ? "entry" : "item")).slice(0, 100);
  const unique = new Map                  ();
  for (const item of entries) {
    const title = plainText(content(child(item, "title")));
    const body = plainText(content(child(item, "description", "summary", "encoded", "content")));
    if (!title && !body) continue;
    const linkNode = atom ? item.children.find(n => localName(n) === "link" && (!n.attrs.rel || n.attrs.rel === "alternate")) : child(item, "link");
    const url = safeUrl(atom ? linkNode?.attrs.href ?? "" : content(linkNode), source.url);
    const publishedAt = dateString(content(child(item, "pubdate", "published", "updated", "date")));
    const sourceId = decodeEntities(content(child(item, "guid", "id")).trim()) || url || `${publishedAt ?? "undated"}:${title || body}`;
    const id = `${source.id}:${hash(sourceId)}`;
    const publisherCategories = item.children.filter(n => localName(n) === "category").map(n => n.attrs.term || plainText(content(n)));
    const classification = classifyCategory(`${title} ${body}`, publisherCategories, source.defaultCategory);
    unique.set(id, { id, source: source.id, sourceName: source.name, sourceId, title, body, text: title || body, url, publishedAt, ...classification, inputKind: "rss" });
  }
  return [...unique.values()];
}

async function readBounded(response          , signal             )                  {
  if (Number(response.headers.get("content-length")) > MAX_FEED_BYTES) throw new Error("Feed exceeds size limit");
  if (!response.body) throw new Error("Empty feed response");
  const reader = response.body.getReader(); const chunks               = []; let size = 0;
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
export async function fetchFeed(source                )                      {
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(source.url, { signal: controller.signal, redirect: "error", headers: { "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml", "User-Agent": "DataRobotsSwitchboard/1.0 (educational prototype)" } });
    if (!response.ok) throw new Error(`Publisher returned HTTP ${response.status}`);
    return parseFeed(await readBounded(response, controller.signal), source);
  } finally {clearTimeout(timeout);}
}

                                                                                                                                                                       
                                                                                                                                         
const cached = new Map                                                      ();
export async function getFeeds(ids           = FEEDS.map(s => s.id))                      {
  if (!ids.length || ids.some(id => !OUTLETS.some(s => s.id === id))) throw new Error("Unknown feed source");
  const sources = OUTLETS.filter(s => ids.includes(s.id));
  const key = sources.map(s => s.id).join(","); const existing = cached.get(key);
  if (existing && existing.until > Date.now()) return existing.result;
  const result = Promise.all(sources.map(async source => {
    const status = {id: source.id, name: source.name, rssAvailable: source.rssAvailable, rssStatus: source.rssStatus};
    const definition = FEEDS.find(feed => feed.id === source.id);
    if (!definition) return {items: []              , status: {...status, ok: false, count: 0, error: `${source.rssLabel}. ${source.evidenceNote}`}};
    try { const items = await fetchFeed(definition); return {items, status: {...status, ok: true, count: items.length}}; }
    catch (error) { return {items: []              , status: {...status, ok: false, count: 0, error: error instanceof Error && error.message.startsWith("Publisher returned") ? error.message : "Feed unavailable, blocked, invalid, or timed out"}}; }
  })).then(results => ({ checkedAt: new Date().toISOString(), items: results.flatMap(r => r.items).sort((a,b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")), sources: results.map(r => r.status), classification: "publisher categories or transparent keyword baseline; not a factual assessment", inputKind: "rss"          }));
  cached.set(key, {until: Date.now() + 20_000, result});
  return result;
}

export const loadFeeds = getFeeds;
