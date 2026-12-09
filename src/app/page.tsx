import { CenteredPage } from "@/components/centered-page";
import { Intro } from "@/components/intro";
import { getFrontierData } from "@/lib/frontier";

export default async function Home() {
  // Fetched at build time; the scheduled deploy keeps it fresh.
  const frontier = await getFrontierData();
  return (
    <CenteredPage center>
      <Intro frontier={frontier} />
    </CenteredPage>
  );
}
