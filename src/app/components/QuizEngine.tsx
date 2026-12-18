"use client";

import Link from "next/link";
import { FormEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { markAnswer, markNameParts, type Verdict } from "@/lib/answers";
import Icon from "./Icon";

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
  /** Accept a distinctive part of an answer ("Skywalker", "Lime"). */
  partial?: boolean;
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
type Marking = "each" | "end";

interface Entry {
  item: QuizItem;
  given: string;
  mark: Mark;
  points: number;
  max: number;
  /** For `multi` questions: indexes of the items named. */
  found?: number[];
}

type Flash = { kind: "good" | "bad" | "dupe"; text: string } | null;

const TEAM_KEY = "inquizitor-team";
const MARKING_KEY = "inquizitor-marking";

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

const isRight = (m: Mark) => m === "correct" || m === "close";

const MARK_TEXT: Record<Mark, string> = {
  correct: "Correct!",
  close: "Correct, near enough.",
  wrong: "Wrong.",
  passed: "Passed.",
  partial: "Some of them.",
};

/** The answers worth listing beside the one on the sheet, e.g. an English country name. */
function alsoAccepted(item: QuizItem): string[] {
  if (item.multi) return [];
  return item.answers.filter((a) => !item.display.includes(a));
}

function questionText(item: QuizItem): string {
  return item.image ? "Picture" : item.prompt.join(", ");
}

/** Read out a mark for screen readers. */
function spokenMark(e: Entry): string {
  if (e.item.multi) {
    const missed = e.item.answers.filter((_, i) => !e.found?.includes(i));
    return `${e.points} of ${e.max}. ${missed.length ? `Missed: ${missed.join(", ")}.` : "Got them all."}`;
  }
  const answer = `The answer is ${e.item.display}.`;
  if (e.mark === "passed") return `Passed. ${answer}`;
  if (e.mark === "wrong") return `Wrong. You said ${e.given}. ${answer}`;
  if (e.mark === "close") return `Correct, near enough. It's spelled ${e.item.display}.`;
  return `Correct! ${answer}`;
}

export default function QuizEngine({
  title,
  intro,
  modes,
  nameParts = false,
  backHref = "/",
}: QuizEngineProps) {
  const [phase, setPhase] = useState<"setup" | "playing" | "reveal" | "done">("setup");
  const [modeKey, setModeKey] = useState(modes[0].key);
  const mode = modes.find((m) => m.key === modeKey) ?? modes[0];
  const total = mode.items.length;
  const lengthOptions = [10, 20].filter((n) => n < total).concat(total);
  const [length, setLength] = useState(Math.min(10, total));
  const [team, setTeam] = useState("");
  const [markingPref, setMarkingPref] = useState<Marking>("each");
  // Naming every item in a list needs feedback as you go, so no pub rules there.
  const canMarkAtEnd = !mode.items.some((i) => i.multi);
  const marking: Marking = canMarkAtEnd ? markingPref : "each";

  const [round, setRound] = useState<QuizItem[]>([]);
  const [index, setIndex] = useState(0);
  const [sheet, setSheet] = useState<Entry[]>([]);
  const [revealed, setRevealed] = useState(0);
  const [input, setInput] = useState("");
  const [marked, setMarked] = useState<Entry | null>(null);
  const [found, setFound] = useState<number[]>([]);
  const [misses, setMisses] = useState<string[]>([]);
  const [flash, setFlash] = useState<Flash>(null);
  const [announcement, setAnnouncement] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const ids = useId();

  const pool = useMemo(() => mode.items.flatMap((i) => i.answers), [mode]);

  useEffect(() => {
    setTeam(localStorage.getItem(TEAM_KEY) ?? "");
    if (localStorage.getItem(MARKING_KEY) === "end") setMarkingPref("end");
  }, []);

  // Each new screen starts at the top with its heading announced.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (phase !== "playing") headingRef.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    if (phase === "playing") inputRef.current?.focus({ preventScroll: true });
  }, [phase, index]);

  // Once marked, Enter (or Space) on the focused button moves on.
  useEffect(() => {
    if (marked) nextRef.current?.focus({ preventScroll: true });
  }, [marked]);

  const item = round[index];
  const score = sheet.reduce((s, e) => s + e.points, 0);
  const maxSoFar = sheet.reduce((s, e) => s + e.max, 0);
  const roundMax = round.reduce((s, q) => s + (q.multi ? q.answers.length : 1), 0);
  const revealedScore = sheet.slice(0, revealed).reduce((s, e) => s + e.points, 0);

  const saveTeam = (name: string) => {
    setTeam(name);
    localStorage.setItem(TEAM_KEY, name);
  };

  const chooseMarking = (m: Marking) => {
    setMarkingPref(m);
    localStorage.setItem(MARKING_KEY, m);
  };

  const resetQuestion = () => {
    setInput("");
    setMarked(null);
    setFound([]);
    setMisses([]);
    setFlash(null);
  };

  const start = () => {
    setRound(shuffle(mode.items).slice(0, length));
    setIndex(0);
    setSheet([]);
    setRevealed(0);
    resetQuestion();
    setAnnouncement("");
    setPhase("playing");
  };

  const next = () => {
    if (index + 1 >= round.length) {
      setPhase(marking === "end" ? "reveal" : "done");
      return;
    }
    resetQuestion();
    setIndex(index + 1);
  };

  const record = (entry: Entry) => {
    setSheet((s) => [...s, entry]);
    if (marking === "end") {
      setAnnouncement(`Answer ${index + 1} written down.`);
      next();
      return;
    }
    setMarked(entry);
    setAnnouncement(spokenMark(entry));
  };

  const recordMulti = (foundNow: number[]) => {
    const max = item.answers.length;
    const points = foundNow.length;
    record({
      item,
      given: foundNow.map((i) => item.answers[i]).join(", "),
      mark: points === max ? "correct" : points === 0 ? "wrong" : "partial",
      points,
      max,
      found: foundNow,
    });
  };

  const pass = () => {
    if (marked) return;
    if (item.multi) recordMulti(found);
    else record({ item, given: "", mark: "passed", points: 0, max: 1 });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (marked) return next();
    const guess = input.trim();

    if (!item.multi) {
      if (!guess) return pass();
      const r = nameParts
        ? markNameParts(guess, item.answers, { pool })
        : markAnswer(guess, item.answers, { prompt: item.prompt, pool, partial: item.partial });
      record({ item, given: guess, mark: r.verdict, points: r.verdict === "wrong" ? 0 : 1, max: 1 });
      return;
    }

    if (!guess) return;
    setInput("");
    const siblings = { prompt: item.prompt, pool: [...item.answers, ...pool], partial: item.partial };
    const fits = (i: number) => markAnswer(guess, [item.answers[i]], siblings).verdict !== "wrong";
    const open = item.answers.map((_, i) => i).filter((i) => !found.includes(i) && fits(i));
    // "Lannister" when Tyrion and Cersei are both on the list: ask, don't guess.
    const exact = open.filter(
      (i) => markAnswer(guess, [item.answers[i]], { ...siblings, partial: false }).verdict !== "wrong"
    );
    if (open.length > 1 && exact.length !== 1) {
      const text = "More than one fits. Be more specific.";
      setFlash({ kind: "dupe", text });
      setAnnouncement(text);
      setInput(guess);
      return;
    }
    const hit = exact.length === 1 ? exact[0] : open.length ? open[0] : -1;
    if (hit >= 0) {
      const foundNow = [...found, hit];
      setFound(foundNow);
      setFlash({ kind: "good", text: item.answers[hit] });
      if (foundNow.length === item.answers.length) recordMulti(foundNow);
      else setAnnouncement(`Yes, ${item.answers[hit]}. ${foundNow.length} of ${item.answers.length}.`);
      return;
    }
    const dupe = found.find(fits);
    if (dupe !== undefined) {
      const text = `Already got ${item.answers[dupe]}.`;
      setFlash({ kind: "dupe", text });
      setAnnouncement(text);
      return;
    }
    setMisses((m) => [...m, guess]);
    setFlash({ kind: "bad", text: guess });
    setAnnouncement(`${guess} is not on the list.`);
  };

  const revealNext = () => {
    const e = sheet[revealed];
    setRevealed(revealed + 1);
    setAnnouncement(`Question ${revealed + 1}, ${questionText(e.item)}. ${spokenMark(e)}`);
  };

  const revealAll = () => {
    setRevealed(sheet.length);
    setAnnouncement(`All answers revealed. ${score} out of ${roundMax}.`);
  };

  const live = (
    <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {announcement}
    </p>
  );

  // ───────────────────────────── Setup ─────────────────────────────
  if (phase === "setup") {
    return (
      <div className="mx-auto w-full max-w-2xl">
        {live}
        <BackLink href={backHref} />
        <section className="sheet p-6 sm:p-10" aria-labelledby={`${ids}-title`}>
          <p className="label">Round sheet</p>
          <h1
            id={`${ids}-title`}
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-4xl sm:text-5xl font-black leading-tight mt-1 focus:outline-none"
          >
            {title}
          </h1>
          {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}

          <div className="mt-8 space-y-6">
            <div>
              <label className="label mb-2 block" htmlFor={`${ids}-team`}>
                Team name
              </label>
              <input
                id={`${ids}-team`}
                className="answer-input text-2xl"
                value={team}
                onChange={(e) => saveTeam(e.target.value)}
                placeholder="Quizteama Aguilera"
                maxLength={40}
                autoComplete="off"
              />
            </div>

            {modes.length > 1 && (
              <Options legend="Format">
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
              </Options>
            )}

            {canMarkAtEnd && (
              <Options legend="Marking">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Choice
                    active={marking === "each"}
                    onClick={() => chooseMarking("each")}
                    title="As you go"
                    detail="See the answer after every question."
                  />
                  <Choice
                    active={marking === "end"}
                    onClick={() => chooseMarking("end")}
                    title="Pub rules"
                    detail="Write all your answers, then they're read out."
                  />
                </div>
              </Options>
            )}

            <Options legend="Questions">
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
            </Options>
          </div>

          <div className="rules mt-8">
            <h2 className="label mb-2">House rules</h2>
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

  // ───────────────────────── Answers read out ─────────────────────────
  if (phase === "reveal") {
    const allOut = revealed >= sheet.length;
    return (
      <div className="mx-auto w-full max-w-3xl">
        {live}
        <BackLink href={backHref} />
        <section className="sheet p-6 sm:p-10" aria-labelledby={`${ids}-answers`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label">{title}</p>
              <h1
                id={`${ids}-answers`}
                ref={headingRef}
                tabIndex={-1}
                className="font-display text-4xl font-black mt-1 focus:outline-none"
              >
                The answers
              </h1>
              <p className="mt-1 text-muted">Pens down. Here&apos;s what you should have written.</p>
            </div>
            <p className="label text-right">
              Score so far
              <span className="block font-hand text-4xl normal-case tracking-normal text-ink">
                {revealedScore}/{sheet.slice(0, revealed).reduce((s, e) => s + e.max, 0)}
              </span>
            </p>
          </div>

          <AnswerReview entries={sheet} revealed={revealed} className="mt-6" />

          <div className="mt-8 flex flex-wrap gap-3">
            {allOut ? (
              <button onClick={() => setPhase("done")} className="btn btn-primary">
                See final score
              </button>
            ) : (
              <>
                <button onClick={revealNext} className="btn btn-primary">
                  Reveal answer {revealed + 1}
                </button>
                <button onClick={revealAll} className="btn btn-quiet">
                  Reveal all
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    );
  }

  // ───────────────────────────── Results ─────────────────────────────
  if (phase === "done") {
    const pct = roundMax ? score / roundMax : 0;
    return (
      <div className="mx-auto w-full max-w-5xl">
        {live}
        <BackLink href={backHref} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
          <section className="sheet p-6 sm:p-10 text-center" aria-labelledby={`${ids}-final`}>
            <p className="label">Final score{team && ` · ${team}`}</p>
            <h1
              id={`${ids}-final`}
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-3xl font-black mt-1 focus:outline-none"
            >
              {title}
              <span className="sr-only">
                : {score} out of {roundMax}
              </span>
            </h1>
            <div className="score-ring mx-auto my-8" aria-hidden="true">
              <span className="font-hand">
                {score}
                <span className="opacity-80">/{roundMax}</span>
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
          <section className="sheet p-5 sm:p-6" aria-labelledby={`${ids}-review`}>
            <SheetHeader id={`${ids}-review`} team={team} title="Marked answer sheet" />
            <AnswerReview entries={sheet} revealed={sheet.length} />
          </section>
        </div>
      </div>
    );
  }

  // ───────────────────────────── Playing ─────────────────────────────
  const promptId = `${ids}-prompt`;
  const flashId = `${ids}-flash`;
  const atEnd = marking === "end";

  return (
    <div className="mx-auto w-full max-w-6xl">
      {live}
      <div className="flex items-center justify-between gap-4">
        <BackLink href={backHref} />
        <h1 className="label text-on-bg-muted mb-4 sr-only sm:not-sr-only">
          {title} · {mode.label}
          {atEnd && " · Pub rules"}
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
        <section className="sheet p-6 sm:p-10" aria-labelledby={`${ids}-q`}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="q-number" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h2 id={`${ids}-q`} className="label">
                  Question {index + 1} of {round.length}
                </h2>
                <p className="text-muted">{mode.promptLabel}</p>
              </div>
            </div>
            {!atEnd && (
              <p className="label text-right">
                Score
                <span className="block font-hand text-3xl normal-case tracking-normal text-ink">
                  {score}/{maxSoFar}
                </span>
              </p>
            )}
          </div>

          <div className="progress mt-6" aria-hidden="true">
            <span style={{ width: `${(sheet.length / round.length) * 100}%` }} />
          </div>

          <div id={promptId}>
            {item.image && (
              <figure className="photo mx-auto mt-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt={`Picture for question ${index + 1}. ${mode.promptLabel}`} />
              </figure>
            )}
            {item.prompt.length === 1 && (
              <p className="font-display text-3xl sm:text-4xl font-bold mt-8 leading-snug">{item.prompt[0]}</p>
            )}
            {item.prompt.length > 1 && (
              <ul className="mt-8 flex flex-wrap gap-2" aria-label={mode.promptLabel}>
                {item.prompt.map((p) => (
                  <li key={p} className="clue">
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {item.multi && !marked && (
            <div className="mt-6">
              <p className="label">
                Found {found.length} of {item.answers.length}
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-hand text-2xl" aria-label="Your guesses">
                {found.map((i) => (
                  <li key={i} className="text-good">
                    <Icon name="tick" className="mr-1 h-5 w-5 align-[-0.1em]" />
                    {item.answers[i]}
                    <span className="sr-only">, correct</span>
                  </li>
                ))}
                {misses.map((m, i) => (
                  <li key={`m${i}`} className="text-bad line-through decoration-2">
                    {m}
                    <span className="sr-only">, not on the list</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={submit} className="mt-8">
            <label className="label" htmlFor={`${ids}-answer`}>
              Your answer
            </label>
            <input
              id={`${ids}-answer`}
              name="answer"
              ref={inputRef}
              className="answer-input text-3xl"
              value={marked && !item.multi ? marked.given : input}
              onChange={(e) => setInput(e.target.value)}
              readOnly={!!marked}
              aria-describedby={`${promptId}${flash ? ` ${flashId}` : ""}`}
              placeholder={mode.placeholder}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />

            {flash && !marked && (
              <p
                id={flashId}
                className={`mt-3 font-hand text-2xl ${
                  flash.kind === "good" ? "text-good" : flash.kind === "bad" ? "text-bad" : "text-muted"
                }`}
              >
                {flash.kind === "good" && (
                  <>
                    <Icon name="tick" className="mr-1 h-5 w-5 align-[-0.1em]" />
                    {flash.text}
                  </>
                )}
                {flash.kind === "bad" && (
                  <>
                    <Icon name="cross" className="mr-1 h-5 w-5 align-[-0.1em]" />
                    {flash.text} is not on the list
                  </>
                )}
                {flash.kind === "dupe" && flash.text}
              </p>
            )}

            {marked && <Reveal entry={marked} />}

            <div className="mt-6 flex flex-wrap gap-3">
              {marked ? (
                <button ref={nextRef} type="submit" className="btn btn-primary">
                  {index + 1 >= round.length ? "See final score" : "Next question"}
                  <Icon name="enter" className="h-4 w-4" />
                </button>
              ) : (
                <>
                  <button type="submit" className="btn btn-primary">
                    {item.multi ? "Add" : atEnd ? "Write it down" : "Lock it in"}
                    <Icon name="enter" className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={pass} className="btn btn-quiet">
                    {item.multi ? "That's all I've got" : atEnd ? "Leave it blank" : "Pass"}
                  </button>
                </>
              )}
            </div>
          </form>
        </section>

        <AnswerSheet entries={sheet} length={round.length} team={team} current={index} hideMarks={atEnd} />
      </div>
    </div>
  );
}

/** The answer, read out after a question: what you said against what it was. */
function Reveal({ entry }: { entry: Entry }) {
  const { item, mark } = entry;
  const right = isRight(mark);
  const tone = right ? "reveal-good" : mark === "partial" ? "reveal-partial" : "reveal-bad";
  const also = alsoAccepted(item);

  return (
    <div className={`reveal mt-6 ${tone}`}>
      <div className="reveal-head">
        <span className="stamp" aria-hidden="true">
          {mark === "partial" ? (
            `${entry.points}/${entry.max}`
          ) : (
            <Icon name={right ? "tick" : "cross"} className="h-9 w-9" strokeWidth={3} />
          )}
        </span>
        <p className="font-display text-2xl font-black">{MARK_TEXT[mark]}</p>
      </div>

      <dl className="reveal-body">
        {!item.multi && (
          <div>
            <dt className="label">You said</dt>
            <dd className={`font-hand text-2xl ${mark === "wrong" ? "line-through decoration-2" : ""}`}>
              {entry.given || "Nothing"}
            </dd>
          </div>
        )}
        <div>
          <dt className="label">{item.multi ? "The full list" : mark === "close" ? "It's spelled" : "The answer"}</dt>
          <dd>
            {item.multi ? (
              <ul className="mt-1 grid gap-1 sm:grid-cols-2">
                {item.answers.map((a, i) => {
                  const got = entry.found?.includes(i);
                  return (
                    <li key={a} className="flex items-baseline gap-2 font-display text-xl font-bold">
                      <Icon name={got ? "tick" : "cross"} className={`h-5 w-5 self-center ${got ? "text-good" : "text-bad"}`} />
                      <span>{a}</span>
                      <span className={`text-sm font-body font-semibold ${got ? "text-good" : "text-bad"}`}>
                        {got ? "got it" : "missed"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <span className="reveal-answer">{item.display}</span>
            )}
          </dd>
        </div>
        {also.length > 0 && (
          <div>
            <dt className="label">Also accepted</dt>
            <dd>{also.join(", ")}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function SheetHeader({ id, team, title = "Answer sheet" }: { id: string; team: string; title?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink/80 pb-2">
      <h2 id={id} className="font-display text-lg font-black uppercase tracking-wide">
        {title}
      </h2>
      <p className="font-hand text-xl truncate max-w-[55%]">
        {team ? (
          <>
            <span className="sr-only">Team: </span>
            {team}
          </>
        ) : (
          <span aria-hidden="true">Team: ________</span>
        )}
      </p>
    </div>
  );
}

/** The sheet beside the question: your answers so far, marked unless it's pub rules. */
function AnswerSheet({
  entries,
  length,
  team,
  current,
  hideMarks,
}: {
  entries: Entry[];
  length: number;
  team: string;
  current: number;
  hideMarks: boolean;
}) {
  const id = useId();
  return (
    <aside className="sheet p-5 sm:p-6" aria-labelledby={id}>
      <SheetHeader id={id} team={team} />
      <ol>
        {Array.from({ length }, (_, i) => {
          const e = entries[i];
          const right = e && isRight(e.mark);
          return (
            <li key={i} className={`sheet-row ${i === current ? "is-current" : ""}`} aria-current={i === current ? "step" : undefined}>
              <span className="sheet-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="sr-only">Question {i + 1}: </span>
              <span className="min-w-0 flex-1 font-hand text-xl truncate">
                {e ? (
                  e.given || <span className="font-body text-sm italic text-muted">{e.mark === "passed" ? "passed" : "nothing"}</span>
                ) : (
                  <span className="sr-only">{i === current ? "answering now" : "not answered yet"}</span>
                )}
              </span>
              {e && !hideMarks && <MarkGlyph entry={e} right={!!right} />}
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

function MarkGlyph({ entry, right }: { entry: Entry; right: boolean }) {
  const partial = entry.mark === "partial";
  return (
    <span className={`sheet-mark ${right ? "text-good" : "text-bad"}`}>
      {partial ? (
        <span aria-hidden="true">{`${entry.points}/${entry.max}`}</span>
      ) : (
        <Icon name={right ? "tick" : "cross"} className="h-6 w-6" strokeWidth={3} />
      )}
      <span className="sr-only">
        {partial ? `, ${entry.points} of ${entry.max}` : right ? ", correct" : entry.mark === "passed" ? ", passed" : ", wrong"}
      </span>
    </span>
  );
}

/** Every question with your answer and the real one; rows past `revealed` stay covered. */
function AnswerReview({
  entries,
  revealed,
  className = "",
}: {
  entries: Entry[];
  revealed: number;
  className?: string;
}) {
  return (
    <ol className={className}>
      {entries.map((e, i) => {
        const shown = i < revealed;
        const right = isRight(e.mark);
        return (
          <li key={i} className={`review-row ${i === revealed ? "is-next" : ""}`}>
            <span className="sheet-num pt-1" aria-hidden="true">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted">
                <span className="sr-only">Question {i + 1}: </span>
                {e.item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.item.image} alt={`Picture for question ${i + 1}`} className="review-thumb" />
                ) : (
                  questionText(e.item)
                )}
              </p>
              <p className="font-hand text-2xl leading-tight">
                <span className="sr-only">You said: </span>
                {e.given || <span className="font-body text-base italic text-muted">{e.mark === "passed" ? "left blank" : "nothing"}</span>}
              </p>
              {shown ? (
                <p className="font-display font-bold">
                  <span className="sr-only">{e.item.multi ? "The full list: " : "The answer: "}</span>
                  {e.item.multi
                    ? e.item.answers.map((a, j) => (
                        <span key={a} className={e.found?.includes(j) ? "" : "text-bad"}>
                          {j > 0 && ", "}
                          {a}
                          {!e.found?.includes(j) && <span className="sr-only"> (missed)</span>}
                        </span>
                      ))
                    : e.item.display}
                </p>
              ) : (
                <p className="review-covered">
                  <span className="sr-only">Answer not revealed yet</span>
                </p>
              )}
            </div>
            {shown && <MarkGlyph entry={e} right={right} />}
          </li>
        );
      })}
    </ol>
  );
}

function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="back-link">
      <Icon name="back" className="mr-1 h-4 w-4 align-[-0.15em]" strokeWidth={2} />
      Back to the rounds
    </Link>
  );
}

function Options({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="label mb-2">{legend}</legend>
      {children}
    </fieldset>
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
      {detail && <span className="block text-sm">{detail}</span>}
    </button>
  );
}
