import type { Metadata } from "next";
import Link from "next/link";
import { formatUsd } from "@/lib/format";
import { listMinis } from "@/lib/minis";

export const metadata: Metadata = {
  title: "Mini courses",
  description: "Short, narrated introductions to each FINAI course. Start a topic in a few lessons, then go deeper with the full course.",
};
export const revalidate = 300;

export default async function MiniCoursesPage() {
  const minis = await listMinis();
  return (
    <section className="mx-auto max-w-[1120px] px-6 pt-20 pb-24">
      <p className="eyebrow">Mini courses</p>
      <h1 className="h-section mt-2">Start small.</h1>
      <p className="lead mt-5 max-w-[680px]">
        Short, narrated introductions to each topic, with key points and a quiz after every lesson. Each one is bought on its own and stays in your account.
      </p>

      {minis.length === 0 ? (
        <p role="status" className="mt-12 rounded-[20px] bg-surface p-6 text-[17px] text-ink-2">Mini courses are coming soon.</p>
      ) : (
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {minis.map((m) => (
            <li key={m.slug}>
              <Link
                href={`/mini-courses/${m.slug}/`}
                className="card-lift group flex h-full flex-col overflow-hidden rounded-[22px] bg-surface text-ink hover:text-ink hover:no-underline"
              >
                <div className="flex h-[140px] items-end p-6" style={{ background: m.category?.tint ?? "#f5f5f7" }}>
                  <span className="rounded-full bg-white/70 px-3 py-1.5 text-[13px] font-semibold" style={{ color: m.category?.ink ?? "#1d1d1f" }}>
                    {m.category?.name ?? "Mini course"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-[21px] leading-[1.25] font-semibold tracking-[-0.01em]">{m.title}</h2>
                  <p className="mt-2 text-[14px] text-muted">{m.level} · {m.lessonCount} lessons</p>
                  <div className="mt-auto flex items-baseline gap-2.5 pt-5">
                    <span className="text-[21px] font-semibold">{formatUsd(m.priceCents)}</span>
                    {m.regularPriceCents > m.priceCents && <span className="text-[15px] text-muted line-through">{formatUsd(m.regularPriceCents)}</span>}
                    <span className="ml-auto text-[15px] text-link group-hover:underline" aria-hidden="true">Details ›</span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
