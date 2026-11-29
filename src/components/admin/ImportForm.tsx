"use client";
import { useActionState } from "react";
import { importContent, type ImportState } from "@/lib/content-import";

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importContent, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 rounded-[20px] bg-surface p-6">
      <input type="file" name="file" accept="application/json,.json" required className="text-[14px]" />
      <button type="submit" disabled={pending} className="btn btn-primary btn-sm disabled:opacity-50">{pending ? "Importing…" : "Import"}</button>
      {state?.error && <p role="alert" className="w-full text-[13px] text-[#8a1f1f]">{state.error}</p>}
      {state?.message && <p role="status" className="w-full text-[13px] text-[#1d7a3a]">{state.message}</p>}
    </form>
  );
}
