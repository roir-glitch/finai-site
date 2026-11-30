import { describe, expect, it } from "vitest";
import { renderInvoicePdf } from "./invoice-pdf";

describe("renderInvoicePdf", () => {
  it("produces a PDF", async () => {
    const pdf = await renderInvoicePdf({
      number: 1001, date: "2026-11-30", orderRef: "ABCDEF0123456789", customerEmail: "a@b.co", customerName: "אפיק Test",
      items: ["Bundle – 3 courses", "  • AI Automation Playbook"], amountCents: 25000, cardLast4: "1111", status: "approved",
    });
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(1000);
  });
});
