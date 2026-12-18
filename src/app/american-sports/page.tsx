import { section } from "../rounds";
import { SectionPage } from "../components/RoundMenu";

export const metadata = { title: "American sports" };

export default function Page() {
  return <SectionPage section={section("american-sports")} />;
}
