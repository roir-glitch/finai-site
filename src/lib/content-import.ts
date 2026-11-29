"use server";
import { revalidatePath } from "next/cache";
import { audit } from "./audit";
import { requireStaff } from "./auth";
import { createAdminClient } from "./supabase/admin";

// Imports reviewed course content (lessons + quizzes) from the JSON package produced by the
// content agents. Content is the paid product, so it lives only in the database — never in
// the public git repo.

export type ImportState = { ok?: boolean; error?: string; message?: string } | null;

interface Lesson {
  number: number;
  module: number;
  title: string;
  estimated_minutes: number;
  objectives: string[];
  script: string;
  slides: { title: string; bullets: string[]; visual: string }[];
  quiz: { question: string; options: string[]; answer_index: number; explanation: string }[];
}
interface CoursePkg {
  slug: string;
  modules: { number: number; title: string }[];
  lessons: Lesson[];
}

function valid(c: CoursePkg): string | null {
  if (!c?.slug || !Array.isArray(c.lessons) || !Array.isArray(c.modules)) return "bad course object";
  const mods = new Map(c.modules.map((m) => [m.number, m.title]));
  for (const l of c.lessons) {
    if (!Number.isInteger(l.number) || !l.title || !l.script || !mods.has(l.module)) return `lesson ${l.number}: missing fields`;
    if (!Array.isArray(l.quiz) || l.quiz.some((q) => q.options?.length !== 4 || q.answer_index < 0 || q.answer_index > 3)) return `lesson ${l.number}: bad quiz`;
  }
  return null;
}

export async function importContent(_: ImportState, form: FormData): Promise<ImportState> {
  const me = await requireStaff({ admin: true });
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose the content file (.json)." };
  let pkg: { courses: CoursePkg[] };
  try {
    pkg = JSON.parse(await file.text());
  } catch {
    return { error: "This file is not valid JSON." };
  }
  if (!Array.isArray(pkg.courses)) return { error: "Unexpected file format." };
  const db = createAdminClient();
  const done: string[] = [];
  for (const c of pkg.courses) {
    const problem = valid(c);
    if (problem) return { error: `${c?.slug ?? "?"}: ${problem}. Nothing after this course was imported.` };
    const { data: course } = await db.from("courses").select("id").eq("slug", c.slug).maybeSingle();
    if (!course) return { error: `Unknown course: ${c.slug}` };
    const mods = new Map(c.modules.map((m) => [m.number, m.title]));
    const rows = c.lessons.map((l) => ({
      course_id: course.id,
      number: l.number,
      module_number: l.module,
      module_title: mods.get(l.module)!,
      title: l.title,
      estimated_minutes: l.estimated_minutes || 4,
      objectives: l.objectives,
      script: l.script,
      slides: l.slides,
      quiz: l.quiz,
      status: "published",
      updated_at: new Date().toISOString(),
    }));
    const { error } = await db.from("lessons").upsert(rows, { onConflict: "course_id,number" });
    if (error) return { error: `${c.slug}: ${error.message}` };
    done.push(`${c.slug} (${rows.length})`);
  }
  await audit(me, "content.import", { type: "lessons" }, null, { courses: done });
  revalidatePath("/admin/content/");
  return { ok: true, message: `Imported: ${done.join(", ")}` };
}
