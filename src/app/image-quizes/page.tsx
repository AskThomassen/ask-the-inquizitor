import { section } from "../rounds";
import { SectionPage } from "../components/RoundMenu";

export const metadata = { title: "Picture round" };

export default function Page() {
  return <SectionPage section={section("pictures")} />;
}
