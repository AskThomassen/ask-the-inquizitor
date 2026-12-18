"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { markAnswer, markNameParts, type Verdict } from "@/lib/answers";

export interface QuizItem {
  /** Lines shown as the question. */
  prompt: string[];
  /** Picture-round image URL. */
  image?: string;
  /** Accepted answers; for a `multi` question, the items to name. */
  answers: string[];
  /** The answer as written on the sheet. */
  display: string;
  /** The player must name every item in `answers`. */
  multi?: boolean;
}

export interface QuizMode {
  key: string;
  label: string;
  description: string;
  promptLabel: string;
  placeholder: string;
  items: QuizItem[];
}

interface QuizEngineProps {
  title: string;
  intro?: string;
  modes: QuizMode[];
  /** Accept any part of a person's name ("Marie", "Aspenes" or both). */
  nameParts?: boolean;
  backHref?: string;
}

type Mark = Verdict | "partial" | "passed";

interface Entry {
  item: QuizItem;
  given: string;
  mark: Mark;
  points: number;
  max: number;
}

type Flash = { kind: "good" | "bad" | "dupe"; text: string } | null;

const TEAM_KEY = "inquizitor-team";

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function verdictLine(pct: number): string {
  if (pct >= 1) return "Full marks. The drinks are on you.";
  if (pct >= 0.8) return "Top of the leaderboard. Very suspicious.";
  if (pct >= 0.6) return "In the prizes. Respectable work.";
  if (pct >= 0.4) return "Mid-table. Another round?";
  if (pct >= 0.2) return "Not even the joker could save that.";
  return "Wooden spoon. Better luck next week.";
}

export default function QuizEngine({
  title,
  intro,
  modes,
  nameParts = false,
  backHref = "/",
}: QuizEngineProps) {
  const [phase, setPhase] = useState<"setup" | "playing" | "done">("setup");
  const [modeKey, setModeKey] = useState(modes[0].key);
  const mode = modes.find((m) => m.key === modeKey) ?? modes[0];
  const total = mode.items.length;
  const lengthOptions = [10, 20].filter((n) => n < total).concat(total);
  const [length, setLength] = useState(Math.min(10, total));
  const [team, setTeam] = useState("");

  const [round, setRound] = useState<QuizItem[]>([]);
  const [index, setIndex] = useState(0);
  const [sheet, setSheet] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [marked, setMarked] = useState<Entry | null>(null);
  const [found, setFound] = useState<number[]>([]);
  const [misses, setMisses] = useState<string[]>([]);
  const [flash, setFlash] = useState<Flash>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pool = useMemo(() => mode.items.flatMap((i) => i.answers), [mode]);

  useEffect(() => {
    setTeam(localStorage.getItem(TEAM_KEY) ?? "");
  }, []);

  useEffect(() => {
    if (phase === "playing") inputRef.current?.focus({ preventScroll: true });
  }, [phase, index]);

  const item = round[index];
  const score = sheet.reduce((s, e) => s + e.points, 0);
  const maxSoFar = sheet.reduce((s, e) => s + e.max, 0);
  const roundMax = round.reduce((s, q) => s + (q.multi ? q.answers.length : 1), 0);

  const saveTeam = (name: string) => {
    setTeam(name);
    localStorage.setItem(TEAM_KEY, name);
  };

  const start = () => {
    setRound(shuffle(mode.items).slice(0, length));
    setIndex(0);
    setSheet([]);
    resetQuestion();
    setPhase("playing");
  };

  const resetQuestion = () => {
    setInput("");
    setMarked(null);
    setFound([]);
    setMisses([]);
    setFlash(null);
  };

  const record = (entry: Entry) => {
    setMarked(entry);
    setSheet((s) => [...s, entry]);
  };

  const recordMulti = (foundNow: number[]) => {
    const max = item.answers.length;
    const points = foundNow.length;
    record({
      item,
      given: foundNow.map((i) => item.answers[i]).join(", ") || "—",
      mark: points === max ? "correct" : points === 0 ? "wrong" : "partial",
      points,
      max,
    });
  };

  const next = () => {
    if (index + 1 >= round.length) {
      setPhase("done");
      return;
    }
    resetQuestion();
    setIndex(index + 1);
  };

  const pass = () => {
    if (marked) return;
    if (item.multi) {
      recordMulti(found);
    } else {
      record({ item, given: "—", mark: "passed", points: 0, max: 1 });
    }
    inputRef.current?.focus();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (marked) return next();
    const guess = input.trim();

    if (!item.multi) {
      if (!guess) return pass();
      const r = nameParts
        ? markNameParts(guess, item.answers, { pool })
        : markAnswer(guess, item.answers, { prompt: item.prompt, pool });
      record({
        item,
        given: guess,
        mark: r.verdict,
        points: r.verdict === "wrong" ? 0 : 1,
        max: 1,
      });
      return;
    }

    if (!guess) return;
    setInput("");
    const siblings = { prompt: item.prompt, pool: [...item.answers, ...pool] };
    const hit = item.answers.findIndex(
      (a, i) => !found.includes(i) && markAnswer(guess, [a], siblings).verdict !== "wrong"
    );
    if (hit >= 0) {
      const foundNow = [...found, hit];
      setFound(foundNow);
      setFlash({ kind: "good", text: item.answers[hit] });
      if (foundNow.length === item.answers.length) recordMulti(foundNow);
      return;
    }
    const dupe = found.find((i) => markAnswer(guess, [item.answers[i]], siblings).verdict !== "wrong");
    if (dupe !== undefined) {
      setFlash({ kind: "dupe", text: `Already got ${item.answers[dupe]}` });
      return;
    }
    setMisses((m) => [...m, guess]);
    setFlash({ kind: "bad", text: guess });
  };

  // ───────────────────────────── Setup ─────────────────────────────
  if (phase === "setup") {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <BackLink href={backHref} />
        <section className="sheet p-6 sm:p-10">
          <p className="label">Round sheet</p>
          <h1 className="font-display text-4xl sm:text-5xl font-black leading-tight mt-1">{title}</h1>
          {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}

          <div className="mt-8 space-y-6">
            <Field label="Team name">
              <input
                className="answer-input text-2xl"
                value={team}
                onChange={(e) => saveTeam(e.target.value)}
                placeholder="Quizteama Aguilera"
                maxLength={40}
              />
            </Field>

            {modes.length > 1 && (
              <Field label="Format">
                <div className="grid gap-2 sm:grid-cols-2">
                  {modes.map((m) => (
                    <Choice
                      key={m.key}
                      active={m.key === modeKey}
                      onClick={() => {
                        setModeKey(m.key);
                        setLength(Math.min(length, m.items.length));
                      }}
                      title={m.label}
                      detail={m.description}
                    />
                  ))}
                </div>
              </Field>
            )}

            <Field label="Questions">
              <div className="flex flex-wrap gap-2">
                {lengthOptions.map((n) => (
                  <Choice
                    key={n}
                    active={n === length}
                    onClick={() => setLength(n)}
                    title={n === total ? `All ${n}` : String(n)}
                  />
                ))}
              </div>
            </Field>
          </div>

          <div className="rules mt-8">
            <p className="label mb-2">House rules</p>
            <ol className="list-decimal pl-5 space-y-1 text-muted">
              <li>Spelling doesn&apos;t count. Near misses are given.</li>
              <li>Wrong is wrong. No half-remembered guesses.</li>
              <li>Phones face down. The quizmaster&apos;s decision is final.</li>
            </ol>
          </div>

          <button onClick={start} className="btn btn-primary mt-8 w-full sm:w-auto">
            Start the round
          </button>
        </section>
      </div>
    );
  }

  // ───────────────────────────── Results ─────────────────────────────
  if (phase === "done") {
    const pct = roundMax ? score / roundMax : 0;
    return (
      <div className="mx-auto w-full max-w-5xl">
        <BackLink href={backHref} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
          <section className="sheet p-6 sm:p-10 text-center">
            <p className="label">Final score{team && ` · ${team}`}</p>
            <h1 className="font-display text-3xl font-black mt-1">{title}</h1>
            <div className="score-ring mx-auto my-8">
              <span className="font-hand">
                {score}
                <span className="opacity-70">/{roundMax}</span>
              </span>
            </div>
            <p className="font-display text-xl italic">{verdictLine(pct)}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button onClick={start} className="btn btn-primary">
                New questions, same round
              </button>
              <button onClick={() => setPhase("setup")} className="btn btn-quiet">
                Change settings
              </button>
            </div>
          </section>
          <AnswerSheet entries={sheet} length={round.length} team={team} review />
        </div>
      </div>
    );
  }

  // ───────────────────────────── Playing ─────────────────────────────
  const markedRight = marked && (marked.mark === "correct" || marked.mark === "close");

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex items-center justify-between gap-4">
        <BackLink href={backHref} />
        <p className="label text-on-bg-muted mb-4 hidden sm:block">
          {title} · {mode.label}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
        <section className="sheet p-6 sm:p-10">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="q-number">{index + 1}</span>
              <div>
                <p className="label">
                  Question {index + 1} of {round.length}
                </p>
                <p className="text-muted">{mode.promptLabel}</p>
              </div>
            </div>
            <p className="label text-right">
              Score
              <span className="block font-hand text-3xl normal-case tracking-normal text-ink">
                {score}/{maxSoFar}
              </span>
            </p>
          </div>

          <div className="progress mt-6" aria-hidden>
            <span style={{ width: `${(sheet.length / round.length) * 100}%` }} />
          </div>

          {item.image && (
            <figure className="photo mx-auto mt-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image} alt="Who or what is this?" />
            </figure>
          )}

          {item.prompt.length === 1 && (
            <p className="font-display text-3xl sm:text-4xl font-bold mt-8 leading-snug">{item.prompt[0]}</p>
          )}
          {item.prompt.length > 1 && (
            <ul className="mt-8 flex flex-wrap gap-2">
              {item.prompt.map((p) => (
                <li key={p} className="clue">
                  {p}
                </li>
              ))}
            </ul>
          )}

          {item.multi && (
            <div className="mt-6">
              <p className="label">
                Found {found.length} of {item.answers.length}
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-hand text-2xl">
                {found.map((i) => (
                  <li key={i} className="text-good">
                    ✓ {item.answers[i]}
                  </li>
                ))}
                {misses.map((m, i) => (
                  <li key={`m${i}`} className="text-bad line-through decoration-2">
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={submit} className="mt-8">
            <label className="label" htmlFor="answer">
              Your answer
            </label>
            <input
              id="answer"
              ref={inputRef}
              className="answer-input text-3xl"
              value={marked && !item.multi ? marked.given : input}
              onChange={(e) => setInput(e.target.value)}
              readOnly={!!marked}
              placeholder={mode.placeholder}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />

            {flash && !marked && (
              <p
                className={`mt-3 font-hand text-2xl ${
                  flash.kind === "good" ? "text-good" : flash.kind === "bad" ? "text-bad" : "text-muted"
                }`}
                role="status"
              >
                {flash.kind === "good" && `✓ ${flash.text}`}
                {flash.kind === "bad" && `✗ ${flash.text} — not on the list`}
                {flash.kind === "dupe" && flash.text}
              </p>
            )}

            {marked && <Verdict entry={marked} right={!!markedRight} />}

            <div className="mt-6 flex flex-wrap gap-3">
              {marked ? (
                <button type="submit" className="btn btn-primary">
                  {index + 1 >= round.length ? "See final score" : "Next question"} <kbd>↵</kbd>
                </button>
              ) : (
                <>
                  <button type="submit" className="btn btn-primary">
                    {item.multi ? "Add" : "Lock it in"} <kbd>↵</kbd>
                  </button>
                  <button type="button" onClick={pass} className="btn btn-quiet">
                    {item.multi ? "That's all I've got" : "Pass"}
                  </button>
                </>
              )}
            </div>
          </form>
        </section>

        <AnswerSheet entries={sheet} length={round.length} team={team} current={index} />
      </div>
    </div>
  );
}

function Verdict({ entry, right }: { entry: Entry; right: boolean }) {
  const { item, mark } = entry;
  return (
    <div className={`verdict mt-4 ${right ? "verdict-good" : "verdict-bad"}`} role="status">
      <span className="stamp">{right ? "✓" : mark === "partial" ? `${entry.points}/${entry.max}` : "✗"}</span>
      <div>
        <p className="font-display text-xl font-bold">
          {mark === "correct" && "Correct!"}
          {mark === "close" && "Correct, near enough."}
          {mark === "wrong" && "Wrong."}
          {mark === "passed" && "Passed."}
          {mark === "partial" && "Some of them."}
        </p>
        {mark === "close" && <p className="text-muted">It&apos;s spelled {entry.item.display}.</p>}
        {!right && (
          <p>
            {item.multi ? "The full list: " : "The answer was "}
            <strong>{item.multi ? item.answers.join(", ") : item.display}</strong>.
          </p>
        )}
      </div>
    </div>
  );
}

function AnswerSheet({
  entries,
  length,
  team,
  current,
  review = false,
}: {
  entries: Entry[];
  length: number;
  team: string;
  current?: number;
  review?: boolean;
}) {
  return (
    <aside className="sheet answer-sheet p-5 sm:p-6">
      <div className="flex items-baseline justify-between border-b-2 border-ink/80 pb-2">
        <p className="font-display text-lg font-black uppercase tracking-wide">Answer sheet</p>
        <p className="font-hand text-xl truncate max-w-[55%]">{team || "Team: ________"}</p>
      </div>
      <ol>
        {Array.from({ length }, (_, i) => {
          const e = entries[i];
          const right = e && (e.mark === "correct" || e.mark === "close");
          return (
            <li key={i} className={`sheet-row ${i === current ? "is-current" : ""}`}>
              <span className="sheet-num">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className={`font-hand text-xl block truncate ${e && !right ? "text-ink/60" : ""}`}>
                  {e?.given ?? ""}
                </span>
                {review && e && (
                  <span className="block text-sm text-muted truncate">
                    {e.item.image ? "Picture" : e.item.prompt.join(", ")} →{" "}
                    <strong className="text-ink">
                      {e.item.multi ? e.item.answers.join(", ") : e.item.display}
                    </strong>
                  </span>
                )}
              </span>
              {e && (
                <span className={`sheet-mark ${right ? "text-good" : "text-bad"}`}>
                  {e.mark === "partial" ? `${e.points}/${e.max}` : right ? "✓" : "✗"}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="back-link">
      ← Back to the rounds
    </Link>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="label mb-2">{label}</p>
      {children}
    </div>
  );
}

function Choice({
  active,
  onClick,
  title,
  detail,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  detail?: string;
}) {
  return (
    <button type="button" onClick={onClick} className={`choice ${active ? "is-active" : ""}`} aria-pressed={active}>
      <span className="font-bold">{title}</span>
      {detail && <span className="block text-sm opacity-80">{detail}</span>}
    </button>
  );
}
