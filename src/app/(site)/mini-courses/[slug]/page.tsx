import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { formatUsd } from "@/lib/format";
import { getMini } from "@/lib/minis";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = await getMini(slug);
  return r ? { title: r.mini.title, description: r.mini.description } : {};
}

export default async function MiniCoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await getMini(slug);
  if (!r) notFound();
  const { mini, lessons } = r;
  const minutes = lessons.length * 4;

  return (
    <div className="mx-auto max-w-[1120px] px-6 pt-10 pb-24">
      <Link href="/mini-courses/" className="inline-flex min-h-11 items-center gap-1 text-[15px]">
        <Icon name="chevronLeft" size={16} color="currentColor" strokeWidth={2} />
        All mini courses
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-[14px]">
            {mini.category && (
              <span className="inline-flex min-h-11 items-center rounded-full px-3.5 font-semibold" style={{ background: mini.category.tint, color: mini.category.ink }}>
                {mini.category.name}
              </span>
            )}
            <span className="text-muted">Mini course · {mini.level}</span>
          </div>
          <h1 className="mt-5 text-[clamp(36px,5.5vw,60px)] leading-[1.05] font-bold tracking-[-0.03em]">{mini.title}</h1>
          {mini.description && <p className="lead mt-5 max-w-[640px]">{mini.description}</p>}
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-ink-2" aria-label="Course details">
            <li>{lessons.length} narrated lessons</li>
            <li>About {minutes} minutes</li>
            <li>Quiz after every lesson</li>
            <li>Lifetime access</li>
          </ul>

          <section className="mt-12 rounded-[24px] bg-surface p-8 shadow-[var(--shadow-card)]" aria-labelledby="lessons">
            <h2 id="lessons" className="text-[24px] font-semibold tracking-[-0.01em]">What you will learn</h2>
            <ol className="mt-6 overflow-hidden rounded-[16px] bg-surface-2">
              {lessons.map((l) => (
                <li key={l.number} className="flex items-center gap-5 border-t border-line px-6 py-4 first:border-t-0">
                  <span className="w-7 text-[15px] font-semibold text-muted" aria-hidden="true">{String(l.number).padStart(2, "0")}</span>
                  <span className="flex-1 text-[16px] font-semibold">{l.title}</span>
                </li>
              ))}
            </ol>
          </section>

          {mini.parent && (
            <div className="mt-6 rounded-[24px] bg-surface p-8 shadow-[var(--shadow-card)]">
              <h2 className="text-[19px] font-semibold">Want the whole topic?</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-2">
                This mini course introduces <Link href={`/product/${mini.parent.slug}/`}>{mini.parent.title}</Link>, our full 50-lesson course, available in any bundle.
              </p>
            </div>
          )}
        </div>

        <aside aria-label="Purchase" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[24px] bg-surface p-7 shadow-[var(--shadow-card)]">
            <p className="text-[13px] font-semibold text-muted">Mini course</p>
            <div className="mt-1 flex items-baseline gap-3">
              <p className="text-[34px] font-bold tracking-[-0.02em]">{formatUsd(mini.priceCents)}</p>
              {mini.regularPriceCents > mini.priceCents && <p className="text-[17px] text-muted line-through">{formatUsd(mini.regularPriceCents)}</p>}
            </div>
            <Link href={`/checkout/?mini=${mini.slug}`} className="btn btn-primary btn-lg mt-6 w-full">Buy mini course</Link>
            <ul className="mt-6 flex flex-col gap-2.5 text-[15px] text-ink-2">
              {[`${lessons.length} narrated lessons with key points`, "A short quiz after every lesson", "Lifetime access in your account"].map((i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <Icon name="check" size={18} strokeWidth={2} className="mt-0.5 shrink-0" />
                  <span>{i}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
