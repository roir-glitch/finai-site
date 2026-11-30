import type { Metadata } from "next";
import { ReturnView } from "@/components/checkout/ReturnView";

export const metadata: Metadata = { title: "Payment cancelled" };

export default async function CancelledPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  return <ReturnView orderRef={ref} cancelled />;
}
