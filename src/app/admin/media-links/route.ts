import { NextResponse } from "next/server";
import { audit } from "@/lib/audit";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

// Admin-only: one-time signed upload links for every imported lesson's narration file.
// Each link can only write its own file (audio/<slug>/<NN>.mp3), cannot read or delete
// anything, and expires after 2 hours. Lets a trusted helper upload files without any key.
export const maxDuration = 60;

export async function GET(req: Request) {
  const handoff = new URL(req.url).searchParams.get("handoff") === "1";
  const me = await requireStaff({ admin: true });
  const db = createAdminClient();
  const [{ data: courses }, { data: lessons }] = await Promise.all([
    db.from("courses").select("id, slug"),
    db.from("lessons").select("course_id, number"),
  ]);
  const slugOf = new Map((courses ?? []).map((c) => [c.id, c.slug as string]));
  const paths = (lessons ?? [])
    .map((l) => ({ slug: slugOf.get(l.course_id), n: l.number as number }))
    .filter((x): x is { slug: string; n: number } => Boolean(x.slug))
    .map((x) => `audio/${x.slug}/${String(x.n).padStart(2, "0")}.mp3`)
    .sort();

  const links: { path: string; url: string }[] = [];
  for (let i = 0; i < paths.length; i += 25) {
    const batch = await Promise.all(
      paths.slice(i, i + 25).map(async (path) => {
        const { data } = await db.storage.from("course-files").createSignedUploadUrl(path, { upsert: true });
        return data ? { path, url: data.signedUrl } : null;
      }),
    );
    links.push(...batch.filter((x): x is { path: string; url: string } => Boolean(x)));
  }
  await audit(me, "media.upload_links", { type: "storage" }, null, { count: links.length, handoff });
  const body = JSON.stringify({ expiresInHours: 2, created: new Date().toISOString(), links });

  // handoff=1: store the links file privately and return one short, 2-hour download link
  // to it (easier to pass to a helper than an 800-link file). Removed by the sync step.
  if (handoff) {
    const stash = "staging/upload-links.json";
    const up = await db.storage.from("course-files").upload(stash, new Blob([body], { type: "application/json" }), { upsert: true });
    if (up.error) return NextResponse.json({ error: up.error.message }, { status: 500 });
    const { data, error } = await db.storage.from("course-files").createSignedUrl(stash, 7200);
    if (error || !data) return NextResponse.json({ error: error?.message ?? "sign failed" }, { status: 500 });
    return NextResponse.json({ count: links.length, download: data.signedUrl }, { headers: { "Cache-Control": "no-store" } });
  }

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="finai-narration-upload-links.json"',
      "Cache-Control": "no-store",
    },
  });
}
