import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { SetPasswordForm } from "@/components/auth/SetPasswordForm";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a password" };
export const dynamic = "force-dynamic";

export default async function SetPasswordPage() {
  const u = await getSessionUser();
  if (!u) redirect("/admin/login/?error=link");
  if (u.role !== "admin" && u.role !== "support") redirect("/admin/login/?error=role");
  return (
    <AuthShell eyebrow="Back office" title="Choose a password.">
      <SetPasswordForm email={u.email} />
    </AuthShell>
  );
}
