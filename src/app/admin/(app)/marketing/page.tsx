import { CampaignForm } from "@/components/admin/CampaignForm";
import { PageTitle, Table, td } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { sendCampaign } from "@/lib/marketing-actions";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Marketing() {
  await requireStaff({ admin: true });
  const db = createAdminClient();
  const [{ data: courses }, { data: bundles }, { data: partners }, { data: campaigns }, { count: optedIn }, { count: unsubs }] = await Promise.all([
    db.from("courses").select("id, title").order("sort"),
    db.from("bundles").select("id, name").order("course_count"),
    db.from("affiliates").select("id, name").order("name"),
    db.from("marketing_campaigns").select("id, subject, recipients, created_at").order("created_at", { ascending: false }).limit(50),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("marketing_consent", true),
    db.from("unsubscribes").select("email", { count: "exact", head: true }),
  ]);
  return (
    <>
      <PageTitle title="Marketing." sub={`${optedIn ?? 0} customers opted in · ${unsubs ?? 0} unsubscribed. Sending is logged (Logs › Emails) until an email service is connected.`} />
      <CampaignForm
        action={sendCampaign}
        courses={(courses ?? []).map((c) => ({ id: c.id, label: c.title }))}
        bundles={(bundles ?? []).map((b) => ({ id: b.id, label: b.name }))}
        partners={(partners ?? []).map((p) => ({ id: p.id, label: p.name }))}
      />
      <h2 className="mt-10 mb-3 text-[19px] font-semibold">Sent campaigns</h2>
      <Table head={["Date", "Subject", "Recipients"]} min={600}>
        {(campaigns ?? []).map((c) => (
          <tr key={c.id}><td className={td}>{new Date(c.created_at).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td><td className={td}>{c.subject}</td><td className={td}>{c.recipients}</td></tr>
        ))}
      </Table>
    </>
  );
}
