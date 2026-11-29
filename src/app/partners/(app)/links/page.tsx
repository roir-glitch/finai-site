import type { Metadata } from "next";
import { CopyButton } from "@/components/CopyButton";
import { LinkCreateForm } from "@/components/LinkCreateForm";
import { requireAffiliate } from "@/lib/auth";
import { appUrl } from "@/lib/env";
import { formatUsd } from "@/lib/format";
import { createPartnerLink } from "@/lib/partner-actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Payment links" };
export const dynamic = "force-dynamic";

export default async function PartnerLinks() {
  const user = await requireAffiliate();
  const supabase = await createClient();
  const db = createAdminClient();
  const { data: aff } = await supabase.from("affiliates").select("allowed_bundle_ids, allowed_course_ids").eq("user_id", user.id).maybeSingle();
  const bIds = (aff?.allowed_bundle_ids as string[]) ?? [];
  const cIds = (aff?.allowed_course_ids as string[]) ?? [];
  const [{ data: bundles }, { data: courses }, { data: links }] = await Promise.all([
    bIds.length ? db.from("bundles").select("id, name, price_cents").in("id", bIds).eq("active", true) : Promise.resolve({ data: [] }),
    cIds.length ? db.from("courses").select("id, title, price_cents").in("id", cIds).eq("active", true) : Promise.resolve({ data: [] }),
    supabase.from("payment_links").select("id, token, amount_cents, expires_at, status, created_at, bundles(name), courses(title)").order("created_at", { ascending: false }).limit(100),
  ]);
  const offers = [
    ...(bundles ?? []).map((b) => ({ value: `bundle:${b.id}`, label: `${b.name} – ${formatUsd(b.price_cents)}` })),
    ...(courses ?? []).map((c) => ({ value: `course:${c.id}`, label: `${c.title} – ${formatUsd(c.price_cents)}` })),
  ];
  const base = appUrl();
  return (
    <>
      <h1 className="text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">Payment links.</h1>
      <p className="mt-2 text-[17px] text-muted">Create a link and send it to your customer. Payments through it are credited to you.</p>
      {offers.length === 0 ? (
        <p className="mt-6 rounded-[20px] bg-surface p-6 text-[15px] text-ink-2">No offers are enabled for your account yet. Please contact us.</p>
      ) : (
        <LinkCreateForm offers={offers} action={createPartnerLink} />
      )}
      <div className="mt-10 overflow-x-auto rounded-[20px] bg-surface">
        <table className="w-full min-w-[720px] border-collapse text-[15px]">
          <thead><tr className="text-left text-[13px] text-muted">
            <th scope="col" className="px-5 py-4 font-medium">Offer</th><th scope="col" className="px-5 py-4 font-medium">Amount</th>
            <th scope="col" className="px-5 py-4 font-medium">Expires</th><th scope="col" className="px-5 py-4 font-medium">Link</th>
          </tr></thead>
          <tbody>
            {(links ?? []).length === 0 && <tr className="border-t border-line-2"><td colSpan={4} className="px-5 py-4 text-muted">No links yet.</td></tr>}
            {(links ?? []).map((l) => {
              const url = `${base}/pay/${l.token}/`;
              const name = (l.bundles as unknown as { name: string } | null)?.name ?? (l.courses as unknown as { title: string } | null)?.title;
              const expired = l.status !== "active" || (l.expires_at && new Date(l.expires_at) < new Date());
              return (
                <tr key={l.id} className="border-t border-line-2">
                  <td className="px-5 py-4">{name}</td>
                  <td className="px-5 py-4">{formatUsd(l.amount_cents)}</td>
                  <td className="px-5 py-4 whitespace-nowrap">{expired ? "Expired" : l.expires_at ? new Date(l.expires_at).toLocaleDateString("en-US") : "Never"}</td>
                  <td className="px-5 py-4">{!expired && <CopyButton text={url} label="Copy link" />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
