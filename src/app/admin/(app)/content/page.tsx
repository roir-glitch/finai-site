import { ImportForm } from "@/components/admin/ImportForm";
import { PageTitle, Table, td } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Content() {
  await requireStaff({ admin: true });
  const db = createAdminClient();
  const [{ data: courses }, { data: lessons }] = await Promise.all([
    db.from("courses").select("id, title").order("sort"),
    db.from("lessons").select("course_id, video_path, updated_at"),
  ]);
  return (
    <>
      <PageTitle title="Course content." sub="Upload the reviewed content package (.json). Re-uploading updates lessons in place; customer progress is kept." />
      <ImportForm />
      <div className="mt-8">
        <Table head={["Course", "Lessons", "Videos", "Last updated"]} min={700}>
          {(courses ?? []).map((c) => {
            const ls = (lessons ?? []).filter((l) => l.course_id === c.id);
            const last = ls.map((l) => l.updated_at).sort().at(-1);
            return (
              <tr key={c.id}>
                <td className={td}>{c.title}</td><td className={td}>{ls.length}</td><td className={td}>{ls.filter((l) => l.video_path).length}</td>
                <td className={td}>{last ? new Date(last).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" }) : "—"}</td>
              </tr>
            );
          })}
        </Table>
      </div>
    </>
  );
}
