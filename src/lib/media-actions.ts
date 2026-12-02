"use server";
import { audit } from "./audit";
import { requireStaff } from "./auth";
import { createAdminClient } from "./supabase/admin";

// Lesson narration files go straight from the admin's browser to private Supabase Storage
// with a one-time signed upload URL (no size limit from the web host in between).

const SLUG = /^[a-z0-9-]{3,80}$/;

export async function createMediaUpload(slug: string, number: number) {
  await requireStaff({ admin: true });
  if (!SLUG.test(slug) || !Number.isInteger(number) || number < 1 || number > 200) return { error: "Bad file name." };
  const db = createAdminClient();
  const { data: course } = await db.from("courses").select("id").eq("slug", slug).maybeSingle();
  if (!course) return { error: `Unknown course ${slug}` };
  const { data: lesson } = await db.from("lessons").select("id").eq("course_id", course.id).eq("number", number).maybeSingle();
  if (!lesson) return { error: `${slug} lesson ${number} is not imported yet` };
  const path = `audio/${slug}/${String(number).padStart(2, "0")}.mp3`;
  const { data, error } = await db.storage.from("course-files").createSignedUploadUrl(path, { upsert: true });
  if (error || !data) return { error: error?.message ?? "Could not create upload URL." };
  return { path, token: data.token };
}

export async function confirmMediaUpload(slug: string, number: number, path: string) {
  const me = await requireStaff({ admin: true });
  if (path !== `audio/${slug}/${String(number).padStart(2, "0")}.mp3`) return { error: "Path mismatch." };
  const db = createAdminClient();
  const { data: course } = await db.from("courses").select("id").eq("slug", slug).single();
  const { error } = await db.from("lessons").update({ video_path: path, updated_at: new Date().toISOString() }).eq("course_id", course!.id).eq("number", number);
  if (error) return { error: error.message };
  if (number === 1) await audit(me, "media.upload", { type: "course", id: slug }, null, { first: path });
  return { ok: true };
}

/** Links every narration file that exists in storage to its lesson (after a bulk upload). */
export async function syncUploadedNarration(): Promise<{ linked?: number; error?: string }> {
  const me = await requireStaff({ admin: true });
  const db = createAdminClient();
  const { data: courses } = await db.from("courses").select("id, slug");
  let linked = 0;
  for (const c of courses ?? []) {
    const { data: files, error } = await db.storage.from("course-files").list(`audio/${c.slug}`, { limit: 200 });
    if (error) return { error: error.message };
    const { data: current } = await db.from("lessons").select("number, video_path").eq("course_id", c.id);
    const have = new Map((current ?? []).map((l) => [l.number as number, l.video_path as string | null]));
    const todo = (files ?? [])
      .map((f) => ({ m: /^(\d{2,3})\.mp3$/.exec(f.name), name: f.name }))
      .filter((x): x is { m: RegExpExecArray; name: string } => Boolean(x.m))
      .map((x) => ({ n: Number(x.m[1]), path: `audio/${c.slug}/${x.name}` }))
      .filter((x) => have.has(x.n) && have.get(x.n) !== x.path);
    // In parallel per course: sequential updates for 800 lessons exceed the function time limit.
    const results = await Promise.all(
      todo.map((x) =>
        db.from("lessons").update({ video_path: x.path, updated_at: new Date().toISOString() }).eq("course_id", c.id).eq("number", x.n).select("id"),
      ),
    );
    linked += results.reduce((s, r) => s + (r.data?.length ?? 0), 0);
  }
  await db.storage.from("course-files").remove(["staging/upload-links.json"]);
  await audit(me, "media.sync", { type: "storage" }, null, { linked });
  return { linked };
}
