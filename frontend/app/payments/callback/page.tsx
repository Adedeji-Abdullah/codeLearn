import { Suspense } from "react";
import { PageLoading } from "@/components/ui/states";
import { PaymentCallback } from "./payment-callback";

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={<PageLoading label="Confirming your payment..." />}>
      <PaymentCallback />
    </Suspense>
  );
}
