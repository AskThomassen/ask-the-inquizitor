"use client";

import QuizEngine from "./QuizEngine";

export interface PictureData {
  image: string;
  answers: string[];
  /** Other answers that also count, e.g. "Spurs". */
  accept?: string[];
}

interface PictureQuizProps {
  data: PictureData[];
  imageFolder: string;
  quizTitle: string;
  intro?: string;
  promptLabel: string;
  inputPlaceholder: string;
  /** `answers` are the parts of one name; any of them counts. */
  nameParts?: boolean;
  backHref?: string;
}

export default function PictureQuiz({
  data,
  imageFolder,
  quizTitle,
  intro,
  promptLabel,
  inputPlaceholder,
  nameParts = false,
  backHref = "/image-quizes",
}: PictureQuizProps) {
  const items = data.map((d) => {
    const unique = Array.from(new Set(d.answers));
    return {
      prompt: [],
      image: `${imageFolder}/${encodeURIComponent(d.image)}`,
      answers: [...unique, ...(d.accept ?? [])],
      display: unique.join(nameParts ? " " : " / "),
    };
  });

  return (
    <QuizEngine
      title={quizTitle}
      intro={intro}
      nameParts={nameParts}
      backHref={backHref}
      modes={[
        {
          key: "picture",
          label: "Picture round",
          description: "Look at the picture, name it.",
          promptLabel,
          placeholder: inputPlaceholder,
          items,
        },
      ]}
    />
  );
}
