import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";

export const metadata: Metadata = { title: "Back office sign in" };

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell eyebrow="Back office" title="Staff sign in.">
      <p className="mt-3 text-[17px] text-muted">Password, then a code from your authenticator app.</p>
      {sp.error === "role" && <p role="alert" className="mt-4 text-[14px] text-[#8a1f1f]">This account does not have back-office access.</p>}
      {sp.error === "link" && <p role="alert" className="mt-4 text-[14px] text-[#8a1f1f]">This invitation link has expired or was already used. Ask an admin to send a new invite.</p>}
      <StaffLoginForm />
    </AuthShell>
  );
}
