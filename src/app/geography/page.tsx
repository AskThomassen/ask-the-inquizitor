import { section } from "../rounds";
import { SectionPage } from "../components/RoundMenu";

export const metadata = { title: "Geography" };

export default function Page() {
  return <SectionPage section={section("geography")} />;
}
