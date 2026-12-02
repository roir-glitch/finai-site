import { MediaUploader } from "@/components/admin/MediaUploader";
import { NarrationSync } from "@/components/admin/NarrationSync";
import { PageTitle, Table, td } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Media() {
  await requireStaff({ admin: true });
  const db = createAdminClient();
  const [{ data: courses }, { data: lessons }] = await Promise.all([
    db.from("courses").select("id, title").order("sort"),
    db.from("lessons").select("course_id, video_path"),
  ]);
  return (
    <>
      <PageTitle title="Lesson narration." sub="Unzip the narration package, then choose the folder that contains the course folders. Files go straight to private storage; re-uploading replaces them." />
      <MediaUploader />
      <NarrationSync />
      <div className="mt-8">
        <Table head={["Course", "Lessons", "With narration"]} min={600}>
          {(courses ?? []).map((c) => {
            const ls = (lessons ?? []).filter((l) => l.course_id === c.id);
            return <tr key={c.id}><td className={td}>{c.title}</td><td className={td}>{ls.length}</td><td className={td}>{ls.filter((l) => l.video_path).length}</td></tr>;
          })}
        </Table>
      </div>
    </>
  );
}
