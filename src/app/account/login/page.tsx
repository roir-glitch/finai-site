import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { MagicLinkForm } from "@/components/auth/MagicLinkForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function CustomerLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell eyebrow="Your account" title="Sign in.">
      <p className="mt-3 text-[17px] text-muted">Enter the email you used at checkout. We&apos;ll send you a one-time sign-in link.</p>
      {sp.error === "link" && (
        <p role="alert" className="mt-4 text-[14px] text-[#8a1f1f]">That sign-in link has expired or was already used. Please request a new one.</p>
      )}
      <MagicLinkForm next="/account/" />
    </AuthShell>
  );
}
