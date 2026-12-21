import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseCard } from "@/components/CourseCard";
import { Icon } from "@/components/Icon";
import { getCategory } from "@/content/categories";
import { courseOutlines } from "@/content/course-outlines";
import { formatUsd } from "@/lib/format";
import { miniForParent } from "@/lib/minis";
import {
  courses,
  getCourse,
  productPageCopy as copy,
  relatedCourses,
} from "@/content/courses";

type Params = { slug: string };

export const dynamicParams = false;
export const revalidate = 300; // the mini course card comes from the database

export function generateStaticParams(): Params[] {
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = getCourse(slug);
  return course ? { title: course.title, description: course.description } : {};
}

export default async function ProductPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();
  const cat = getCategory(course.category);
  const related = relatedCourses(course);
  const outline = courseOutlines[course.slug];
  const mini = await miniForParent(course.slug);

  return (
    <>
      <div className="mx-auto max-w-[1120px] px-6 pt-10 pb-24">
        <Link
          href="/courses/"
          className="inline-flex min-h-11 items-center gap-1 text-[15px]"
        >
          <Icon
            name="chevronLeft"
            size={16}
            color="currentColor"
            strokeWidth={2}
          />
          {copy.backLink}
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-[14px]">
              <Link
                href={`/product-category/${cat.slug}/`}
                className="inline-flex min-h-11 items-center rounded-full px-3.5 font-semibold hover:no-underline"
                style={{ background: cat.tint, color: cat.ink }}
              >
                {cat.name}
              </Link>
              <span className="text-muted">{course.level}</span>
            </div>
            <h1 className="mt-5 text-[clamp(36px,5.5vw,64px)] leading-[1.05] font-bold tracking-[-0.03em]">
              {course.title}
            </h1>
            <p className="lead mt-5 max-w-[640px]">{course.description}</p>
            <ul
              className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-ink-2"
              aria-label="Course details"
            >
              {copy.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
              <li>{copy.format}</li>
              <li>{course.level}</li>
            </ul>

            {outline && (
              <div className="mt-12 rounded-[24px] bg-surface p-8 shadow-[var(--shadow-card)]">
                <h2 className="text-[24px] font-semibold tracking-[-0.01em]">
                  {copy.aboutHeading}
                </h2>
                <p className="mt-4 text-[17px] leading-relaxed text-ink-2">
                  {outline.summary}
                </p>
                <h3 className="mt-8 text-[19px] font-semibold">
                  {copy.outcomesHeading}
                </h3>
                <ul className="mt-4 flex flex-col gap-3.5 text-[16px]">
                  {outline.outcomes.map((m) => (
                    <li key={m} className="flex items-start gap-3">
                      <Icon
                        name="check"
                        size={20}
                        strokeWidth={2}
                        className="mt-0.5 shrink-0"
                      />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-6 rounded-[24px] bg-surface p-8 shadow-[var(--shadow-card)]">
              <h2 className="text-[19px] font-semibold">{copy.howHeading}</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink-2">
                {copy.howText}
              </p>
            </div>
          </div>

          {/* Purchase card */}
          <aside
            aria-label="Purchase"
            className="lg:sticky lg:top-24 lg:self-start"
          >
            <div className="overflow-hidden rounded-[24px] bg-surface shadow-[var(--shadow-card)]">
              <div
                className="flex h-[160px] items-end p-6"
                style={{ background: cat.tint }}
              >
                <span
                  className="rounded-full bg-white/70 px-3 py-1.5 text-[13px] font-semibold"
                  style={{ color: cat.ink }}
                >
                  {cat.name}
                </span>
              </div>
              <div className="p-7">
                <p className="text-[21px] font-semibold tracking-[-0.01em]">
                  Available in bundles
                </p>
                <p className="mt-1 text-[15px] text-ink-2">
                  Choose 3, 5, 7 or 15 courses and include this one.
                </p>
                <Link
                  href="/pricing/"
                  className="btn btn-primary btn-lg mt-6 w-full"
                >
                  Choose a bundle
                </Link>
                <p className="mt-6 text-[15px] font-semibold">
                  {copy.includesHeading}
                </p>
                <ul className="mt-3 flex flex-col gap-2.5 text-[15px] text-ink-2">
                  {copy.includes.map((i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Icon
                        name="check"
                        size={18}
                        strokeWidth={2}
                        className="mt-0.5 shrink-0"
                      />
                      <span>{i}</span>
                    </li>
                  ))}
                </ul>
                {mini && (
                  <Link
                    href={`/mini-courses/${mini.slug}/`}
                    className="mt-6 block rounded-[16px] bg-surface-2 p-4 text-ink hover:text-ink hover:no-underline"
                  >
                    <p className="text-[15px] font-semibold">New to this topic?</p>
                    <p className="mt-0.5 text-[14px] text-muted">
                      Start with the {mini.lessonCount}-lesson mini course for {formatUsd(mini.priceCents)}. <span className="text-link">See the mini course ›</span>
                    </p>
                  </Link>
                )}
                <div className="mt-6 flex gap-3 rounded-[16px] bg-surface-2 p-4">
                  <Icon name="shield" size={24} color="var(--color-ink)" strokeWidth={1.6} className="shrink-0" />
                  <div>
                    <p className="text-[15px] font-semibold">{copy.guaranteeTitle}</p>
                    <p className="mt-0.5 text-[14px] text-muted">{copy.guaranteeText}</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Modules */}
      {outline && (
        <section aria-labelledby="breakdown" className="bg-surface px-6 py-24">
          <div className="mx-auto max-w-[1072px]">
            <h2 id="breakdown" className="h-section">
              {copy.modulesHeading}.
            </h2>
            <ol className="mt-10 overflow-hidden rounded-[20px] bg-surface-2">
              {outline.modules.map((m, i) => (
                <li
                  key={m.title}
                  className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line px-6 py-5 first:border-t-0 sm:px-8"
                >
                  <span
                    className="w-8 text-[15px] font-semibold text-muted"
                    aria-hidden="true"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 text-[17px] font-semibold">
                    {m.title}
                  </span>
                  <span className="text-[15px] text-muted">
                    {m.lessons} lessons
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section
          aria-labelledby="related"
          className="mx-auto max-w-[1120px] px-6 pt-24"
        >
          <h2 id="related" className="h-section">
            {copy.relatedHeading}.
          </h2>
          <div className="mt-10 grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-5">
            {related.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
