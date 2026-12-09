import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, Table, td, inputCls, cardCls } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { inviteStaff, setStaff } from "@/lib/admin-actions";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Staff() {
  await requireStaff({ admin: true });
  const { data: staff } = await createAdminClient().from("profiles").select("email, role, status, created_at").in("role", ["admin", "support"]).order("created_at");
  return (
    <>
      <PageTitle title="Staff." sub="Admins manage everything. Support sees orders and customers and can grant or revoke access. Everyone uses 2FA." />
      <div className={`${cardCls} mb-6`}>
        <p className="mb-3 text-[14px] font-semibold">Invite by email</p>
        <ActionForm action={inviteStaff} submit="Send invite">
          <div className="flex flex-wrap gap-3">
            <input name="email" type="email" required placeholder="new.staff@email.com" className={`${inputCls} min-w-[260px]`} />
            <select name="role" className={inputCls}><option value="support">Support</option><option value="admin">Admin</option></select>
          </div>
          <p className="mt-2 text-[12px] text-muted">They get an email with a link to choose a password, then set up 2FA. Pressing again sends a new link.</p>
        </ActionForm>
      </div>
      <div className={`${cardCls} mb-8`}>
        <p className="mb-3 text-[14px] font-semibold">Change role of an existing account</p>
        <ActionForm action={setStaff} submit="Set role">
          <div className="flex flex-wrap gap-3">
            <input name="email" type="email" required placeholder="staff@email.com" className={`${inputCls} min-w-[260px]`} />
            <select name="role" className={inputCls}><option value="support">Support</option><option value="admin">Admin</option><option value="customer">Remove access</option></select>
          </div>
        </ActionForm>
      </div>
      <Table head={["Email", "Role", "Status", "Since"]} min={600}>
        {(staff ?? []).map((s) => (
          <tr key={s.email}><td className={td}>{s.email}</td><td className={td}>{s.role}</td><td className={td}>{s.status}</td><td className={td}>{new Date(s.created_at).toLocaleDateString("en-GB", { timeZone: "Asia/Jerusalem" })}</td></tr>
        ))}
      </Table>
    </>
  );
}
