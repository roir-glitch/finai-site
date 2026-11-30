import type { Metadata } from "next";
import { ReturnView } from "@/components/checkout/ReturnView";

export const metadata: Metadata = { title: "Payment" };

type Search = { ref?: string; cancelled?: string };

// Older links used a query string. New orders return to /checkout/paid/<ref>/.
export default async function ReturnPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  return <ReturnView orderRef={sp.ref} cancelled={Boolean(sp.cancelled)} />;
}
