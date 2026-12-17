import type { Metadata } from "next";
import { LegalPage } from "@/components/iris/legal-page";
import { legalTitle } from "@/components/iris/legal";

export const metadata: Metadata = { title: `${legalTitle("privacy")}: Iris` };

export default function PrivacyPage() {
  return <LegalPage id="privacy" />;
}
