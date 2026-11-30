import { PaymentStatus } from "@/components/checkout/PaymentStatus";

/** What the customer sees when Authorize.Net sends them back to us. */
export function ReturnView({ orderRef: rawRef, cancelled }: { orderRef: string | undefined; cancelled: boolean }) {
  const ref = typeof rawRef === "string" && /^[A-F0-9]{16}$/.test(rawRef) ? rawRef : null;
  return (
    <section className="mx-auto max-w-[680px] px-6 pt-20 pb-8">
      <h1 className="h-section">{cancelled ? "Payment cancelled." : "Thank you."}</h1>
      {cancelled || !ref ? (
        <p className="lead mt-6">No payment was taken. You can go back and try again whenever you like.</p>
      ) : (
        <PaymentStatus orderRef={ref} />
      )}
    </section>
  );
}
