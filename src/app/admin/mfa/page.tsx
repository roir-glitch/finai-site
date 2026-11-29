import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { MfaStep } from "@/components/auth/MfaStep";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Two-step verification" };
export const dynamic = "force-dynamic";

export default async function MfaPage() {
  const u = await getSessionUser();
  if (!u || (u.role !== "admin" && u.role !== "support")) redirect("/admin/login/");
  if (u.aal === "aal2") redirect("/admin/");
  return (
    <AuthShell eyebrow="Back office" title="Two-step verification.">
      <MfaStep />
    </AuthShell>
  );
}
