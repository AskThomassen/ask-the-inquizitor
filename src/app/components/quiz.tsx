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
  reverse?: {
    label: string;
    description: string;
    promptLabel: string;
    placeholder: string;
    /** Accept part of a clue, e.g. "Skywalker" for "Luke Skywalker". */
    partial?: boolean;
  };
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
      items: data.map((d) => {
        const clues = d.question.map((q) => q.replace(/\s*\([^)]*\)/g, ""));
        return {
          prompt: [d.answer],
          answers: clues,
          display: clues.join(", "),
          // A single clue is an ordinary question; several must all be named.
          multi: clues.length > 1,
          partial: reverse.partial,
        };
      }),
    });
  }

  return <QuizEngine title={quizTitle} intro={intro} modes={modes} backHref={backHref} />;
}
