"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { syncUploadedNarration } from "@/lib/media-actions";

/** Bulk path: download one-time upload links for a helper, then link the uploaded files. */
export function NarrationSync() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="mt-6 rounded-[16px] bg-white p-5 text-[14px]">
      <p className="font-semibold">Bulk upload by a helper</p>
      <p className="mt-1 text-ink-2">
        1. Download one-time upload links (valid 2 hours; each link can only write its own narration file). 2. After the files are
        uploaded, link them to the lessons.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <a href="/admin/media-links" className="btn btn-secondary">Download upload links</a>
        <button
          type="button"
          disabled={pending}
          className="btn btn-primary disabled:opacity-50"
          onClick={() =>
            start(async () => {
              const r = await syncUploadedNarration();
              setMsg(r.error ? `Error: ${r.error}` : `Linked ${r.linked} narration files to lessons.`);
              router.refresh();
            })
          }
        >
          {pending ? "Linking…" : "Link uploaded files to lessons"}
        </button>
      </div>
      {msg && <p className="mt-3" aria-live="polite">{msg}</p>}
    </div>
  );
}
