"use client";
import { useFormStatus } from "react-dom";

/** One press only: a second press would reuse a one-time link that already worked. */
export function ContinueButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full disabled:opacity-50">
      {pending ? "One moment…" : "Continue"}
    </button>
  );
}
