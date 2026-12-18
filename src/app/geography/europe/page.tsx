import Quiz from "../../components/quiz";
import data from "./country_capitols.json";
import { acceptCountryNames } from "@/lib/countries";

export const metadata = { title: "Capitals of Europe" };

export default function Page() {
  return (
    <Quiz
      data={acceptCountryNames(data)}
      quizTitle="Capitals of Europe"
      intro="We give you the capital, you name the country. Norwegian or English names both count."
      questionTitle="Capital"
      inputPlaceholder="Country"
      reverse={{
        label: "Country → capital",
        description: "We name the country, you name its capital.",
        promptLabel: "Country",
        placeholder: "Capital city",
      }}
      backHref="/geography"
    />
  );
}
