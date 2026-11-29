import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCustomer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Course" };
export const dynamic = "force-dynamic";

export default async function CourseOverview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireCustomer();
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("id, title, description").eq("slug", slug).maybeSingle();
  if (!course) notFound();
  const { data: ent } = await supabase.from("entitlements").select("course_id").eq("customer_id", user.id).eq("course_id", course.id).is("revoked_at", null).maybeSingle();
  if (!ent) notFound();
  const [{ data: lessons }, { data: progress }] = await Promise.all([
    supabase.from("lessons").select("id, number, title, module_number, module_title, estimated_minutes").eq("course_id", course.id).eq("status", "published").order("number"),
    supabase.from("lesson_progress").select("lesson_id, quiz_score").eq("customer_id", user.id),
  ]);
  const done = new Map((progress ?? []).map((p) => [p.lesson_id, p.quiz_score]));
  type LessonRow = { id: string; number: number; title: string; module_number: number; module_title: string; estimated_minutes: number };
  const modules = new Map<number, { title: string; items: LessonRow[] }>();
  for (const l of (lessons ?? []) as LessonRow[]) {
    const m = modules.get(l.module_number) ?? { title: l.module_title, items: [] };
    m.items.push(l);
    modules.set(l.module_number, m);
  }
  const nextLesson = (lessons ?? []).find((l) => !done.has(l.id)) ?? lessons?.[0];

  return (
    <div className="mx-auto max-w-[860px] px-6 pt-12 pb-20">
      <Link href="/account/" className="text-[15px]">‹ My courses</Link>
      <h1 className="mt-4 text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">{course.title}.</h1>
      <p className="mt-3 text-[17px] text-muted">{course.description}</p>
      {nextLesson && (
        <Link href={`/account/courses/${slug}/${nextLesson.number}/`} className="btn btn-primary btn-lg mt-6">
          {done.size ? "Continue" : "Start"} · Lesson {nextLesson.number}
        </Link>
      )}
      {(lessons ?? []).length === 0 && <p className="mt-8 rounded-[20px] bg-surface p-6 text-[15px] text-ink-2">The lessons for this course are being prepared.</p>}
      {[...modules.entries()].map(([n, m]) => (
        <section key={n} className="mt-10" aria-labelledby={`m${n}`}>
          <h2 id={`m${n}`} className="text-[13px] font-semibold text-muted">Module {n} · {m.title}</h2>
          <ol className="mt-3 overflow-hidden rounded-[20px] bg-surface">
            {m.items.map((l) => (
              <li key={l.id} className="border-t border-line-2 first:border-t-0">
                <Link href={`/account/courses/${slug}/${l.number}/`} className="flex min-h-14 items-center gap-4 px-5 py-3 text-ink hover:bg-surface-2 hover:no-underline">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold ${done.has(l.id) ? "bg-accent text-white" : "bg-surface-2 text-muted"}`}>
                    {done.has(l.id) ? "✓" : l.number}
                  </span>
                  <span className="flex-1 text-[15px]">{l.title}</span>
                  <span className="text-[13px] text-muted">{l.estimated_minutes} min</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
