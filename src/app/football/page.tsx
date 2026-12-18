import Quiz from "../components/quiz";
import data from "./stadiums.json";

export const metadata = { title: "Football grounds" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="Football grounds"
      intro="We name the stadium, you name the club that plays there."
      questionTitle="Stadium"
      inputPlaceholder="Club"
      reverse={{
        label: "Club → stadium",
        description: "We name the club, you name its ground.",
        promptLabel: "Club",
        placeholder: "Stadium",
      }}
      backHref="/"
    />
  );
}
