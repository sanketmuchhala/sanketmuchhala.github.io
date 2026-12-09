import { buildProfileJson } from "@/lib/agent-exports";

export const dynamic = "force-static";

export function GET() {
  return Response.json(buildProfileJson(), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
