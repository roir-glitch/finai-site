import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { MagicLinkForm } from "@/components/auth/MagicLinkForm";

export const metadata: Metadata = { title: "Partner sign in" };

export default async function PartnerLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell eyebrow="Partners" title="Partner sign in.">
      <p className="mt-3 text-[17px] text-muted">Enter your partner email. We&apos;ll send you a one-time sign-in link.</p>
      {sp.error === "link" && <p role="alert" className="mt-4 text-[14px] text-[#8a1f1f]">That sign-in link has expired or was already used. Please request a new one.</p>}
      {sp.error === "role" && <p role="alert" className="mt-4 text-[14px] text-[#8a1f1f]">This account is not a partner account.</p>}
      <MagicLinkForm next="/partners/" />
    </AuthShell>
  );
}
