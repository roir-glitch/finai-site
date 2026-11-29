"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Status = "pending" | "approved" | "declined" | "refunded" | "chargeback" | "unknown";

/** Polls the order status written by the Authorize.Net webhook (the only source of truth). */
export function PaymentStatus({ orderRef }: { orderRef: string }) {
  const [status, setStatus] = useState<Status>("pending");
  useEffect(() => {
    let stop = false;
    let tries = 0;
    async function poll() {
      tries++;
      try {
        const r = await fetch(`/api/orders/status/?ref=${orderRef}`, { cache: "no-store" });
        const j = (await r.json()) as { status: Status };
        if (!stop) setStatus(j.status);
        if (j.status !== "pending") return;
      } catch {}
      if (!stop && tries < 40) setTimeout(poll, 3000);
    }
    poll();
    return () => {
      stop = true;
    };
  }, [orderRef]);

  if (status === "approved")
    return (
      <div className="mt-6">
        <p className="lead">Your payment was approved. Your courses are ready, and your invoice is on its way by email.</p>
        <Link href="/account/login/" className="btn btn-primary btn-lg mt-8">Go to my courses</Link>
      </div>
    );
  if (status === "declined")
    return <p className="lead mt-6">The payment was not approved. No money was taken. Please go back and try again.</p>;
  return (
    <p className="lead mt-6" aria-live="polite">
      We are confirming your payment with the bank. This usually takes a few seconds… Order {orderRef}.
    </p>
  );
}
