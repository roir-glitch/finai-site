import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/LessonPlayer";
import { Quiz, type QuizQuestion } from "@/components/Quiz";
import { requireCustomer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lesson" };
export const dynamic = "force-dynamic";

interface Slide {
  title: string;
  bullets: string[];
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string; lesson: string }> }) {
  const { slug, lesson: n } = await params;
  const number = Number(n);
  if (!Number.isInteger(number) || number < 1) notFound();
  await requireCustomer();
  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("id, title, category_id, kind, parent_course_id").eq("slug", slug).maybeSingle();
  if (!course) notFound();
  // Catalogue colours (not personal data) for the player's theme.
  const { data: cat } = await createAdminClient().from("categories").select("name, tint, ink").eq("id", course.category_id).maybeSingle();
  const theme = { tint: cat?.tint ?? "#f5f5f7", ink: cat?.ink ?? "#1d1d1f", category: cat?.name ?? course.title };
  // RLS returns the lesson only if this customer holds an active entitlement for the course.
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, number, title, module_number, module_title, estimated_minutes, objectives, script, slides, quiz, video_path")
    .eq("course_id", course.id)
    .eq("number", number)
    .eq("status", "published")
    .maybeSingle();
  if (!lesson) notFound();
  const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", course.id).eq("status", "published");

  let videoUrl: string | null = null;
  if (lesson.video_path) {
    const { data } = await createAdminClient().storage.from("course-files").createSignedUrl(lesson.video_path, 60 * 60);
    videoUrl = data?.signedUrl ?? null;
  }
  const slides = (lesson.slides ?? []) as Slide[];
  const questions: QuizQuestion[] = ((lesson.quiz ?? []) as QuizQuestion[]).map((q) => ({ question: q.question, options: q.options }));
  const prev = number > 1 ? `/account/courses/${slug}/${number - 1}/` : null;
  const next = count && number < count ? `/account/courses/${slug}/${number + 1}/` : null;
  // Last lesson of a mini course: offer the full course it introduces (Afik, 2026-12-21).
  const { data: parent } =
    !next && course.kind === "mini" && course.parent_course_id
      ? await createAdminClient().from("courses").select("slug, title").eq("id", course.parent_course_id).maybeSingle()
      : { data: null };

  return (
    <div className="mx-auto max-w-[900px] px-6 pt-10 pb-20">
      <Link href={`/account/courses/${slug}/`} className="text-[15px]">‹ {course.title}</Link>
      <p className="mt-6 text-[13px] font-semibold text-muted">Module {lesson.module_number} · {lesson.module_title} · Lesson {lesson.number}{count ? ` of ${count}` : ""}</p>
      <h1 className="mt-2 text-[34px] leading-[1.15] font-bold tracking-[-0.025em]">{lesson.title}</h1>

      <div className="mt-6">
        {videoUrl && /\.(mp3|m4a|ogg|opus)(\?|$)/i.test(lesson.video_path ?? "") ? (
          <LessonPlayer audioUrl={videoUrl} title={lesson.title} slides={slides} storageKey={lesson.id} theme={theme} quizAnchor={questions.length > 0 ? "quiz" : undefined} />
        ) : videoUrl ? (
          <video controls preload="metadata" className="aspect-video w-full rounded-[24px] bg-ink" src={videoUrl} controlsList="nodownload" />
        ) : (
          <div className="grid aspect-video place-items-center rounded-[24px] bg-ink px-6 text-center text-[17px] text-muted-on-dark">
            The narration for this lesson is in production. Read the lesson below and take the quiz.
          </div>
        )}
      </div>

      {(lesson.objectives as string[]).length > 0 && (
        <section className="mt-8 rounded-[20px] bg-surface p-6">
          <h2 className="text-[17px] font-semibold">In this lesson</h2>
          <ul className="mt-3 list-disc pl-5 text-[15px] leading-relaxed text-ink-2">
            {(lesson.objectives as string[]).map((o) => <li key={o}>{o}</li>)}
          </ul>
        </section>
      )}

      <section className="mt-8" aria-labelledby="slides-title">
        <h2 id="slides-title" className="text-[24px] font-semibold tracking-[-0.01em]">Key points</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {slides.map((s, i) => (
            <div key={i} className="rounded-[20px] bg-surface p-5 shadow-[var(--shadow-card)]">
              <p className="text-[13px] font-semibold text-muted">{i + 1}</p>
              <h3 className="mt-1 text-[17px] font-semibold">{s.title}</h3>
              <ul className="mt-2 list-disc pl-5 text-[15px] leading-relaxed text-ink-2">
                {s.bullets.map((b) => <li key={b}>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <details className="mt-8 rounded-[20px] bg-surface p-6">
        <summary className="cursor-pointer text-[17px] font-semibold">Read the full lesson</summary>
        <div className="mt-4 text-[17px] leading-[1.7] whitespace-pre-line text-ink-2">{lesson.script}</div>
      </details>

      {questions.length > 0 && <div id="quiz" className="scroll-mt-24"><Quiz lessonId={lesson.id} questions={questions} nextHref={next} /></div>}

      {parent && (
        <section aria-labelledby="next-step" className="mt-10 rounded-[24px] bg-surface p-8 shadow-[var(--shadow-card)]">
          <p className="text-[13px] font-semibold text-muted">You finished the mini course</p>
          <h2 id="next-step" className="mt-1 text-[24px] font-semibold tracking-[-0.01em]">Go deeper with {parent.title}</h2>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-2">
            The full course has 50 narrated lessons that build on what you just learned. It is part of every bundle: choose 3, 5, 7 or 15 courses.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/product/${parent.slug}/`} className="btn btn-primary btn-md">See the full course</Link>
            <Link href="/pricing/" className="btn btn-secondary btn-md">Choose a bundle</Link>
          </div>
        </section>
      )}

      <nav aria-label="Lessons" className="mt-10 flex justify-between gap-4">
        {prev ? <Link href={prev} className="btn btn-secondary btn-md">‹ Previous</Link> : <span />}
        {next ? <Link href={next} className="btn btn-secondary btn-md">Next ›</Link> : <span />}
      </nav>
    </div>
  );
}
