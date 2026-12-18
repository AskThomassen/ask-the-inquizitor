import Link from "next/link";
import type { Section } from "../rounds";
import Icon from "./Icon";

export function SectionBlock({
  section,
  startAt = 1,
  heading: Heading = "h2",
}: {
  section: Section;
  startAt?: number;
  heading?: "h1" | "h2";
}) {
  return (
    <section className="mt-12 first:mt-0">
      <div className="mb-5 flex items-baseline gap-4 border-b border-on-bg/20 pb-2">
        <Heading className="font-display text-3xl font-black">{section.title}</Heading>
        <p className="text-on-bg-muted">{section.blurb}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {section.rounds.map((r, i) => (
          <article key={r.href} className="round-card p-5">
            <p className="label">Round {String(startAt + i).padStart(2, "0")}</p>
            <h3 className="mt-1 font-display text-2xl font-bold leading-tight">
              <Link href={r.href} className="round-link">
                {r.title}
              </Link>
            </h3>
            <p className="mt-2 flex-1 text-muted">{r.blurb}</p>
            <p className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm font-semibold">
              <span>{r.count} questions</span>
              {r.picture && <span className="label">Picture round</span>}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function SectionPage({ section }: { section: Section }) {
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="back-link">
        <Icon name="back" className="mr-1 h-4 w-4 align-[-0.15em]" strokeWidth={2} />
        All rounds
      </Link>
      <SectionBlock section={section} heading="h1" />
    </div>
  );
}
