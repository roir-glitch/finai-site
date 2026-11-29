"use client";
import { useActionState } from "react";
import { sendMagicLink, type FormState } from "@/lib/auth-actions";

export function MagicLinkForm({ next, cta = "Email me a sign-in link" }: { next: string; cta?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendMagicLink, null);
  if (state?.ok) {
    return (
      <p role="status" className="mt-6 rounded-[16px] bg-surface p-5 text-[15px] leading-normal shadow-[var(--shadow-card)]">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="mt-6 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className="text-[15px] font-semibold">Email address</label>
      <input id="email" name="email" type="email" required autoComplete="email" className="mt-2 h-12 w-full rounded-[12px] border border-line px-4 text-[17px] outline-none focus:border-accent" />
      {state?.error && <p role="alert" className="mt-3 text-[14px] text-[#8a1f1f]">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary btn-lg mt-5 w-full disabled:opacity-50">
        {pending ? "Sending…" : cta}
      </button>
    </form>
  );
}
