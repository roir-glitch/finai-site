"use client";
import { useState } from "react";
import { confirmMediaUpload, createMediaUpload } from "@/lib/media-actions";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/** Pick the unzipped narration folder (…/<course-slug>/<NN>.mp3); files upload 3 at a time. */
export function MediaUploader() {
  const [log, setLog] = useState<string[]>([]);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])].filter((f) => f.name.endsWith(".mp3"));
    const jobs = files
      .map((f) => {
        const parts = (f.webkitRelativePath || f.name).split("/");
        const m = /^(\d{1,3})\.mp3$/.exec(parts.at(-1) ?? "");
        return m && parts.length >= 2 ? { file: f, slug: parts.at(-2)!, number: Number(m[1]) } : null;
      })
      .filter((x): x is { file: File; slug: string; number: number } => Boolean(x));
    setTotal(jobs.length);
    setDone(0);
    setLog([]);
    setBusy(true);
    const supabase = createBrowserSupabase();
    let i = 0;
    async function worker() {
      while (i < jobs.length) {
        const j = jobs[i++];
        const label = `${j.slug} #${j.number}`;
        try {
          const u = await createMediaUpload(j.slug, j.number);
          if ("error" in u) throw new Error(u.error);
          const { error } = await supabase.storage.from("course-files").uploadToSignedUrl(u.path, u.token, j.file, { contentType: "audio/mpeg" });
          if (error) throw new Error(error.message);
          const c = await confirmMediaUpload(j.slug, j.number, u.path);
          if ("error" in c && c.error) throw new Error(c.error);
        } catch (err) {
          setLog((l) => [...l, `${label}: ${(err as Error).message}`]);
        }
        setDone((d) => d + 1);
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    setBusy(false);
  }

  return (
    <div className="rounded-[20px] bg-surface p-6">
      <label className="text-[14px] font-semibold">
        Narration folder
        <input
          type="file"
          multiple
          // @ts-expect-error non-standard but supported by Chrome, Edge, Firefox and Safari
          webkitdirectory=""
          onChange={onPick}
          disabled={busy}
          className="mt-2 block text-[14px] font-normal"
        />
      </label>
      {total > 0 && (
        <p className="mt-4 text-[14px]" aria-live="polite">
          {busy ? "Uploading…" : "Finished."} {done} / {total}
          {!busy && log.length === 0 && " – all uploaded."}
        </p>
      )}
      {log.length > 0 && (
        <ul className="mt-3 max-h-60 overflow-auto text-[12px] text-[#8a1f1f]">{log.map((l) => <li key={l}>{l}</li>)}</ul>
      )}
    </div>
  );
}
