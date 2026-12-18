import PictureQuiz from "../../components/image_quiz";
import data from "./players.json";

export const metadata = { title: "Who's that player?" };

export default function Page() {
  return (
    <PictureQuiz
      data={data}
      imageFolder="/images/players_til-w"
      quizTitle="Who's that player?"
      intro="First name, surname or both."
      promptLabel="Who is this?"
      inputPlaceholder="Player name"
      nameParts
      backHref="/"
    />
  );
}
