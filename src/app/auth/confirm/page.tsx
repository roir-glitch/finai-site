import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ContinueButton } from "@/components/auth/ContinueButton";
import { confirmEmailLink } from "@/lib/auth-actions";

export const metadata: Metadata = { title: "Continue", robots: { index: false } };
export const dynamic = "force-dynamic";

// One-time email links (staff invites, partner invites, sign-in links) land here. The token is used
// only when the person presses the button: mail security scanners open links in advance and can use
// up the token (2026-12-10).
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next ?? "";
  const staff = sp.type === "recovery";
  const eyebrow = staff ? "Back office" : next.startsWith("/partners/") ? "Partners" : "Your account";
  return (
    <AuthShell eyebrow={eyebrow} title="Welcome.">
      <p className="mt-3 text-[17px] text-muted">{staff ? "Press continue to choose your password." : "Press continue to sign in."}</p>
      <form action={confirmEmailLink} className="mt-6">
        <input type="hidden" name="token_hash" value={sp.token_hash ?? ""} />
        <input type="hidden" name="type" value={sp.type ?? ""} />
        <input type="hidden" name="next" value={next} />
        <ContinueButton />
      </form>
    </AuthShell>
  );
}
