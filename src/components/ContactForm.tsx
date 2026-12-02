"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactState } from "@/lib/contact-actions";
import { contactCopy as copy } from "@/content/pages";
import { company } from "@/content/site";

const field =
  "field mt-1.5";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, null);

  if (state?.ok) {
    return (
      <p role="status" className="text-[17px] text-ink-2">
        Thank you. Your message was sent to {company.email}. We will reply by email.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-[14px] font-medium text-ink-2">
          {copy.fields.name}
          <input name="name" type="text" autoComplete="name" required className={field} />
        </label>
        <label className="text-[14px] font-medium text-ink-2">
          {copy.fields.email}
          <input name="email" type="email" autoComplete="email" required className={field} />
        </label>
      </div>
      <label className="text-[14px] font-medium text-ink-2">
        {copy.fields.subject}
        <input name="subject" type="text" required className={field} />
      </label>
      <label className="text-[14px] font-medium text-ink-2">
        {copy.fields.message}
        <textarea name="message" rows={6} required className={field} />
      </label>
      <div>
        <button type="submit" disabled={pending} className="btn btn-primary btn-lg disabled:opacity-50">
          {pending ? "Sending…" : copy.submit}
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-[15px] text-ink-2">
        {state?.error}
      </p>
    </form>
  );
}
