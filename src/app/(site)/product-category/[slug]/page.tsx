import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseCard } from "@/components/CourseCard";
import { categories } from "@/content/categories";
import { coursesInCategory } from "@/content/courses";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return categories.map((c) => ({ slug: c.slug }));
}

function find(slug: string) {
  return categories.find((c) => c.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = find(slug);
  return cat ? { title: cat.name } : {};
}

export default async function CategoryPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const cat = find(slug);
  if (!cat) notFound();
  const list = coursesInCategory(cat.slug);

  return (
    <section className="mx-auto max-w-[1120px] px-6 pt-16 pb-8">
      <nav aria-label="Breadcrumb" className="text-[14px] text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="inline-flex min-h-11 items-center">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{cat.name}</li>
        </ol>
      </nav>
      <h1 className="h-section mt-4">{cat.name}.</h1>
      <p className="mt-4 text-[15px] text-muted">
        Showing all {list.length} {list.length === 1 ? "result" : "results"}
      </p>
      <div className="mt-10 grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-5">
        {list.map((c) => (
          <CourseCard key={c.slug} course={c} headingLevel={2} />
        ))}
      </div>
    </section>
  );
}
