import { requireStaff } from "@/lib/auth";
import { PageTitle, Table, td } from "@/components/admin/ui";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Logs({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const db = createAdminClient();
  const emails = sp.tab === "email";
  const { data: rows } = emails
    ? await db.from("email_log").select("id, created_at, to_email, template, subject, body, transport, status").order("created_at", { ascending: false }).limit(200)
    : await db.from("audit_log").select("id, created_at, actor_email, action, target_type, target_id, after").order("created_at", { ascending: false }).limit(300);
  return (
    <>
      <PageTitle title="Logs." sub={emails ? "Every notification email. Status shows whether each one was sent (Resend) or only logged (mock)." : "Every sensitive action in the back office and in payments."} />
      <nav className="mb-4 flex gap-2"><a href="?tab=audit" className={`btn btn-sm ${emails ? "btn-secondary" : "btn-primary"}`}>Audit</a><a href="?tab=email" className={`btn btn-sm ${emails ? "btn-primary" : "btn-secondary"}`}>Emails</a></nav>
      {emails ? (
        <Table head={["When", "To", "Template", "Status", "Subject", "Body"]} min={1000}>
          {(rows ?? []).map((r: Record<string, unknown>) => (
            <tr key={String(r.id)}><td className={td}>{new Date(String(r.created_at)).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td><td className={`${td} break-all`}>{String(r.to_email)}</td><td className={td}>{String(r.template)}</td><td className={`${td} text-[12px] ${String(r.status).startsWith("failed") ? "text-[#b42318]" : ""}`}>{String(r.transport)} · {String(r.status)}</td><td className={td}>{String(r.subject)}</td><td className={`${td} text-[12px] whitespace-pre-line text-muted`}>{String(r.body)}</td></tr>
          ))}
        </Table>
      ) : (
        <Table head={["When", "Who", "Action", "Target", "Details"]} min={1000}>
          {(rows ?? []).map((r: Record<string, unknown>) => (
            <tr key={String(r.id)}><td className={td}>{new Date(String(r.created_at)).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td><td className={td}>{String(r.actor_email ?? "")}</td><td className={td}>{String(r.action)}</td><td className={`${td} text-[12px]`}>{String(r.target_type ?? "")} {String(r.target_id ?? "")}</td><td className={`${td} font-mono text-[11px] text-muted`}>{r.after ? JSON.stringify(r.after).slice(0, 200) : ""}</td></tr>
          ))}
        </Table>
      )}
    </>
  );
}
