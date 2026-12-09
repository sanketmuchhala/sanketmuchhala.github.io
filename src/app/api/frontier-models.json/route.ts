import { getFrontierData } from "@/lib/frontier";

/*
 * /api/frontier-models.json: frontier training runs (Epoch AI) plus recent
 * launches (OpenRouter), with summary metrics.
 *
 * The site is a static export, so this is generated at build time and the
 * scheduled deploy refreshes it. On a host with a server, the header lets a
 * CDN hold it for 15 minutes.
 */
export const dynamic = "force-static";

export async function GET() {
  return Response.json(await getFrontierData(), {
    headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
  });
}
