// Answer marking, pub-quiz style: spelling doesn't count, wrong answers do.
//
// A guess is accepted when, after normalising case, accents and punctuation,
// it is within a small edit distance of an accepted answer. The allowance
// grows with the answer's length, numbers must match exactly, and a guess
// that is closer to another answer in the same quiz is never accepted
// (so "Slovenia" won't pass for "Slovakia", nor "Niger" for "Nigeria").

export type Verdict = "correct" | "close" | "wrong";

export interface MarkResult {
  verdict: Verdict;
  /** The accepted answer the guess was matched against, when not wrong. */
  matched: string | null;
}

const CHAR_MAP: Record<string, string> = {
  ø: "o",
  æ: "ae",
  œ: "oe",
  ß: "ss",
  đ: "d",
  ł: "l",
  þ: "th",
  ð: "d",
};

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[øæœßđłþð]/g, (c) => CHAR_MAP[c] ?? c)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’‘`´]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bog\b/g, "and") // Norwegian "og" == "and"
    .trim();
}

const compact = (s: string) => s.replace(/ /g, "");
const numbersIn = (s: string) => s.match(/\d+/g) ?? [];
const hasLetters = (s: string) => /[a-z]/.test(s);
const stripLeadingThe = (s: string) => s.replace(/^the /, "");

/** Optimal-string-alignment distance: insert, delete, substitute, swap. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prevPrev[j - 2] + 1);
      }
      cur.push(v);
    }
    prevPrev = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** How many typos an answer of this (compact) length tolerates. */
export function allowance(length: number): number {
  if (length <= 4) return 0;
  if (length <= 8) return 1;
  if (length <= 13) return 2;
  return 3;
}

// Words that can be left off a venue's name: "Etihad" for "Etihad Stadium".
const FILLER = new Set(["stadium", "fc", "afc", "arena"]);

// Words too generic to identify an item on their own: "juice" is not "Lime juice".
const GENERIC = new Set([
  "the", "of", "and", "a", "an", "de", "la", "le", "van", "von", "mr", "mrs", "ms", "dr", "jr", "sr", "sir",
  "juice", "water", "syrup", "sauce", "cream", "soda", "liqueur", "bitters", "white", "red", "sweet",
]);

/** The normalised forms an answer is accepted in. */
export function answerForms(answer: string): string[] {
  const forms = new Set<string>();
  const withoutAside = answer.replace(/\s*\([^)]*\)/g, "");
  for (const raw of [answer, withoutAside]) {
    const n = normalize(raw);
    if (!n) continue;
    forms.add(n);
    forms.add(stripLeadingThe(n));
    const unfilled = n.split(" ").filter((w) => !FILLER.has(w)).join(" ");
    if (unfilled) forms.add(stripLeadingThe(unfilled));
  }
  return Array.from(forms);
}

/**
 * Distinctive parts of a multi-word answer: "Skywalker" or "Luke" for
 * "Luke Skywalker", "Lime" for "Lime juice". Generic words never count alone.
 */
export function partForms(answer: string): string[] {
  const words = normalize(answer.replace(/\s*\([^)]*\)/g, "")).split(" ").filter(Boolean);
  if (words.length < 2) return [];
  const parts = new Set<string>();
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j <= words.length; j++) {
      if (j - i === words.length) continue;
      const slice = words.slice(i, j);
      if (slice.every((w) => GENERIC.has(w))) continue;
      if (GENERIC.has(slice[0]) || GENERIC.has(slice[slice.length - 1])) continue;
      const part = slice.join(" ");
      if (compact(part).length >= 3) parts.add(part);
    }
  }
  return Array.from(parts);
}

/** The forms a guess is tried in: as typed, without "the", and without words from the question. */
function guessForms(guess: string, prompt: string[]): string[] {
  const g = normalize(guess);
  if (!g) return [];
  const forms = new Set([g, stripLeadingThe(g)]);
  const promptWords = new Set(prompt.flatMap((p) => normalize(p).split(" ")));
  const trimmed = g
    .split(" ")
    .filter((w) => !promptWords.has(w))
    .join(" ");
  if (trimmed && trimmed !== g) forms.add(trimmed);
  return Array.from(forms);
}

/** Distance from a guess form to an answer form, or null if numbers differ. */
function distance(guess: string, form: string): number | null {
  const want = numbersIn(form);
  if (want.length) {
    const got = numbersIn(guess);
    if (got.join(" ") !== want.join(" ")) return null;
    // "50" is a full answer to "50 overs".
    if (!hasLetters(guess)) return 0;
  }
  return editDistance(compact(guess), compact(form));
}

export interface MarkOptions {
  /** The question's prompt; words from it may be dropped from the guess. */
  prompt?: string[];
  /** Every answer in the quiz. A guess nearer one of these than the right answer is wrong. */
  pool?: string[];
  /** Also accept a distinctive part of the answer (see `partForms`). */
  partial?: boolean;
}

export function markAnswer(
  guess: string,
  accepted: string[],
  { prompt = [], pool = [], partial = false }: MarkOptions = {}
): MarkResult {
  const guesses = guessForms(guess, prompt);
  if (!guesses.length) return { verdict: "wrong", matched: null };

  let best: { d: number; answer: string; guess: string } | null = null;
  for (const answer of accepted) {
    const forms = answerForms(answer).concat(partial ? partForms(answer) : []);
    for (const form of forms) {
      for (const g of guesses) {
        const d = distance(g, form);
        if (d === null) continue;
        if (d <= allowance(compact(form).length) && (!best || d < best.d)) {
          best = { d, answer, guess: g };
        }
      }
    }
  }

  if (!best) return { verdict: "wrong", matched: null };
  if (best.d === 0) return { verdict: "correct", matched: best.answer };

  // A near miss only counts if no other answer in the quiz is a better fit.
  const own = new Set(accepted.flatMap(answerForms).map(compact));
  const g = compact(best.guess);
  for (const other of pool) {
    for (const form of answerForms(other)) {
      const c = compact(form);
      if (own.has(c)) continue;
      if (editDistance(g, c) <= best.d) return { verdict: "wrong", matched: null };
    }
  }
  return { verdict: "close", matched: best.answer };
}

/**
 * For people's names: any of the name's parts is enough ("Marie", "Aspenes"
 * or "Marie Aspenes"), but every word typed must belong to this name.
 */
export function markNameParts(
  guess: string,
  parts: string[],
  { pool = [] }: { pool?: string[] } = {}
): MarkResult {
  const words = normalize(guess).split(" ").filter(Boolean);
  const own = parts.map(normalize).filter(Boolean);
  if (!words.length) return { verdict: "wrong", matched: null };

  const others = new Set(pool.map(normalize));
  const used = new Set<number>();
  let fuzzy = false;
  for (const w of words) {
    let hit = -1;
    let hitD = Infinity;
    own.forEach((p, i) => {
      if (used.has(i)) return;
      const d = editDistance(w, p);
      if (d <= allowance(p.length) && d < hitD) {
        hit = i;
        hitD = d;
      }
    });
    if (hit < 0) return { verdict: "wrong", matched: null };
    // Someone else's exact name is not a typo of this one.
    if (hitD > 0 && others.has(w)) return { verdict: "wrong", matched: null };
    if (hitD > 0) fuzzy = true;
    used.add(hit);
  }
  return { verdict: fuzzy ? "close" : "correct", matched: parts.join(" ") };
}
