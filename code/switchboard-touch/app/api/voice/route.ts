export const dynamic = "force-dynamic";

const MAX_TEXT = 1600;
const MAX_BODY = 12_000;
const MAX_AUDIO = 3_000_000;
const voiceCache = new Map<string, Uint8Array>();
const pending = new Map<string, Promise<Uint8Array>>();

async function boundedBody(request: Request): Promise<string> {
  if (Number(request.headers.get("content-length")) > MAX_BODY) throw new Error("too-large");
  if (!request.body) throw new Error("empty");
  const reader = request.body.getReader(); const decoder = new TextDecoder(); let result = ""; let size = 0;
  try {
    while (true) { const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > MAX_BODY) throw new Error("too-large"); result += decoder.decode(value, {stream: true}); }
  } catch (error) {await reader.cancel().catch(() => {}); throw error;}
  return result + decoder.decode();
}
async function speech(text: string, key: string, voice: string, model: string): Promise<Uint8Array> {
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 35_000);
  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
      method: "POST", signal: controller.signal,
      headers: {"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
      body: JSON.stringify({text, model_id: model, language_code: "he"}),
    });
    if (!response.ok) {await response.body?.cancel(); throw new Error(`provider-${response.status}`);}
    if (!response.headers.get("content-type")?.startsWith("audio/")) throw new Error("invalid-audio");
    if (!response.body) throw new Error("empty-audio");
    const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
    try {while (true) {const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > MAX_AUDIO) throw new Error("audio-too-large"); chunks.push(value);}}
    catch (error) {await reader.cancel().catch(() => {}); throw error;}
    if (!size) throw new Error("empty-audio");
    const bytes = new Uint8Array(size); let i = 0; for (const chunk of chunks) {bytes.set(chunk, i); i += chunk.length;} return bytes;
  } finally { clearTimeout(timeout); }
}

export type VoiceEnvironment = { ELEVENLABS_API_KEY?: string; ELEVENLABS_VOICE_ID?: string; ELEVENLABS_MODEL_ID?: string };

export type NarratorVoice = {
  id: string; name: string; labels: Record<string, string>; previewUrl: string | null;
  languages: string[]; language: string | null; verifiedLanguages: string[];
  category: string | null; description: string | null;
};
export type NarratorCatalogue = {
  configured: boolean; provider: "elevenlabs"; source: "connected-account";
  model: string; voices: NarratorVoice[]; truncated: boolean; checkedAt: string;
};
let catalogueCache: {fingerprint: string; until: number; result: Promise<NarratorCatalogue>} | null = null;

function catalogueVoice(raw: Record<string, unknown>): NarratorVoice | null {
  if (typeof raw.voice_id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(raw.voice_id) || typeof raw.name !== "string") return null;
  const labels: Record<string, string> = {};
  if (raw.labels && typeof raw.labels === "object" && !Array.isArray(raw.labels)) {
    for (const [key, value] of Object.entries(raw.labels)) if (typeof value === "string" && key.length <= 60) labels[key] = value.slice(0, 180);
  }
  const verifiedLanguages = [...new Set((Array.isArray(raw.verified_languages) ? raw.verified_languages : []).flatMap((value: unknown) => value && typeof value === "object" && typeof (value as {language?: unknown}).language === "string" ? [(value as {language: string}).language.slice(0, 60)] : []))];
  const languages = [...new Set([...verifiedLanguages, ...(labels.language ? [labels.language] : [])])];
  let previewUrl: string | null = null;
  try {if (typeof raw.preview_url === "string" && new URL(raw.preview_url).protocol === "https:") previewUrl = raw.preview_url;} catch {}
  return { id: raw.voice_id, name: raw.name.slice(0, 180), labels, previewUrl, languages, language: labels.language || verifiedLanguages[0] || null, verifiedLanguages, category: typeof raw.category === "string" ? raw.category.slice(0, 80) : null, description: typeof raw.description === "string" ? raw.description.slice(0, 700) : null };
}
async function cataloguePage(response: Response): Promise<{voices: unknown[]; has_more?: boolean; next_page_token?: string}> {
  if (!response.body || Number(response.headers.get("content-length")) > 1_500_000) throw new Error("invalid-catalogue");
  const reader = response.body.getReader(), decoder = new TextDecoder(); let text = "", size = 0;
  try {while (true) {const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > 1_500_000) throw new Error("oversized-catalogue"); text += decoder.decode(value, {stream: true});}}
  catch (error) {await reader.cancel().catch(() => {}); throw error;}
  const page = JSON.parse(text + decoder.decode());
  if (!page || !Array.isArray(page.voices)) throw new Error("invalid-catalogue");
  return page;
}

/** Only names/metadata supplied by the connected account are returned. No demo entries. */
export async function getNarratorVoices(env: VoiceEnvironment): Promise<NarratorCatalogue> {
  const base = { configured: Boolean(env.ELEVENLABS_API_KEY), provider: "elevenlabs" as const, source: "connected-account" as const, model: env.ELEVENLABS_MODEL_ID || "eleven_v3", voices: [] as NarratorVoice[], truncated: false, checkedAt: new Date().toISOString() };
  if (!env.ELEVENLABS_API_KEY) return base;
  const key = env.ELEVENLABS_API_KEY;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  const fingerprint = [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2,"0")).join("");
  if (catalogueCache?.fingerprint === fingerprint && catalogueCache.until > Date.now()) return catalogueCache.result;
  const result = (async () => {
    const voices = new Map<string, NarratorVoice>(); let token: string | undefined, hasMore = false;
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      for (let page = 0; page < 5; page++) {
        const url = new URL("https://api.elevenlabs.io/v2/voices"); url.searchParams.set("page_size", "100"); url.searchParams.set("include_total_count", "false"); if (token) url.searchParams.set("next_page_token", token);
        const response = await fetch(url.href, {signal: controller.signal, headers: {"xi-api-key": key, "Accept": "application/json"}});
        if (!response.ok) {await response.body?.cancel(); throw new Error(`catalogue-provider-${response.status}`);}
        const payload = await cataloguePage(response);
        for (const raw of payload.voices) {const voice = raw && typeof raw === "object" ? catalogueVoice(raw as Record<string, unknown>) : null; if (voice) voices.set(voice.id, voice);}
        hasMore = payload.has_more === true;
        if (!hasMore) break;
        if (typeof payload.next_page_token !== "string" || !payload.next_page_token || payload.next_page_token === token) throw new Error("invalid-catalogue-pagination");
        token = payload.next_page_token;
      }
      return {...base, voices: [...voices.values()].sort((a,b) => a.name.localeCompare(b.name)), truncated: hasMore, checkedAt: new Date().toISOString()};
    } finally {clearTimeout(timeout);}
  })();
  catalogueCache = {fingerprint, until: Date.now() + 180_000, result};
  try {return await result;} catch (error) {if (catalogueCache?.result === result) catalogueCache = null; throw error;}
}

export async function handleVoices(_request: Request, env: VoiceEnvironment) {
  try {return Response.json(await getNarratorVoices(env), {headers: {"Cache-Control": "no-store"}});}
  catch (error) {
    const code = error instanceof Error ? error.message : "";
    return Response.json({configured: Boolean(env.ELEVENLABS_API_KEY), provider: "elevenlabs", voices: [], error: code === "catalogue-provider-401" || code === "catalogue-provider-403" ? "The connected ElevenLabs key cannot list this account's voices. Check its voice-read permission." : code === "catalogue-provider-429" ? "The voice account catalogue is rate limited. Try again shortly." : "The connected account's voice catalogue is temporarily unavailable."}, {status: code === "catalogue-provider-429" ? 429 : 502, headers: {"Cache-Control": "no-store"}});
  }
}

export function voiceHealth(env: VoiceEnvironment) {
  return { configured: Boolean(env.ELEVENLABS_API_KEY && env.ELEVENLABS_VOICE_ID), catalogueConfigured: Boolean(env.ELEVENLABS_API_KEY), provider: "elevenlabs", model: env.ELEVENLABS_MODEL_ID || "eleven_v3", voiceConfigured: Boolean(env.ELEVENLABS_VOICE_ID) };
}

export async function handleVoice(request: Request, env: VoiceEnvironment) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return Response.json({error: "Origin not allowed"}, {status: 403});
  if (!request.headers.get("content-type")?.includes("application/json")) return Response.json({error: "Send JSON with a text field"}, {status: 415});
  let text: string, selectedVoice: string | undefined;
  try {const body = JSON.parse(await boundedBody(request)); if (typeof body.text !== "string" || (body.voiceId !== undefined && (typeof body.voiceId !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(body.voiceId)))) throw new Error("invalid-text"); text = body.text.trim(); selectedVoice = body.voiceId;}
  catch {return Response.json({error: "Invalid or oversized JSON body"}, {status: 400});}
  if (!text || text.length > MAX_TEXT || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) return Response.json({error: `Text must contain 1–${MAX_TEXT} characters`}, {status: 400});
  const key = env.ELEVENLABS_API_KEY; const voice = selectedVoice || env.ELEVENLABS_VOICE_ID; const model = env.ELEVENLABS_MODEL_ID || "eleven_v3";
  if (!key || !voice) return Response.json({configured: false, error: "Hebrew voice service is not connected. Configure ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID on the server, or select an available Hebrew device voice."}, {status: 503, headers: {"Cache-Control": "no-store"}});
  if (selectedVoice) {
    try {const catalogue = await getNarratorVoices(env); if (!catalogue.voices.some(v => v.id === selectedVoice)) return Response.json({configured: true, error: "The selected narrator is not available in the connected account catalogue. Refresh the narrator choices."}, {status: 400, headers: {"Cache-Control": "no-store"}});}
    catch {return Response.json({configured: true, error: "The narrator could not be validated against the connected account. Refresh the catalogue and try again."}, {status: 502, headers: {"Cache-Control": "no-store"}});}
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${voice}\0${model}\0${text}`));
  const cacheKey = Array.from(new Uint8Array(digest)).map(v => v.toString(16).padStart(2, "0")).join("");
  try {
    let audio = voiceCache.get(cacheKey);
    if (!audio) {
      let generation = pending.get(cacheKey);
      if (!generation) {
        if (pending.size >= 2) return Response.json({error: "Voice service is busy; retry shortly"}, {status: 429, headers: {"Retry-After": "3"}});
        generation = speech(text, key, voice, model); pending.set(cacheKey, generation);
      }
      try {audio = await generation;} finally {pending.delete(cacheKey);}
      if (voiceCache.size >= 8) voiceCache.delete(voiceCache.keys().next().value!);
      voiceCache.set(cacheKey, audio);
    }
    return new Response(audio as BodyInit, {headers: {"Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400", "X-Voice-Provider": "elevenlabs"}});
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return Response.json({error: code === "provider-401" || code === "provider-403" ? "Voice provider rejected the configured credentials or voice access" : code === "provider-429" ? "Voice provider quota or rate limit reached" : "Voice generation failed or timed out", configured: true}, {status: code === "provider-429" ? 429 : 502, headers: {"Cache-Control": "no-store"}});
  }
}

export async function POST(request: Request) { return handleVoice(request, process.env); }
