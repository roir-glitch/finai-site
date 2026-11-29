"use client";
import { useActionState } from "react";
import type { LinkState } from "@/lib/partner-actions";

export function LinkCreateForm({
  offers,
  action,
}: {
  offers: { value: string; label: string }[];
  action: (s: LinkState, f: FormData) => Promise<LinkState>;
}) {
  const [state, formAction, pending] = useActionState<LinkState, FormData>(action, null);
  return (
    <form action={formAction} className="mt-6 flex flex-wrap items-end gap-4 rounded-[20px] bg-surface p-6">
      <label className="flex min-w-[260px] flex-1 flex-col gap-1.5 text-[14px] font-semibold">
        Offer
        <select name="offer" required className="h-11 rounded-[12px] border border-line px-3 text-[15px] font-normal">
          {offers.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
        Valid for
        <select name="days" className="h-11 rounded-[12px] border border-line px-3 text-[15px] font-normal">
          <option value="1">1 day</option><option value="7">7 days</option><option value="30">30 days</option><option value="0">No expiry</option>
        </select>
      </label>
      <button type="submit" disabled={pending || offers.length === 0} className="btn btn-primary btn-md disabled:opacity-50">{pending ? "Creating…" : "Create link"}</button>
      {state?.error && <p role="alert" className="w-full text-[14px] text-[#8a1f1f]">{state.error}</p>}
      {state?.ok && <p role="status" className="w-full text-[14px] text-[#1d7a3a]">Link created.</p>}
    </form>
  );
}
