"use client";

import LegalDocumentView from "@/components/LegalDocumentView";

export default function TermsOfService() {
  return (
    <LegalDocumentView
      fieldKey="terms_of_service"
      eyebrow="Legal & Compliance"
      title="Terms of Service"
      subtitle="Please review the terms governing access to VIROS enterprise products, AMC services, software portals, and digital platforms."
    />
  );
}
