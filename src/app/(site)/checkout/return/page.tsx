import type { Metadata } from "next";
import { PaymentStatus } from "@/components/checkout/PaymentStatus";

export const metadata: Metadata = { title: "Payment" };

type Search = { ref?: string; cancelled?: string };

export default async function ReturnPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const ref = typeof sp.ref === "string" && /^[A-F0-9]{16}$/.test(sp.ref) ? sp.ref : null;
  return (
    <section className="mx-auto max-w-[680px] px-6 pt-20 pb-8">
      <h1 className="h-section">{sp.cancelled ? "Payment cancelled." : "Thank you."}</h1>
      {sp.cancelled || !ref ? (
        <p className="lead mt-6">No payment was taken. You can go back and try again whenever you like.</p>
      ) : (
        <PaymentStatus orderRef={ref} />
      )}
    </section>
  );
}
