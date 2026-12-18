import { SECTIONS } from "./rounds";
import { SectionBlock } from "./components/RoundMenu";

export default function Home() {
  const totalRounds = SECTIONS.reduce((n, s) => n + s.rounds.length, 0);
  let roundNo = 1;

  return (
    <div className="mx-auto max-w-6xl">
      <section className="mb-14 grid gap-8 md:grid-cols-[3fr_2fr] md:items-end">
        <div>
          <p className="label text-on-bg-muted">Tonight&apos;s quiz · {totalRounds} rounds</p>
          <h1 className="mt-2 font-display text-5xl font-black leading-[0.95] sm:text-7xl">
            Pick a round.
            <br />
            <em className="text-accent">Grab a pen.</em>
          </h1>
        </div>
        <div className="sheet p-5 text-base">
          <p className="label mb-2">House rules</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Spelling doesn&apos;t count. Near misses are given.</li>
            <li>Wrong answers are wrong. No arguing with the quizmaster.</li>
            <li>Play 10, 20 or every question in a round.</li>
          </ol>
        </div>
      </section>

      {SECTIONS.map((s) => {
        const block = <SectionBlock key={s.key} section={s} startAt={roundNo} />;
        roundNo += s.rounds.length;
        return block;
      })}
    </div>
  );
}
