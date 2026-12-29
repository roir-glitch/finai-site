import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { hasWixChargeback, isWixPaid, isWixRefunded, wixCents, wixOrderName, wixPhone, type WixOrder } from "./wix";

describe("wix helpers", () => {
  it("turns Wix decimal amounts into cents", () => {
    expect(wixCents({ amount: "250" })).toBe(25000);
    expect(wixCents({ amount: "244.49" })).toBe(24449);
    expect(wixCents({ amount: "10.5" })).toBe(1050);
    expect(wixCents(null)).toBe(0);
    expect(wixCents({ amount: "abc" })).toBe(0);
  });

  it("reads payment, refund and chargeback state", () => {
    const o = (x: Partial<WixOrder>): WixOrder => ({ id: "1", ...x });
    expect(isWixPaid(o({ paymentStatus: "PAID" }))).toBe(true);
    expect(isWixPaid(o({ paymentStatus: "NOT_PAID" }))).toBe(false);
    expect(isWixRefunded(o({ paymentStatus: "FULLY_REFUNDED" }))).toBe(true);
    expect(isWixRefunded(o({ paymentStatus: "PARTIALLY_REFUNDED" }))).toBe(true);
    expect(isWixRefunded(o({ paymentStatus: "PAID" }))).toBe(false);
    expect(hasWixChargeback(o({ balanceSummary: { chargeback: { amount: "250" } } }))).toBe(true);
    // Stays a chargeback even after it was reversed in our favour (Afik, 2026-12-18).
    expect(hasWixChargeback(o({ balanceSummary: { chargeback: { amount: "250" }, chargebackReversal: { amount: "250" } } }))).toBe(true);
    expect(hasWixChargeback(o({ balanceSummary: { chargeback: { amount: "0" } } }))).toBe(false);
    expect(hasWixChargeback(o({}))).toBe(false);
  });

  it("builds the billing name and keeps only full international phones", () => {
    expect(wixOrderName({ id: "1", billingInfo: { contactDetails: { firstName: " Ana ", lastName: "Ruiz" } } })).toBe("Ana Ruiz");
    expect(wixOrderName({ id: "1" })).toBeNull();
    expect(wixPhone("+34 600 123 456")).toBe("+34600123456");
    expect(wixPhone("0600123456")).toBeNull();
    expect(wixPhone(null)).toBeNull();
  });
});
