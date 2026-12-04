import {handleVoices} from "../voice/route";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {return handleVoices(request, process.env);}
