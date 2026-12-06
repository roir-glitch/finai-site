import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { company } from "@/content/site";
import { formatMoney } from "./format";

export interface InvoiceData {
  number: number;
  date: string;
  orderRef: string;
  customerEmail: string;
  customerName: string | null;
  items: string[];
  amountCents: number;
  /** Currency of amountCents (USD for Authorize.Net; the paid currency for Shopify). */
  currency?: string;
  cardLast4: string | null;
  status: string;
}

/** A simple one-page invoice. Seller details are exactly those shown on the live site. */
export async function renderInvoicePdf(d: InvoiceData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]); // A4
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.11, 0.11, 0.12), muted = rgb(0.43, 0.43, 0.45);
  let y = 780;
  // Standard PDF fonts only cover Western characters: replace anything else (e.g. a Hebrew name) with "?".
  const safe = (t: string) => [...t].map((ch) => { try { reg.encodeText(ch); return ch; } catch { return "?"; } }).join("");
  const text = (t: string, x: number, size = 11, f = reg, c = ink) => page.drawText(safe(t), { x, y, size, font: f, color: c });

  text("FINAI.", 50, 22, bold); text(`Invoice #${d.number}`, 380, 16, bold); y -= 22;
  text(company.legalName, 50, 10, reg, muted); text(`Date: ${d.date}`, 380, 10, reg, muted); y -= 14;
  text(company.addressLine1, 50, 10, reg, muted); text(`Order: ${d.orderRef}`, 380, 10, reg, muted); y -= 14;
  text(company.addressLine2, 50, 10, reg, muted); text(`Status: ${d.status}`, 380, 10, reg, muted); y -= 14;
  text(`Company No. ${company.companyNumber}`, 50, 10, reg, muted); y -= 14;
  text(company.email, 50, 10, reg, muted); y -= 40;

  text("Billed to", 50, 10, bold, muted); y -= 16;
  if (d.customerName) { text(d.customerName, 50); y -= 15; }
  text(d.customerEmail, 50); y -= 40;

  text("Description", 50, 10, bold, muted); text("Amount (USD)", 460, 10, bold, muted); y -= 8;
  page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.5, color: muted }); y -= 18;
  for (const [i, item] of d.items.entries()) {
    text(item.length > 70 ? `${item.slice(0, 67)}…` : item, 50);
    if (i === 0) text(formatMoney(d.amountCents, d.currency ?? "USD"), 460);
    y -= 16;
  }
  y -= 8; page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.5, color: muted }); y -= 22;
  text("Total", 380, 12, bold); text(formatMoney(d.amountCents, d.currency ?? "USD"), 460, 12, bold); y -= 30;
  if (d.cardLast4) { text(`Paid by card ending ${d.cardLast4}`, 50, 10, reg, muted); y -= 14; }
  text("180-day money-back guarantee. Questions: " + company.email, 50, 9, reg, muted);
  return pdf.save();
}
