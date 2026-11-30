import type { Metadata } from "next";
import { serviceRoleConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyUnsubscribe } from "@/lib/unsubscribe";

export const metadata: Metadata = { title: "Unsubscribe" };
export const dynamic = "force-dynamic";

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ e?: string; t?: string }> }) {
  const { e = "", t = "" } = await searchParams;
  const email = e.trim().toLowerCase();
  const ok = serviceRoleConfigured && email.length > 3 && verifyUnsubscribe(email, t);
  if (ok) {
    const db = createAdminClient();
    await db.from("unsubscribes").upsert({ email }, { onConflict: "email" });
    await db.from("profiles").update({ marketing_consent: false }).ilike("email", email);
  }
  return (
    <section className="mx-auto max-w-[680px] px-6 pt-20 pb-8">
      <h1 className="h-section">{ok ? "You're unsubscribed." : "Link not valid."}</h1>
      <p className="lead mt-6">
        {ok
          ? "You won't receive marketing emails from us anymore. You'll still get emails about your purchases and account."
          : "This unsubscribe link is incomplete or has been changed. Please use the link from the email, or contact us."}
      </p>
    </section>
  );
}
