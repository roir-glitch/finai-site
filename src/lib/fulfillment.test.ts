import { beforeEach, describe, expect, it, vi } from "vitest";

// A tiny in-memory stand-in for the three tables reverseOrder touches.
const h = vi.hoisted(() => ({
  order: { id: "o1", ref: "REF1", status: "approved", customer_email: "buyer@example.com", amount_cents: 25000 },
  emails: [] as { template: string; to: string; subject: string; status: string }[],
  revoked: 0,
  nextStatus: "sent:1",
}));

vi.mock("./audit", () => ({ audit: vi.fn() }));
vi.mock("./email", () => ({
  sendEmail: vi.fn(async (to: string, template: string, subject: string) => {
    h.emails.push({ to, template, subject, status: h.nextStatus });
  }),
}));
vi.mock("./supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const eq: Record<string, unknown> = {};
      let patch: Record<string, unknown> | null = null;
      const q = {
        select: () => q,
        update: (v: Record<string, unknown>) => ((patch = v), q),
        eq: (k: string, v: unknown) => ((eq[k] = v), q),
        is: () => q,
        not: () => q,
        limit: async () => ({
          data: h.emails.filter((e) => e.template === eq.template && e.subject === eq.subject && !e.status.startsWith("failed")),
        }),
        maybeSingle: async () => ({ data: eq.ref === h.order.ref ? { ...h.order } : null }),
        then: (done: (v: unknown) => unknown) => {
          if (patch && table === "orders") Object.assign(h.order, patch);
          if (patch && table === "entitlements") h.revoked++;
          return Promise.resolve({ data: null, error: null }).then(done);
        },
      };
      return q;
    },
  }),
}));

import { reverseOrder } from "./fulfillment";

const staff = { id: "s1", email: "staff@example.com" };
const toCustomer = () => h.emails.filter((e) => e.template === "refund_confirmation");

beforeEach(() => {
  Object.assign(h, { emails: [], revoked: 0, nextStatus: "sent:1" });
  h.order.status = "approved";
});

describe("reverseOrder: who is told about a refund", () => {
  it("does not email the customer when staff only change the status", async () => {
    await reverseOrder("REF1", "refunded", staff);
    expect(h.order.status).toBe("refunded");
    expect(h.revoked).toBe(1);
    expect(toCustomer()).toHaveLength(0);
    expect(h.emails.map((e) => e.template)).toEqual(["admin_alert"]);
  });

  it("emails the customer when the processor reports that the money went back", async () => {
    await reverseOrder("REF1", "refunded", null, { moneyReturned: true });
    expect(toCustomer()).toEqual([expect.objectContaining({ to: "buyer@example.com", subject: "Refund for order REF1" })]);
  });

  it("emails once when the order was marked by hand first and the refund follows", async () => {
    await reverseOrder("REF1", "refunded", staff);
    await reverseOrder("REF1", "refunded", null, { moneyReturned: true });
    await reverseOrder("REF1", "refunded", null, { moneyReturned: true });
    expect(toCustomer()).toHaveLength(1);
    expect(h.revoked).toBe(1);
  });

  it("tries again after a send that failed", async () => {
    h.nextStatus = "failed:500";
    await reverseOrder("REF1", "refunded", null, { moneyReturned: true });
    h.nextStatus = "sent:2";
    await reverseOrder("REF1", "refunded", null, { moneyReturned: true });
    expect(toCustomer().map((e) => e.status)).toEqual(["failed:500", "sent:2"]);
  });

  it("does not email the customer for a refund event without money, or a chargeback", async () => {
    await reverseOrder("REF1", "refunded", null, { moneyReturned: false });
    await reverseOrder("REF1", "chargeback", staff);
    expect(toCustomer()).toHaveLength(0);
  });
});
