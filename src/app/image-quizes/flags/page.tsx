import PictureQuiz from "../../components/image_quiz";
import data from "./flags_quiz.json";

export const metadata = { title: "Flags of the world" };

export default function Page() {
  return (
    <PictureQuiz
      data={data}
      imageFolder="/images/country-flags"
      quizTitle="Flags of the world"
      intro="Whose flag is this? English or Norwegian names both count."
      promptLabel="Whose flag is this?"
      inputPlaceholder="Country"
    />
  );
}
