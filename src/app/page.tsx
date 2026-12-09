import { CenteredPage } from "@/components/centered-page";
import { Intro } from "@/components/intro";
import { getMarketData } from "@/lib/market";

export default async function Home() {
  // Fetched at build time; the scheduled deploy keeps it fresh.
  const market = await getMarketData();
  return (
    <CenteredPage center>
      <Intro market={market} />
    </CenteredPage>
  );
}
