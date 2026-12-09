"use client";
import { useActionState } from "react";
import { setStaffPassword, type FormState } from "@/lib/auth-actions";

export function SetPasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setStaffPassword, null);
  return (
    <form action={action} className="mt-6 flex flex-col gap-4 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
      <input type="hidden" name="username" value={email} autoComplete="username" readOnly />
      <p className="text-[15px] text-muted">{email}</p>
      <label className="flex flex-col gap-1.5 text-[15px] font-semibold">New password (at least 12 characters)
        <input name="password" type="password" required minLength={12} autoComplete="new-password" className="field font-normal" />
      </label>
      <label className="flex flex-col gap-1.5 text-[15px] font-semibold">Repeat the password
        <input name="confirm" type="password" required minLength={12} autoComplete="new-password" className="field font-normal" />
      </label>
      {state?.error && <p role="alert" className="text-[14px] text-[#8a1f1f]">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg disabled:opacity-50">{pending ? "Saving…" : "Save and continue"}</button>
    </form>
  );
}
