import { FEEDS, OUTLETS, getFeeds } from "../../../lib/news-feeds";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const selected = new URL(request.url).searchParams.get("sources");
  const ids = selected === null ? FEEDS.map(s => s.id) : [...new Set(selected.split(",").map(s => s.trim()).filter(Boolean))];
  if (!ids.length || ids.some(id => !OUTLETS.some(s => s.id === id))) return Response.json({error: "Unknown feed source", allowedSources: OUTLETS.map(s => s.id)}, {status: 400});
  const result = await getFeeds(ids);
  return Response.json(result, {status: result.sources.some(s => s.ok) ? 200 : 502, headers: {"Cache-Control": "no-store"}});
}
