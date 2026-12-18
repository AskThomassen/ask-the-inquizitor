import Quiz from "../../components/quiz";
import data from "./location.json";

export const metadata = { title: "NFL" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="NFL"
      intro="We name the city, you name the team. Nickname only is fine."
      questionTitle="City"
      inputPlaceholder="Team name"
      reverse={{
        label: "Team → city",
        description: "We name the team, you name its city.",
        promptLabel: "Team",
        placeholder: "City",
      }}
      backHref="/american-sports"
    />
  );
}
