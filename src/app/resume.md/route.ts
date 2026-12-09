import { buildResumeMd } from "@/lib/agent-exports";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildResumeMd(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
