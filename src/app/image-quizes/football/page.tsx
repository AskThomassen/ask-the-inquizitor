import PictureQuiz from "../../components/image_quiz";
import data from "./stadiums.json";

export const metadata = { title: "Football grounds: picture round" };

export default function Page() {
  return (
    <PictureQuiz
      data={data}
      imageFolder="/images/football_stadiums"
      quizTitle="Football grounds: picture round"
      intro="Name the stadium or the club that plays there."
      promptLabel="Which ground is this?"
      inputPlaceholder="Stadium or club"
    />
  );
}
