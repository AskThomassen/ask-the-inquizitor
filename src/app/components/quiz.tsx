"use client";

import QuizEngine, { type QuizItem, type QuizMode } from "./QuizEngine";

export interface QuizData {
  question: string[];
  answer: string;
  /** Other answers that also count, e.g. the English name of a country. */
  accept?: string[];
}

interface QuizProps {
  data: QuizData[];
  quizTitle: string;
  intro?: string;
  /** What the clues are, e.g. "Ingredients". */
  questionTitle: string;
  inputPlaceholder: string;
  /** Offer the reverse format: show the answer, name the clues. */
  reverse?: { label: string; description: string; promptLabel: string; placeholder: string };
  backHref?: string;
}

export default function Quiz({
  data,
  quizTitle,
  intro,
  questionTitle,
  inputPlaceholder,
  reverse,
  backHref,
}: QuizProps) {
  const standard: QuizItem[] = data.map((d) => ({
    prompt: d.question,
    answers: [d.answer, ...(d.accept ?? [])],
    display: d.answer,
  }));

  const modes: QuizMode[] = [
    {
      key: "standard",
      label: "Standard",
      description: "The usual way round.",
      promptLabel: questionTitle,
      placeholder: inputPlaceholder,
      items: standard,
    },
  ];

  if (reverse) {
    modes.push({
      key: "reverse",
      label: reverse.label,
      description: reverse.description,
      promptLabel: reverse.promptLabel,
      placeholder: reverse.placeholder,
      items: data.map((d) => ({
        prompt: [d.answer],
        answers: d.question,
        display: d.question.join(", "),
        multi: true,
      })),
    });
  }

  return <QuizEngine title={quizTitle} intro={intro} modes={modes} backHref={backHref} />;
}
