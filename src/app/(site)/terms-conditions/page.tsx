import type { Metadata } from "next";
import { LegalPageView } from "@/components/LegalPageView";
import { termsPage } from "@/content/pages";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return <LegalPageView page={termsPage} />;
}
