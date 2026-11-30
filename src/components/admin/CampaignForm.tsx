"use client";
import { useActionState } from "react";
import type { MarketingState } from "@/lib/marketing-actions";
import { inputCls } from "./ui";

interface Opt { id: string; label: string }

export function CampaignForm({ action, courses, bundles, partners }: {
  action: (s: MarketingState, f: FormData) => Promise<MarketingState>;
  courses: Opt[]; bundles: Opt[]; partners: Opt[];
}) {
  const [state, formAction, pending] = useActionState<MarketingState, FormData>(action, null);
  const sel = (name: string, label: string, opts: Opt[]) => (
    <label className="flex flex-col gap-1 text-[13px]">{label}
      <select name={name} className={inputCls}><option value="">Any</option>{opts.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
    </label>
  );
  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-[20px] bg-surface p-6">
      <p className="text-[15px] font-semibold">Who receives it</p>
      <div className="flex flex-wrap gap-3">
        {sel("courseId", "Bought course", courses)}
        {sel("bundleId", "Bought bundle", bundles)}
        {sel("affiliateId", "Came through partner", partners)}
        <label className="flex flex-col gap-1 text-[13px]">No purchase in the last (days)
          <input name="noPurchaseSince" type="number" min={0} placeholder="e.g. 60" className={`${inputCls} w-36`} />
        </label>
      </div>
      <p className="text-[12px] text-muted">Only customers who opted in at checkout and never unsubscribed are included.</p>
      <label className="flex flex-col gap-1 text-[13px] font-semibold">Subject<input name="subject" required className={inputCls} /></label>
      <label className="flex flex-col gap-1 text-[13px] font-semibold">Message<textarea name="body" required rows={8} className="rounded-[10px] border border-line p-3 text-[14px]" /></label>
      <p className="text-[12px] text-muted">An unsubscribe link is added to every email automatically.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button name="preview" value="1" disabled={pending} className="btn btn-secondary btn-sm">Count recipients</button>
        <button disabled={pending} className="btn btn-primary btn-sm">{pending ? "Working…" : "Send campaign"}</button>
        {state?.error && <span role="alert" className="text-[13px] text-[#8a1f1f]">{state.error}</span>}
        {state?.message && <span role="status" className="text-[13px] text-[#1d7a3a]">{state.message}</span>}
      </div>
    </form>
  );
}
