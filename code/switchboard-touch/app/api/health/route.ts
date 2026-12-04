import { FEEDS, OUTLETS } from "../../../lib/news-feeds";
import {voiceHealth, type VoiceEnvironment} from "../voice/route";

export const dynamic = "force-dynamic";
export function health(env: VoiceEnvironment) {
  return { voice: voiceHealth(env), feeds: FEEDS.map(({id, name}) => ({id, name})), outlets: OUTLETS, inputKind: "rss", notificationCapture: "App notification delivery must be tested separately with the Android collector for each outlet." };
}
export async function GET() {
  return Response.json({
    ...health(process.env),
  }, {headers: {"Cache-Control": "no-store"}});
}
