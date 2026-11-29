"use client";
import { useActionState } from "react";
import type { AdminState } from "@/lib/admin-actions";

/** Wraps a back-office server action and shows its result next to the submit button. */
export function ActionForm({
  action,
  children,
  submit = "Save",
  className = "",
}: {
  action: (s: AdminState, f: FormData) => Promise<AdminState>;
  children: React.ReactNode;
  submit?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary btn-sm disabled:opacity-50">{pending ? "Saving…" : submit}</button>
        {state?.error && <span role="alert" className="text-[13px] text-[#8a1f1f]">{state.error}</span>}
        {state?.message && <span role="status" className="text-[13px] text-[#1d7a3a]">{state.message}</span>}
      </div>
    </form>
  );
}
