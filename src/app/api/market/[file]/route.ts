import { MARKET_SYMBOLS } from "@/data/market-symbols";
import { getMarketData } from "@/lib/market";

/*
 * /api/market/<SYMBOL>.json, one file per prebuilt symbol.
 *
 * The site is a static export, so these responses are generated at build
 * time; the scheduled deploy rebuilds them during market hours. On a host
 * with a server, the Cache-Control header lets a CDN hold each for 60s.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return MARKET_SYMBOLS.map((symbol) => ({ file: `${symbol}.json` }));
}

export async function GET(_request: Request, ctx: RouteContext<"/api/market/[file]">) {
  const { file } = await ctx.params;
  const data = await getMarketData(file.replace(/\.json$/, "").toUpperCase());
  return Response.json(data, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
