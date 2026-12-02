import Link from "next/link";
import { getCategory } from "@/content/categories";
import type { Course } from "@/content/types";

export function CourseCard({ course, headingLevel = 3 }: { course: Course; headingLevel?: 2 | 3 }) {
  const cat = getCategory(course.category);
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <Link
      href={`/product/${course.slug}/`}
      className="card-lift group block overflow-hidden rounded-[22px] bg-surface text-ink hover:text-ink hover:no-underline"
    >
      <div className="flex h-[200px] items-end p-6" style={{ background: cat.tint }}>
        <span
          className="rounded-full bg-white/70 px-3 py-1.5 text-[13px] font-semibold"
          style={{ color: cat.ink }}
        >
          {cat.name}
        </span>
      </div>
      <div className="p-6">
        <Heading className="text-[21px] leading-[1.25] font-semibold tracking-[-0.01em]">{course.title}</Heading>
        <p className="mt-2 text-[14px] text-muted">
          {course.level} · {course.pages} pages
        </p>
        <div className="mt-5 flex items-baseline gap-2.5">
          <span className="text-[15px] text-muted">Available in bundles</span>
          <span className="ml-auto text-[15px] text-link group-hover:underline" aria-hidden="true">
            View ›
          </span>
        </div>
      </div>
    </Link>
  );
}
