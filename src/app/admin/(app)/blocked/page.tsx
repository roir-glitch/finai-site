import { PageTitle, Table, td } from "@/components/admin/ui";
import { releaseDeclineBlock } from "@/lib/admin-actions";
import { requireStaff } from "@/lib/auth";
import { listBlocked } from "@/lib/decline-block";

export const dynamic = "force-dynamic";

export default async function Blocked() {
  const me = await requireStaff();
  const rows = await listBlocked();
  const isAdmin = me.role === "admin";
  return (
    <>
      <PageTitle
        title="Blocked."
        sub="An email with 2 declined payments in the last 24 hours cannot start a new payment (site or payment link) until 24 hours have passed. Only an admin can release it earlier. Shopify does not report declines, so only Authorize.Net declines count."
      />
      <Table head={["Email", "Declines (24 h)", "Last decline reason", "Blocked until (Israel time)", "Action"]}>
        {rows.length === 0 && <tr><td colSpan={5} className={`${td} text-muted`}>No blocked emails right now.</td></tr>}
        {rows.map((r) => (
          <tr key={r.email}>
            <td className={`${td} break-all`}>{r.email}</td>
            <td className={td}>{r.declines}</td>
            <td className={td}>{r.lastReason ?? "—"}</td>
            <td className={td}>{r.until.toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td>
            <td className={td}>
              {isAdmin ? (
                <form action={releaseDeclineBlock}>
                  <input type="hidden" name="email" value={r.email} />
                  <button className="btn btn-secondary btn-sm">Release</button>
                </form>
              ) : (
                <span className="text-muted">Admin only</span>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
