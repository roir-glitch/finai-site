import Link from "next/link";
import { CourseCard } from "@/components/CourseCard";
import { Icon, type IconName } from "@/components/Icon";
import { PlanCard } from "@/components/PlanCard";
import { featuredCourseSlugs, getCourse } from "@/content/courses";
import { homePlanFeatures, plans } from "@/content/plans";
import { withLivePrices } from "@/lib/catalog-db";
import { homeCopy } from "@/content/site";
import type { Course } from "@/content/types";

export const revalidate = 60;

export default async function HomePage() {
  const livePlans = await withLivePrices(plans);
  const featured = featuredCourseSlugs.map((s) => getCourse(s)).filter((c): c is Course => Boolean(c));
  const { hero, stats, why, library, pricing } = homeCopy;

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-[980px] px-6 pt-[120px] pb-[88px] text-center max-sm:pt-20">
        <p className="mb-4 text-[17px] font-semibold text-accent">{hero.eyebrow}</p>
        <h1 className="h-hero">{hero.title}</h1>
        <p className="lead mx-auto mt-6 max-w-[680px]">{hero.lead}</p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-6">
          <Link href="/courses/" className="btn btn-primary btn-lg">
            {hero.primaryCta}
          </Link>
          <Link href="/about/" className="inline-flex min-h-11 items-center text-[17px]">
            {hero.secondaryCta} ›
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Highlights" className="mx-auto max-w-[1120px] px-6 pb-28">
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] overflow-hidden rounded-[24px] bg-surface shadow-[var(--shadow-card)]">
          {stats.map((s) => (
            // Negative margins hide the outer edges so only inner dividers show at any column count.
            <div key={s.label} className="-mt-px -ml-px flex flex-col-reverse border-t border-l border-line-2 px-8 py-9">
              <dt className="mt-1 text-[15px] text-muted">{s.label}</dt>
              <dd className="text-[48px] font-bold tracking-[-0.03em]">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Why us */}
      <section aria-labelledby="why" className="bg-surface px-6 py-28">
        <div className="mx-auto max-w-[1072px]">
          <p className="eyebrow">{why.eyebrow}</p>
          <h2 id="why" className="h-section mt-2">
            {why.title}
          </h2>
          <p className="lead mt-5 max-w-[620px]">{why.lead}</p>
          <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-5">
            {why.features.map((f) => (
              <div key={f.title} className="rounded-[20px] bg-surface-2 p-8">
                <Icon name={f.icon as IconName} />
                <h3 className="mt-5 mb-2 text-[21px] font-semibold tracking-[-0.01em]">{f.title}</h3>
                <p className="text-[15px] leading-normal text-muted">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Library */}
      <section id="library" aria-labelledby="library-title" className="mx-auto max-w-[1120px] px-6 py-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{library.eyebrow}</p>
            <h2 id="library-title" className="h-section mt-2">
              {library.title}
            </h2>
          </div>
          <Link href="/courses/" className="inline-flex min-h-11 items-center text-[17px]">
            {library.viewAll} ›
          </Link>
        </div>
        <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-5">
          {featured.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" aria-labelledby="pricing-title" className="bg-surface px-6 py-28">
        <div className="mx-auto max-w-[1072px]">
          <div className="text-center">
            <p className="eyebrow">{pricing.eyebrow}</p>
            <h2 id="pricing-title" className="h-section mt-2">
              {pricing.title}
            </h2>
            <p className="mt-4 text-[19px] text-muted">{pricing.lead}</p>
          </div>
          <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] items-stretch gap-5">
            {livePlans.map((p) => (
              // Live Home pricing buttons link to /pricing/.
              <PlanCard key={p.slug} plan={p} features={homePlanFeatures[p.slug] ?? []} href="/pricing/" />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
