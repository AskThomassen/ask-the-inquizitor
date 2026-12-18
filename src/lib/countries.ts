import flags from "@/app/image-quizes/flags/flags_quiz.json";
import { normalize } from "./answers";
import type { QuizData } from "@/app/components/quiz";

// The flags data pairs English and Norwegian country names. Use it so a
// country is accepted under either name in the capitals quizzes.
const namesByCountry = new Map<string, string[]>();
for (const { answers } of flags) {
  for (const name of answers) namesByCountry.set(normalize(name), answers);
}

export function acceptCountryNames(data: QuizData[]): QuizData[] {
  return data.map((d) => {
    const names = namesByCountry.get(normalize(d.answer)) ?? [];
    const accept = Array.from(new Set(names.filter((n) => n !== d.answer)));
    return accept.length ? { ...d, accept } : d;
  });
}
