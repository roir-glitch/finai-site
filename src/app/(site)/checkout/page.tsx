import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { Icon } from "@/components/Icon";
import { getCourse } from "@/content/courses";
import { PLAN_TO_BUNDLE } from "@/content/plans";
import { getBundle, pickableCourses } from "@/lib/catalog-db";
import { authnetConfigured, dodoConfigured, serviceRoleConfigured, shopifyConfigured, wixConfigured } from "@/lib/env";
import { usdOnly, getUsdProvider } from "@/lib/settings";
import { getMini } from "@/lib/minis";
import { formatUsd } from "@/lib/format";
import { bundlePriceIn, usdRates } from "@/lib/fx";
import { extraCurrencies } from "@/lib/shopify";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

type Search = { course?: string | string[]; plan?: string | string[]; bundle?: string | string[]; mini?: string | string[] };
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Pricing-page plans → bundle the customer picks courses for (Afik, 2026-12-02:
// bundles by course count, Enterprise = 7 courses; courses are sold only in bundles).

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  // Single courses are not sold on their own any more: send old links to the bundles.
  if (first(sp.course)) redirect("/pricing/");
  const course = getCourse("");
  const plan = first(sp.plan);
  const bundleCode = first(sp.bundle) ?? (plan ? PLAN_TO_BUNDLE[plan] ?? undefined : undefined);
  const ready = serviceRoleConfigured && (authnetConfigured || shopifyConfigured || wixConfigured || dodoConfigured);
  const miniSlug = first(sp.mini);
  const mini = miniSlug ? (await getMini(miniSlug))?.mini ?? null : null;
  const bundle = !mini && bundleCode ? await getBundle(bundleCode) : null;

  const siteProvider = await getUsdProvider();
  // Other currencies (Shopify): hand-set price, else today's ECB conversion of the USD price.
  // When the site takes payments through Wix or Dodo, only USD is offered here (they convert for the customer).
  const [accepted, fx] = shopifyConfigured && bundle && !usdOnly(siteProvider) ? await Promise.all([extraCurrencies(), usdRates()]) : [[], null];
  const otherCurrencies = bundle
    ? accepted.flatMap((c) => {
        const amountCents = bundlePriceIn(bundle, c, fx);
        return amountCents ? [{ code: c, amountCents }] : [];
      })
    : [];

  const title = course ? course.title : mini ? mini.title : bundle ? `${bundle.name}` : null;
  const price = course ? course.priceCents : mini ? mini.priceCents : bundle?.price_cents;

  return (
    <section className="mx-auto max-w-[760px] px-6 pt-20 pb-8">
      <h1 className="h-section">Checkout.</h1>

      {title && price != null && (
        <div className="mt-8 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
          <p className="text-[13px] font-semibold text-muted">{course ? "Course" : mini ? `Mini course · ${mini.lessonCount} lessons` : `Choose any ${bundle?.course_count} courses`}</p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[21px] font-semibold">{title}</h2>
            <p className="text-[21px] font-semibold">{formatUsd(price)}</p>
          </div>
        </div>
      )}

      {!ready || !title ? (
        <div role="status" className="mt-6 flex gap-4 rounded-[20px] bg-surface-2 p-6">
          <Icon name="info" size={26} className="shrink-0" />
          <div>
            <p className="text-[17px] font-semibold">{!title ? "Please choose a course or plan first." : "Payments are not connected yet."}</p>
            <p className="mt-1 text-[15px] leading-normal text-ink-2">
              {!title ? (
                <>See <Link href="/courses/">all courses</Link> or <Link href="/pricing/">pricing</Link>.</>
              ) : (
                "This is a preview of the new site. No order can be placed here and no payment details are collected."
              )}
            </p>
          </div>
        </div>
      ) : course ? (
        <CheckoutForm kind="course" slug={course.slug} />
      ) : mini ? (
        <CheckoutForm
          kind="mini"
          slug={mini.slug}
          usdProvider={siteProvider}
          currencies={[{ code: "USD", amountCents: mini.priceCents }]}
        />
      ) : (
        <CheckoutForm
          kind="bundle"
          code={bundle!.code}
          pickCount={bundle!.course_count}
          courses={await pickableCourses()}
          usdProvider={siteProvider}
          currencies={[{ code: "USD", amountCents: bundle!.price_cents }, ...otherCurrencies]}
        />
      )}
    </section>
  );
}
