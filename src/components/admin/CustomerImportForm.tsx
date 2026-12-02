"use client";
import { useActionState } from "react";
import { importCustomers, type CustomerImportState } from "@/lib/customer-import-actions";

export function CustomerImportForm() {
  const [state, action, pending] = useActionState<CustomerImportState, FormData>(importCustomers, null);
  const rows = state?.rows ?? [];
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-wrap items-center gap-3 rounded-[20px] bg-surface p-6">
        <input type="file" name="file" accept=".csv,text/csv" required className="text-[14px]" />
        <button type="submit" name="mode" value="preview" disabled={pending} className="btn btn-secondary btn-sm disabled:opacity-50">Preview</button>
        <button type="submit" name="mode" value="grant" disabled={pending} className="btn btn-primary btn-sm disabled:opacity-50">{pending ? "Working…" : "Grant access"}</button>
        {state?.error && <p role="alert" className="w-full text-[13px] text-[#8a1f1f]">{state.error}</p>}
        {state?.message && <p role="status" className="w-full text-[13px] text-[#1d7a3a]">{state.message}</p>}
      </form>
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-[20px] bg-surface p-2">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead><tr className="text-left text-muted"><th className="p-2">Email</th><th className="p-2">Courses matched</th><th className="p-2">Not matched (check by hand)</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.email} className="border-t border-line-2 align-top">
                  <td className="p-2 break-all">{r.email}</td>
                  <td className="p-2">{r.titles.join(", ") || "—"}</td>
                  <td className="p-2 text-[#8a4a0f]">{r.unmatched.join(", ") || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
