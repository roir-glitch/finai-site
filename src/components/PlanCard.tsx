import Link from "next/link";
import type { Plan } from "@/content/types";
import { formatUsd } from "@/lib/format";
import { Icon } from "./Icon";

export function PlanCard({
  plan,
  features,
  href,
  popularLabel = "Most Popular",
  discountLabel,
  paymentNote,
}: {
  plan: Plan;
  features: readonly string[];
  href: string;
  popularLabel?: string;
  /** /pricing shows tier, discount and "One-time payment"; Home does not. "{pct}" = plan.discountPercent. */
  discountLabel?: string;
  paymentNote?: string;
}) {
  const dark = plan.featured;
  // /pricing keeps the tier line on every card (empty for Ultimate) so names and prices line up.
  const showTier = Boolean(discountLabel);
  const mutedClass = dark ? "text-muted-on-dark" : "text-muted";
  return (
    <div
      className={`flex flex-col rounded-[24px] px-8 py-10 ${dark ? "bg-ink text-surface-2" : "bg-surface-2 text-ink"}`}
    >
      {showTier && (
        <p className={`mb-2 text-[13px] font-semibold ${mutedClass}`} aria-hidden={plan.tier ? undefined : true}>
          {plan.tier || " "}
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[24px] font-semibold">{plan.name}</h3>
        {dark && (
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-semibold text-ink">
            {popularLabel}
          </span>
        )}
      </div>
      <p className={`mt-2 text-[15px] ${mutedClass}`}>{plan.description}</p>
      <div className="mt-7 flex flex-wrap items-baseline gap-2.5">
        <span className="text-[48px] font-bold tracking-[-0.03em]">
          <span className="sr-only">Price </span>
          {formatUsd(plan.priceCents)}
        </span>
        {plan.regularPriceCents > plan.priceCents && (
          <s className={`text-[17px] ${mutedClass}`}>
            <span className="sr-only">Was </span>
            {formatUsd(plan.regularPriceCents)}
          </s>
        )}
        {discountLabel && plan.discountPercent > 0 && (
          <span
            className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${dark ? "bg-white/10 text-surface-2" : "bg-white text-ink"}`}
          >
            {discountLabel.replace("{pct}", String(plan.discountPercent))}
          </span>
        )}
      </div>
      {paymentNote && <p className={`mt-1 text-[14px] ${mutedClass}`}>{paymentNote}</p>}
      <ul className="mt-7 flex flex-col gap-3 text-[15px]">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2.5">
            <Icon
              name="check"
              size={18}
              strokeWidth={2}
              color={dark ? "#f5f5f7" : "var(--color-accent)"}
              className="mt-0.5 shrink-0"
            />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-8">
        <Link href={href} className={`btn btn-lg w-full ${dark ? "btn-primary" : "btn-secondary"}`}>
          {plan.cta}
        </Link>
      </div>
    </div>
  );
}
