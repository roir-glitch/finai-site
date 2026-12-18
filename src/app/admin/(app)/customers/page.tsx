import { requireStaff } from "@/lib/auth";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, Table, td, inputCls, cardCls } from "@/components/admin/ui";
import { grantAccess, restoreAccess, revokeAccess } from "@/lib/admin-actions";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const db = createAdminClient();
  const q = (sp.q ?? "").trim();
  let cq = db.from("profiles").select("id, email, full_name, created_at").eq("role", "customer").order("created_at", { ascending: false }).limit(50);
  if (q) cq = cq.ilike("email", `%${q.replace(/[%_]/g, "")}%`);
  const [{ data: customers }, { data: courses }] = await Promise.all([cq, db.from("courses").select("id, title").order("sort")]);
  const ids = (customers ?? []).map((c) => c.id);
  const { data: ents } = ids.length
    ? await db.from("entitlements").select("customer_id, course_id, revoked_at, note, courses(title)").in("customer_id", ids)
    : { data: [] };
  return (
    <>
      <PageTitle title="Customers." sub="Search customers, see their access, and grant access without payment (for testing or goodwill)." />
      <div className={`${cardCls} mb-8`}>
        <h2 className="text-[17px] font-semibold">Grant access</h2>
        <ActionForm action={grantAccess} submit="Grant access" className="mt-3">
          <div className="flex flex-wrap gap-3">
            <input name="email" type="email" required placeholder="customer@email.com" className={`${inputCls} min-w-[260px]`} />
            <input name="note" placeholder="Reason (e.g. test)" className={`${inputCls} min-w-[220px]`} />
          </div>
          <div className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {(courses ?? []).map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="courses" value={c.id} />{c.title}</label>
            ))}
          </div>
        </ActionForm>
      </div>
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search by email" className={`${inputCls} min-w-[280px]`} /><button className="btn btn-secondary btn-sm">Search</button></form>
      <Table head={["Email", "Name", "Since", "Courses"]} min={900}>
        {(customers ?? []).map((c) => (
          <tr key={c.id}>
            <td className={`${td} break-all`}>{c.email}</td>
            <td className={td}>{c.full_name ?? "—"}</td>
            <td className={td}>{new Date(c.created_at).toLocaleDateString("en-GB", { timeZone: "Asia/Jerusalem" })}</td>
            <td className={td}>
              <ul className="flex flex-col gap-1">
                {(ents ?? []).filter((e) => e.customer_id === c.id).map((e) => (
                  <li key={e.course_id} className="flex flex-wrap items-center gap-2">
                    <span className={e.revoked_at ? "text-muted line-through" : ""} title={e.note ?? undefined}>{(e.courses as unknown as { title: string } | null)?.title}</span>
                    {!e.revoked_at && (
                      <form action={revokeAccess}>
                        <input type="hidden" name="customer" value={c.id} /><input type="hidden" name="course" value={e.course_id} />
                        <button className="text-[12px] text-link">Revoke</button>
                      </form>
                    )}
                    {e.revoked_at && (
                      <form action={restoreAccess}>
                        <input type="hidden" name="customer" value={c.id} /><input type="hidden" name="course" value={e.course_id} />
                        <button className="text-[12px] text-link">Restore</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
