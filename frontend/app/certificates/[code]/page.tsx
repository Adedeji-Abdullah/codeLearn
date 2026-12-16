import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { CertificateView } from "./certificate-view";

/**
 * Public certificate page: anyone with the link (e.g. an employer) can open it
 * to check the certificate is real.
 */
export default function CertificatePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CertificateView />
    </Suspense>
  );
}
