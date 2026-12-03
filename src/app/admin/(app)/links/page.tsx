import { CopyButton } from "@/components/CopyButton";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, Table, cardCls, inputCls, td } from "@/components/admin/ui";
import { createStaffLink } from "@/lib/admin-actions";
import { requireStaff } from "@/lib/auth";
import { appUrl } from "@/lib/env";
import { formatUsd } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function StaffLinks() {
  await requireStaff();
  const db = createAdminClient();
  const [{ data: bundles }, { data: links }] = await Promise.all([
    db.from("bundles").select("id, name, price_cents").eq("active", true).order("course_count"),
    db
      .from("payment_links")
      .select("id, token, amount_cents, expires_at, status, created_at, bundles(name), profiles(email)")
      .is("affiliate_id", null)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  const base = appUrl();
  return (
    <>
      <PageTitle
        title="Payment links."
        sub="Choose a bundle, type the amount the customer will pay, and send the link. The customer picks the courses and pays that amount."
      />
      <ActionForm action={createStaffLink} submit="Create link" className={cardCls}>
        <div className="flex flex-wrap items-center gap-4 text-[13px]">
          <label className="flex items-center gap-2">
            Bundle
            <select name="bundle" required className={`${inputCls} w-72`}>
              {(bundles ?? []).map((b) => (
                <option key={b.id} value={b.id}>{b.name} (list price {formatUsd(b.price_cents)})</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">Amount $<input name="amount" required inputMode="decimal" placeholder="180" className={`${inputCls} w-28`} /></label>
          <label className="flex items-center gap-2">
            Valid for
            <select name="days" defaultValue="7" className={`${inputCls} w-32`}>
              <option value="1">1 day</option><option value="7">7 days</option><option value="30">30 days</option><option value="0">No expiry</option>
            </select>
          </label>
        </div>
      </ActionForm>
      <div className="mt-8">
        <Table head={["Created", "By", "Bundle", "Amount", "Expires", "Link"]}>
          {(links ?? []).length === 0 && <tr><td colSpan={6} className={`${td} text-muted`}>No links yet.</td></tr>}
          {(links ?? []).map((l) => {
            const expired = l.status !== "active" || (l.expires_at && new Date(l.expires_at) < new Date());
            return (
              <tr key={l.id}>
                <td className={td}>{new Date(l.created_at).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td>
                <td className={td}>{(l.profiles as unknown as { email: string } | null)?.email ?? "—"}</td>
                <td className={td}>{(l.bundles as unknown as { name: string } | null)?.name ?? "—"}</td>
                <td className={td}>{formatUsd(l.amount_cents)}</td>
                <td className={td}>{expired ? "Expired" : l.expires_at ? new Date(l.expires_at).toLocaleDateString("en-GB", { timeZone: "Asia/Jerusalem" }) : "Never"}</td>
                <td className={td}>{!expired && <CopyButton text={`${base}/pay/${l.token}/`} label="Copy link" />}</td>
              </tr>
            );
          })}
        </Table>
      </div>
    </>
  );
}
