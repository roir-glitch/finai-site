// Daily exchange rates for showing bundle prices in other currencies (Afik, 2026-12-07:
// "convert by today's rate, or by a dynamic date"). Source: the European Central Bank's
// official reference rates, published every working day around 16:00 CET. A price typed by
// hand in Back office › Bundles always wins over the automatic one.

const ECB_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";

export type UsdRates = { date: string; rates: Record<string, number> };

/** Parse the ECB daily XML into rates per 1 USD (ECB quotes everything per 1 EUR). */
export function parseEcbDaily(xml: string): UsdRates | null {
  const date = xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/)?.[1];
  const perEur: Record<string, number> = { EUR: 1 };
  for (const m of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) perEur[m[1]] = Number(m[2]);
  const usd = perEur.USD;
  if (!date || !(usd > 0)) return null;
  const rates: Record<string, number> = {};
  for (const [c, r] of Object.entries(perEur)) if (r > 0) rates[c] = r / usd;
  return { date, rates };
}

/** Today's rates per 1 USD, cached for an hour. Null when the ECB cannot be reached. */
export async function usdRates(): Promise<UsdRates | null> {
  try {
    const res = await fetch(ECB_URL, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return parseEcbDaily(await res.text());
  } catch {
    return null;
  }
}

/** USD cents → cents in another currency, rounded to the nearest whole unit (Afik, 2026-12-07:
 * e.g. €231.46 → €231). Null when no rate is known. */
export function convertUsdCents(usdCents: number, currency: string, fx: UsdRates | null): number | null {
  const r = fx?.rates[currency];
  if (!r || !(usdCents > 0)) return null;
  const whole = Math.round((usdCents * r) / 100);
  return whole > 0 ? whole * 100 : null;
}

/** Cents in another currency → USD cents at today's rate (to the cent). Null when no rate is known.
 * Used when a processor charges USD but the customer pays in their own currency (Dodo). */
export function toUsdCents(cents: number, currency: string, fx: UsdRates | null): number | null {
  if (currency === "USD") return cents > 0 ? cents : null;
  const r = fx?.rates[currency];
  if (!r || !(cents > 0)) return null;
  const usd = Math.round(cents / r);
  return usd > 0 ? usd : null;
}

/** Price of a bundle in a currency other than USD: the hand-set price, else today's conversion. */
export function bundlePriceIn(
  bundle: { price_cents: number; prices?: unknown },
  currency: string,
  fx: UsdRates | null,
): number | null {
  const manual = Number((bundle.prices as Record<string, number> | null | undefined)?.[currency] ?? 0);
  if (manual > 0) return manual;
  return convertUsdCents(bundle.price_cents, currency, fx);
}
