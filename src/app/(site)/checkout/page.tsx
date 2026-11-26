import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { getCourse } from "@/content/courses";
import { getPlan } from "@/content/plans";
import { formatUsd } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout" };

type Search = { course?: string | string[]; plan?: string | string[] };

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * Placeholder. Real checkout = Authorize.Net Accept Hosted (docs/SPEC.md §3), not built in milestone 1.
 * No form fields here on purpose: nothing is collected.
 */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const course = getCourse(first(sp.course) ?? "");
  const plan = getPlan(first(sp.plan) ?? "");
  const item = course
    ? { name: course.title, kind: "eBook", priceCents: course.priceCents, back: `/product/${course.slug}/` }
    : plan
      ? { name: plan.name, kind: "Plan", priceCents: plan.priceCents, back: "/pricing/" }
      : null;

  return (
    <section className="mx-auto max-w-[680px] px-6 pt-20">
      <h1 className="h-section">Checkout.</h1>

      <div role="status" className="mt-8 flex gap-4 rounded-[20px] bg-surface-2 p-6">
        <Icon name="info" size={26} className="shrink-0" />
        <div>
          <p className="text-[17px] font-semibold">Payments are not connected yet.</p>
          <p className="mt-1 text-[15px] leading-normal text-ink-2">
            This is a preview of the new site. No order can be placed here and no payment details are collected.
          </p>
        </div>
      </div>

      {item && (
        <div className="mt-6 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
          <p className="text-[13px] font-semibold text-muted">{item.kind}</p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[21px] font-semibold">{item.name}</h2>
            <p className="text-[21px] font-semibold">{formatUsd(item.priceCents)}</p>
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-4">
        <Link href={item?.back ?? "/courses/"} className="btn btn-secondary btn-lg">
          Go back
        </Link>
        <Link href="/courses/" className="btn btn-primary btn-lg">
          Browse courses
        </Link>
      </div>
    </section>
  );
}
