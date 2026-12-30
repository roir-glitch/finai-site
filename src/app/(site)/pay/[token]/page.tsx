import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { Icon } from "@/components/Icon";
import { pickableCourses } from "@/lib/catalog-db";
import { authnetConfigured, dodoConfigured, serviceRoleConfigured, shopifyConfigured, wixConfigured } from "@/lib/env";
import { formatMoney } from "@/lib/format";
import { effectiveProvider } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Payment" };
export const dynamic = "force-dynamic";

export default async function PayLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token) || !serviceRoleConfigured) notFound();
  const { data: link } = await createAdminClient()
    .from("payment_links")
    .select("*, courses(slug, title), bundles(code, name, course_count)")
    .eq("token", token)
    .maybeSingle();
  if (!link) notFound();
  const valid = link.status === "active" && !(link.expires_at && new Date(link.expires_at) < new Date());
  const course = link.courses as unknown as { slug: string; title: string } | null;
  const bundle = link.bundles as unknown as { code: string; name: string; course_count: number } | null;
  // Courses customer service already chose for this link (empty = the customer picks).
  const fixedIds = (link.course_ids as string[] | null | undefined) ?? [];
  const all = bundle ? await pickableCourses() : [];
  const linkProvider = await effectiveProvider(link.provider);
  const provider = link.currency && link.currency !== "USD" && linkProvider !== "dodo" ? "shopify" : linkProvider;
  const fixedTitles = fixedIds.map((id) => all.find((c) => c.id === id)?.title).filter(Boolean) as string[];

  return (
    <section className="mx-auto max-w-[760px] px-6 pt-20 pb-8">
      <h1 className="h-section">Complete your purchase.</h1>
      <div className="mt-8 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
        <p className="text-[13px] font-semibold text-muted">{course ? "Course" : fixedTitles.length ? `${bundle?.course_count} courses` : `Choose any ${bundle?.course_count} courses`}</p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[21px] font-semibold">{course?.title ?? bundle?.name}</h2>
          <p className="text-[21px] font-semibold">{formatMoney(link.amount_cents, link.currency ?? "USD")}</p>
        </div>
        {fixedTitles.length > 0 && (
          <ul className="mt-4 flex flex-col gap-1.5 text-[15px]">
            {fixedTitles.map((t) => (
              <li key={t} className="flex items-start gap-2"><Icon name="check" size={18} className="mt-0.5 shrink-0" />{t}</li>
            ))}
          </ul>
        )}
      </div>
      {!valid ? (
        <p role="status" className="mt-6 flex gap-3 rounded-[20px] bg-surface-2 p-6 text-[15px]"><Icon name="info" size={22} className="shrink-0" />This payment link has expired. Please ask for a new one.</p>
      ) : !{ authnet: authnetConfigured, shopify: shopifyConfigured, wix: wixConfigured, dodo: dodoConfigured }[provider] ? (
        <p role="status" className="mt-6 flex gap-3 rounded-[20px] bg-surface-2 p-6 text-[15px]"><Icon name="info" size={22} className="shrink-0" />Payments are not connected yet.</p>
      ) : course ? (
        <CheckoutForm kind="course" slug={course.slug} linkToken={link.token} currencies={[{ code: link.currency ?? "USD", amountCents: link.amount_cents }]} usdProvider={provider} />
      ) : (
        <CheckoutForm kind="bundle" code={bundle!.code} linkToken={link.token} pickCount={bundle!.course_count} courses={all} fixedCourses={fixedTitles.length > 0} currencies={[{ code: link.currency ?? "USD", amountCents: link.amount_cents }]} usdProvider={provider} />
      )}
    </section>
  );
}
