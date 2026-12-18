import Quiz from "../../components/quiz";
import data from "./states.json";

export const metadata = { title: "US state capitals" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="US state capitals"
      intro="Fifty states, fifty capitals. Not always the biggest city."
      questionTitle="State"
      inputPlaceholder="Capital city"
      reverse={{
        label: "Capital → state",
        description: "We name the capital, you name the state.",
        promptLabel: "Capital",
        placeholder: "State",
      }}
      backHref="/geography"
    />
  );
}
