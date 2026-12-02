import { NextResponse } from "next/server";
import { audit } from "@/lib/audit";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

// Admin-only: one-time signed upload links for every imported lesson's narration file.
// Each link can only write its own file (audio/<slug>/<NN>.mp3), cannot read or delete
// anything, and expires after 2 hours. Lets a trusted helper upload files without any key.
export const maxDuration = 60;

export async function GET() {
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
  await audit(me, "media.upload_links", { type: "storage" }, null, { count: links.length });
  return new NextResponse(JSON.stringify({ expiresInHours: 2, created: new Date().toISOString(), links }), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="finai-narration-upload-links.json"',
      "Cache-Control": "no-store",
    },
  });
}
