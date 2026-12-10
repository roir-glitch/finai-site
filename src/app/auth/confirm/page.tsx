import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { confirmEmailLink } from "@/lib/auth-actions";

export const metadata: Metadata = { title: "Continue", robots: { index: false } };
export const dynamic = "force-dynamic";

// One-time email links (staff invites) land here. The token is used only when the person presses
// the button: mail security scanners open links in advance and can use up the token (2026-12-10).
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <AuthShell eyebrow="Back office" title="Welcome.">
      <p className="mt-3 text-[17px] text-muted">Press continue to choose your password.</p>
      <form action={confirmEmailLink} className="mt-6">
        <input type="hidden" name="token_hash" value={sp.token_hash ?? ""} />
        <input type="hidden" name="type" value={sp.type ?? ""} />
        <input type="hidden" name="next" value={sp.next ?? ""} />
        <button type="submit" className="btn btn-primary btn-lg w-full">Continue</button>
      </form>
    </AuthShell>
  );
}
