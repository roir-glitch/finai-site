"use client";
import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/** Enrolls a TOTP authenticator on first sign-in, then verifies a 6-digit code to reach aal2. */
export function MfaStep() {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createBrowserSupabase();
    (async () => {
      const { data } = await supabase.auth.mfa.listFactors();
      const verified = data?.totp.find((f) => f.status === "verified");
      if (verified) return setFactorId(verified.id);
      // Remove half-finished enrollments, then start a fresh one.
      for (const f of data?.all ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data: en, error: e } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `FINAI ${Date.now()}` });
      if (e || !en) return setError("Could not start 2FA setup. Please sign in again.");
      setFactorId(en.id);
      setQr(en.totp.qr_code);
      setSecret(en.totp.secret);
    })();
  }, []);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const { error: e2 } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (e2) return setError("That code didn't work. Check the time on your phone and try again.");
    window.location.assign("/admin/");
  }

  return (
    <form onSubmit={verify} className="mt-6 flex flex-col gap-4 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
      {qr ? (
        <>
          <p className="text-[15px] leading-normal text-ink-2">Scan this code with Google Authenticator, Microsoft Authenticator or 1Password, then enter the 6-digit code.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code for your authenticator app" width={180} height={180} className="self-center rounded-[12px] border border-line p-2" />
          <p className="text-center text-[12px] break-all text-muted">Can&apos;t scan? Key: {secret}</p>
        </>
      ) : (
        <p className="text-[15px] text-ink-2">Enter the 6-digit code from your authenticator app.</p>
      )}
      <label className="flex flex-col gap-1.5 text-[15px] font-semibold">Code
        <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className="h-12 rounded-[12px] border border-line px-4 text-center text-[22px] tracking-[0.3em] outline-none focus:border-accent" />
      </label>
      {error && <p role="alert" className="text-[14px] text-[#8a1f1f]">{error}</p>}
      <button type="submit" disabled={busy || !factorId} className="btn btn-primary btn-lg disabled:opacity-50">{busy ? "Checking…" : "Verify"}</button>
    </form>
  );
}
