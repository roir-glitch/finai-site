"use client";
import { useActionState } from "react";
import { staffPasswordSignIn, type FormState } from "@/lib/auth-actions";

export function StaffLoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(staffPasswordSignIn, null);
  return (
    <form action={action} className="mt-6 flex flex-col gap-4 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
      <label className="flex flex-col gap-1.5 text-[15px] font-semibold">Email
        <input name="email" type="email" required autoComplete="username" className="h-12 rounded-[12px] border border-line px-4 text-[17px] font-normal outline-none focus:border-accent" />
      </label>
      <label className="flex flex-col gap-1.5 text-[15px] font-semibold">Password
        <input name="password" type="password" required autoComplete="current-password" className="h-12 rounded-[12px] border border-line px-4 text-[17px] font-normal outline-none focus:border-accent" />
      </label>
      {state?.error && <p role="alert" className="text-[14px] text-[#8a1f1f]">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg disabled:opacity-50">{pending ? "Signing in…" : "Continue"}</button>
    </form>
  );
}
