// FAKE DEMO DATA for the /account UI preview (milestone 1). Not a real customer, order or card.
// Replaced by Supabase data (entitlements, orders, invoices) in a later milestone.

export interface DemoOwnedCourse {
  slug: string;
  source: "From bundle" | "Single purchase";
}

export interface DemoPurchase {
  id: string;
  date: string; // ISO date
  item: string;
  amountCents: number;
  cardLast4: string;
  invoiceNumber: string;
}

export const demoCustomer = {
  name: "Demo Customer",
  email: "demo.customer@example.com",
} as const;

export const demoOwnedCourses: readonly DemoOwnedCourse[] = [
  { slug: "ai-fundamentals-the-complete-guide", source: "From bundle" },
  { slug: "prompt-engineering-mastery", source: "From bundle" },
  { slug: "ai-automation-playbook", source: "From bundle" },
  { slug: "the-ethics-of-artificial-intelligence", source: "Single purchase" },
];

export const demoPurchases: readonly DemoPurchase[] = [
  {
    id: "demo-2",
    date: "2026-03-02",
    item: "The Ethics of Artificial Intelligence (demo)",
    amountCents: 1199,
    cardLast4: "0000",
    invoiceNumber: "DEMO-0002",
  },
  {
    id: "demo-1",
    date: "2026-02-14",
    item: "Starter plan – 3 eBooks (demo)",
    amountCents: 25000,
    cardLast4: "0000",
    invoiceNumber: "DEMO-0001",
  },
];
