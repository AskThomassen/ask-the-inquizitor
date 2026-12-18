import Link from "next/link";
import type { Section } from "../rounds";

export function SectionBlock({ section, startAt = 1 }: { section: Section; startAt?: number }) {
  return (
    <section className="mt-12 first:mt-0">
      <div className="mb-5 flex items-baseline gap-4 border-b border-on-bg/20 pb-2">
        <h2 className="font-display text-3xl font-black">{section.title}</h2>
        <p className="text-on-bg-muted">{section.blurb}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {section.rounds.map((r, i) => (
          <Link key={r.href} href={r.href} className="round-card p-5">
            <span className="label">Round {String(startAt + i).padStart(2, "0")}</span>
            <span className="mt-1 font-display text-2xl font-bold leading-tight">{r.title}</span>
            <span className="mt-2 flex-1 text-muted">{r.blurb}</span>
            <span className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm font-semibold">
              <span>{r.count} questions</span>
              {r.picture && <span className="label">Picture round</span>}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function SectionPage({ section }: { section: Section }) {
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="back-link">
        ← All rounds
      </Link>
      <SectionBlock section={section} />
    </div>
  );
}
