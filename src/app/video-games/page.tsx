import Quiz from "../components/quiz";
import data from "./game.json";

export const metadata = { title: "Video games" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="Video games"
      intro="Name the game from its hero."
      questionTitle="Hero"
      inputPlaceholder="Name the game"
      reverse={{
        label: "Name the hero",
        description: "We name the game, you name its hero.",
        promptLabel: "Game",
        placeholder: "The hero",
        partial: true,
      }}
      backHref="/"
    />
  );
}
