import Quiz from "../components/quiz";
import data from "./movies.json";

export const metadata = { title: "Movies" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="Movies"
      intro="Name the film from its main characters."
      questionTitle="Main characters"
      inputPlaceholder="Name the film"
      reverse={{
        label: "Name the characters",
        description: "We name the film, you name its main characters.",
        promptLabel: "Film",
        placeholder: "A main character",
        partial: true,
      }}
      backHref="/"
    />
  );
}
