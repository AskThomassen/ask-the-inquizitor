import Quiz from "../components/quiz";
import data from "./cocktails.json";

export const metadata = { title: "Cocktails" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="Cocktails"
      intro="Name the cocktail from what goes in it."
      questionTitle="Ingredients"
      inputPlaceholder="Name the cocktail"
      reverse={{
        label: "Name the ingredients",
        description: "We name the cocktail, you list what goes in it.",
        promptLabel: "Cocktail",
        placeholder: "An ingredient",
        partial: true,
      }}
      backHref="/"
    />
  );
}
