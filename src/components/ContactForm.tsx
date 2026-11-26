"use client";

import { useState } from "react";
import { contactCopy as copy } from "@/content/pages";
import { company } from "@/content/site";

const field =
  "mt-1.5 block w-full rounded-[12px] border border-line bg-surface px-4 py-3 text-[16px] text-ink placeholder:text-muted focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function ContactForm() {
  const [sent, setSent] = useState(false);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        // Milestone 1: no email sending yet (OPEN-ITEMS #15). Nothing leaves the browser.
        e.preventDefault();
        setSent(true);
      }}
    >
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
        <button type="submit" className="btn btn-primary btn-lg">
          {copy.submit}
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-[15px] text-ink-2">
        {sent && (
          <>
            Sending messages is not connected yet on this preview. Please email{" "}
            <a href={`mailto:${company.email}`}>{company.email}</a>.
          </>
        )}
      </p>
    </form>
  );
}
