"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { startCheckout } from "@/lib/checkout-actions";
import { formatMoney } from "@/lib/format";

export interface PickableCourse {
  id: string;
  title: string;
  categoryName: string;
}

interface Props {
  kind: "course" | "bundle" | "mini";
  slug?: string;
  code?: string;
  linkToken?: string;
  pickCount?: number;
  courses?: PickableCourse[];
  /** Courses already chosen on the payment link by customer service: no picking here. */
  fixedCourses?: boolean;
  /** Prices the customer can pay in. USD = Authorize.Net; others = Shopify checkout. One entry = no choice shown. */
  currencies?: { code: string; amountCents: number }[];
  /** Who takes USD here (site switch or the link's provider); only changes the note under the button. */
  usdProvider?: "authnet" | "shopify" | "wix" | "dodo";
}

/** Collects email + consent (+ bundle picks), then hands off to Authorize.Net's hosted page. */
export function CheckoutForm({ kind, slug, code, linkToken, pickCount = 0, courses = [], fixedCourses = false, currencies = [], usdProvider = "authnet" }: Props) {
  const [currency, setCurrency] = useState(currencies[0]?.code ?? "USD");
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [handoff, setHandoff] = useState<{ url: string; token: string } | null>(null);
  const needPicks = kind === "bundle" && !fixedCourses;
  const remaining = pickCount - picked.length;
  const canPay = !needPicks || remaining === 0;

  const grouped = useMemo(() => {
    const m = new Map<string, PickableCourse[]>();
    for (const c of courses) m.set(c.categoryName, [...(m.get(c.categoryName) ?? []), c]);
    return [...m.entries()];
  }, [courses]);

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < pickCount ? [...p, id] : p));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || handoff) return; // one click only
    const fd = new FormData(e.currentTarget);
    for (const id of picked) fd.append("courseIds", id);
    setError(null);
    start(async () => {
      let r: Awaited<ReturnType<typeof startCheckout>>;
      try {
        r = await startCheckout(fd);
      } catch {
        return setError("Could not open the payment page. Please refresh this page and try again.");
      }
      if (!r.ok) return setError(r.error);
      if ("redirectUrl" in r) {
        setHandoff({ url: r.redirectUrl, token: "" });
        window.location.assign(r.redirectUrl);
        return;
      }
      setHandoff({ url: r.formUrl, token: r.token });
      postToPaymentPage(r.formUrl, r.token);
    });
  }

  return (
    <>
      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-6" noValidate>
        <input type="hidden" name="kind" value={kind} />
        {slug && <input type="hidden" name="slug" value={slug} />}
        {code && <input type="hidden" name="code" value={code} />}
        {linkToken && <input type="hidden" name="link" value={linkToken} />}

        {needPicks && (
          <fieldset className="rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
            <legend className="sr-only">Choose your courses</legend>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[19px] font-semibold">Choose {pickCount} courses</p>
              <p className="text-[15px] text-muted" aria-live="polite">
                {remaining > 0 ? `${remaining} left to choose` : "All set"}
              </p>
            </div>
            {grouped.map(([cat, list]) => (
              <div key={cat} className="mt-5">
                <p className="text-[13px] font-semibold text-muted">{cat}</p>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {list.map((c) => {
                    const on = picked.includes(c.id);
                    const disabled = !on && remaining === 0;
                    return (
                      <li key={c.id}>
                        <label
                          className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[12px] border px-3.5 py-2.5 text-[15px] ${
                            on ? "border-accent bg-[#f0f6fe]" : "border-[#c7c7cc] hover:border-[#6e6e73]"
                          } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                        >
                          <input type="checkbox" checked={on} disabled={disabled} onChange={() => toggle(c.id)} className="check" />
                          {c.title}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </fieldset>
        )}

        <div className="rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
          <label htmlFor="email" className="field-label">
            Email address
          </label>
          <p className="mt-1 text-[13px] text-muted">Your courses and invoice are sent here. This is also how you sign in.</p>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="field mt-3" />

          <label htmlFor="phone" className="field-label mt-5 block">
            Phone number
          </label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="+1 555 123 4567" className="field mt-3" />

          <label className="mt-5 flex items-start gap-3 text-[14px] leading-normal text-ink-2">
            <input type="checkbox" name="terms" required className="check" />
            <span>
              I agree to the <Link href="/terms-conditions/" target="_blank">Terms &amp; Conditions</Link>,{" "}
              <Link href="/privacy-policy/" target="_blank">Privacy Policy</Link> and <Link href="/refund-policy/" target="_blank">Refund Policy</Link>.
            </span>
          </label>
          <label className="mt-3 flex items-start gap-3 text-[14px] leading-normal text-ink-2">
            <input type="checkbox" name="marketing" className="check" />
            <span>Send me news about new courses and offers (optional, unsubscribe anytime).</span>
          </label>
        </div>

        <input type="hidden" name="currency" value={currency} />
        {currencies.length > 1 && (
          <fieldset className="rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]">
            <legend className="field-label">Pay in</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {currencies.map((c) => (
                <label key={c.code} className={`flex cursor-pointer items-center gap-2 rounded-[12px] border px-4 py-2.5 text-[15px] ${currency === c.code ? "border-accent bg-white font-semibold" : "border-line"}`}>
                  <input type="radio" name="currencyChoice" value={c.code} checked={currency === c.code} onChange={() => setCurrency(c.code)} className="sr-only" />
                  {c.code} · {formatMoney(c.amountCents, c.code)}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {error && (
          <p role="alert" className="rounded-[12px] bg-[#fdecec] px-4 py-3 text-[15px] text-[#8a1f1f]">
            {error}
          </p>
        )}

        <button type="submit" disabled={!canPay || pending || Boolean(handoff)} className="btn btn-primary btn-lg disabled:opacity-50">
          {pending || handoff ? "Opening secure payment…" : "Continue to secure payment"}
        </button>
        {handoff && (
          <p className="text-center text-[14px] text-ink-2">
            Taking long?{" "}
            <button type="button" onClick={() => (handoff.token ? postToPaymentPage(handoff.url, handoff.token) : window.location.assign(handoff.url))} className="font-semibold text-link underline">
              Open the payment page
            </button>
          </p>
        )}
        <p className="text-center text-[13px] text-muted">
          Card details are entered on {currency !== "USD" && usdProvider !== "dodo" ? "Shopify" : { authnet: "Authorize.Net", shopify: "Shopify", wix: "Wix", dodo: "Dodo Payments" }[usdProvider]}&apos;s secure page. We never see or store your card number.
        </p>
      </form>


    </>
  );
}

/** Posts the Accept Hosted token straight away, without waiting for React to render a form. */
function postToPaymentPage(url: string, token: string) {
  const f = document.createElement("form");
  f.method = "post";
  f.action = url;
  f.style.display = "none";
  const i = document.createElement("input");
  i.type = "hidden";
  i.name = "token";
  i.value = token;
  f.appendChild(i);
  document.body.appendChild(f);
  f.submit();
}
