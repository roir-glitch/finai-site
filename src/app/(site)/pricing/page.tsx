import { company } from "@/content/site";
import { Icon } from "@/components/Icon";
import type { Metadata } from "next";
import { PlanCard } from "@/components/PlanCard";
import {
  plans,
  pricingPageCopy as copy,
  pricingPageFeatures,
} from "@/content/plans";
import { withLivePrices } from "@/lib/catalog-db";

export const metadata: Metadata = { title: "Pricing" };
export const revalidate = 60;

function withEmailLink(text: string) {
  const [before, after] = text.split(company.email);
  if (after === undefined) return text;
  return (
    <>
      {before}
      <a href={`mailto:${company.email}`}>{company.email}</a>
      {after}
    </>
  );
}

export default async function PricingPage() {
  const livePlans = await withLivePrices(plans);
  return (
    <>
      <section className="mx-auto max-w-[980px] px-6 pt-20 text-center">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 className="h-section mt-2">{copy.title}</h1>
        <p className="lead mx-auto mt-5 max-w-[640px]">{copy.lead}</p>
      </section>

      <section aria-label="Plans" className="mx-auto max-w-[1120px] px-6 pt-14">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] items-stretch gap-5">
          {livePlans.map((p) => (
            <PlanCard
              key={p.slug}
              plan={p}
              features={pricingPageFeatures[p.slug] ?? []}
              href={`/checkout/?plan=${p.slug}`}
              popularLabel={copy.popularLabel}
              discountLabel={copy.discountLabel}
              paymentNote={copy.paymentNote}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="mbg" className="mx-auto max-w-[1120px] px-6 pt-16">
        <div className="flex flex-col gap-5 rounded-[24px] bg-surface p-8 shadow-[var(--shadow-card)] sm:flex-row sm:p-10">
          <Icon name="shield" size={36} className="shrink-0" />
          <div>
            <h2 id="mbg" className="text-[24px] font-semibold tracking-[-0.01em]">
              {copy.guaranteeTitle}
            </h2>
            <p className="mt-2 max-w-[760px] text-[17px] leading-normal text-muted">
              {withEmailLink(copy.guaranteeText)}
            </p>
          </div>
        </div>
      </section>
      <p className="mx-auto max-w-[760px] px-6 pt-10 text-center text-[14px] text-muted">
        {copy.smallPrint}
      </p>
    </>
  );
}
