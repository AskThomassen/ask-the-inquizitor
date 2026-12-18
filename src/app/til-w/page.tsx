import Quiz from "../components/quiz";
import data from "./players.json";

export const metadata = { title: "Til-W shirt numbers" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="Til-W shirt numbers"
      intro="We name the player, you give her shirt number."
      questionTitle="Player"
      inputPlaceholder="Shirt number"
      backHref="/"
    />
  );
}
