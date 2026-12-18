import Quiz from "../components/quiz";
import data from "./general.json";

export const metadata = { title: "Sports general knowledge" };

export default function Page() {
  return (
    <Quiz
      data={data}
      quizTitle="Sports general knowledge"
      intro="Records, firsts and famous moments from across the sporting world."
      questionTitle="Question"
      inputPlaceholder="Your answer"
      backHref="/"
    />
  );
}
