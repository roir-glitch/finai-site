import type { Metadata } from "next";
import { LegalPageView } from "@/components/LegalPageView";
import { privacyPage } from "@/content/pages";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return <LegalPageView page={privacyPage} />;
}
