import { describe, expect, it } from "vitest";
import { bundlePriceIn, convertUsdCents, parseEcbDaily, toUsdCents } from "./fx";

const XML = `<gesmes:Envelope><Cube><Cube time='2026-12-07'>
<Cube currency='USD' rate='1.2000'/><Cube currency='GBP' rate='0.9000'/><Cube currency='CAD' rate='1.6800'/>
</Cube></Cube></gesmes:Envelope>`;

describe("fx", () => {
  const fx = parseEcbDaily(XML)!;
  it("turns per-EUR quotes into per-USD rates", () => {
    expect(fx.date).toBe("2026-12-07");
    expect(fx.rates.EUR).toBeCloseTo(1 / 1.2);
    expect(fx.rates.GBP).toBeCloseTo(0.75);
    expect(fx.rates.CAD).toBeCloseTo(1.4);
  });
  it("converts USD cents and rounds to the nearest whole unit", () => {
    expect(convertUsdCents(25000, "GBP", fx)).toBe(18800); // 187.50 → 188
    expect(convertUsdCents(25000, "EUR", fx)).toBe(20800); // 208.33 → 208
    expect(convertUsdCents(25000, "AUD", fx)).toBeNull();
    expect(convertUsdCents(25000, "GBP", null)).toBeNull();
  });
  it("prefers a hand-set price", () => {
    expect(bundlePriceIn({ price_cents: 25000, prices: { GBP: 19900 } }, "GBP", fx)).toBe(19900);
    expect(bundlePriceIn({ price_cents: 25000, prices: {} }, "GBP", fx)).toBe(18800);
  });
  it("rejects a feed without a USD rate", () => {
    expect(parseEcbDaily("<Cube time='2026-12-07'><Cube currency='GBP' rate='0.9'/></Cube>")).toBeNull();
  });
});

describe("toUsdCents", () => {
  const fx = { date: "2026-12-30", rates: { EUR: 0.9, GBP: 0.8 } };
  it("converts another currency back to USD cents", () => {
    expect(toUsdCents(22500, "EUR", fx)).toBe(25000);
    expect(toUsdCents(20000, "GBP", fx)).toBe(25000);
    expect(toUsdCents(25000, "USD", null)).toBe(25000);
  });
  it("is null without a rate or amount", () => {
    expect(toUsdCents(22500, "CAD", fx)).toBeNull();
    expect(toUsdCents(22500, "EUR", null)).toBeNull();
    expect(toUsdCents(0, "EUR", fx)).toBeNull();
  });
});
