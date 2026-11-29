import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { Icon } from "@/components/Icon";
import { pickableCourses } from "@/lib/catalog-db";
import { authnetConfigured, serviceRoleConfigured } from "@/lib/env";
import { formatUsd } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Payment" };
export const dynamic = "force-dynamic";

export default async function PayLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token) || !serviceRoleConfigured) notFound();
  const { data: link } = await createAdminClient()
    .from("payment_links")
    .select("token, amount_cents, status, expires_at, courses(slug, title), bundles(code, name, course_count)")
    .eq("token", token)
    .maybeSingle();
  if (!link) notFound();
  const valid = link.status === "active" && !(link.expires_at && new Date(link.expires_at) < new Date());
  const course = link.courses as unknown as { slug: string; title: string } | null;
  const bundle = link.bundles as unknown as { code: string; name: string; course_count: number } | null;

  return (
    <section className="mx-auto max-w-[760px] px-6 pt-20 pb-8">
      <h1 className="h-section">Complete your purchase.</h1>
      <div className="mt-8 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
        <p className="text-[13px] font-semibold text-muted">{course ? "Course" : `Choose any ${bundle?.course_count} courses`}</p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[21px] font-semibold">{course?.title ?? bundle?.name}</h2>
          <p className="text-[21px] font-semibold">{formatUsd(link.amount_cents)}</p>
        </div>
      </div>
      {!valid ? (
        <p role="status" className="mt-6 flex gap-3 rounded-[20px] bg-surface-2 p-6 text-[15px]"><Icon name="info" size={22} className="shrink-0" />This payment link has expired. Please ask for a new one.</p>
      ) : !authnetConfigured ? (
        <p role="status" className="mt-6 flex gap-3 rounded-[20px] bg-surface-2 p-6 text-[15px]"><Icon name="info" size={22} className="shrink-0" />Payments are not connected yet.</p>
      ) : course ? (
        <CheckoutForm kind="course" slug={course.slug} linkToken={link.token} />
      ) : (
        <CheckoutForm kind="bundle" code={bundle!.code} linkToken={link.token} pickCount={bundle!.course_count} courses={await pickableCourses()} />
      )}
    </section>
  );
}
