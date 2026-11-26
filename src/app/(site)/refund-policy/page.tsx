import type { Metadata } from "next";
import { LegalPageView } from "@/components/LegalPageView";
import { refundPage } from "@/content/pages";

export const metadata: Metadata = { title: "Refund Policy" };

export default function RefundPage() {
  return <LegalPageView page={refundPage} />;
}
