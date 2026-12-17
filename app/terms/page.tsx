import type { Metadata } from "next";
import { LegalPage } from "@/components/iris/legal-page";
import { legalTitle } from "@/components/iris/legal";

export const metadata: Metadata = { title: `${legalTitle("terms")}: Iris` };

export default function TermsPage() {
  return <LegalPage id="terms" />;
}
