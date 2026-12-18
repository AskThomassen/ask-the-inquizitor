import Quiz from "../components/quiz";
import data from "./series.json";

export const metadata = { title: "TV shows" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="TV shows"
      intro="Name the show from its main characters."
      questionTitle="Main characters"
      inputPlaceholder="Name the show"
      reverse={{
        label: "Name the characters",
        description: "We name the show, you name its main characters.",
        promptLabel: "Show",
        placeholder: "A main character",
        partial: true,
      }}
      backHref="/"
    />
  );
}
