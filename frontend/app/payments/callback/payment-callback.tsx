"use client";

/**
 * Paystack sends the learner back here after paying: /payments/callback?reference=...
 * We ask OUR backend to verify the payment with Paystack (the browser is never
 * trusted to say "I paid"), then send them to their new course.
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { api } from "@/lib/api";

interface VerifyResult {
  status: "success" | "pending" | "failed" | "abandoned";
  courseSlug: string | null;
  reference: string;
}

export function PaymentCallback() {
  const reference = useSearchParams().get("reference") ?? "";
  const queryClient = useQueryClient();

  const verification = useQuery({
    queryKey: ["payment", reference],
    queryFn: () => api<VerifyResult>(`/payments/verify/${encodeURIComponent(reference)}`),
    enabled: Boolean(reference),
    retry: false,
    // Bank transfers can take a moment - check again every 5s while "pending".
    refetchInterval: (query) => (query.state.data?.status === "pending" ? 5000 : false),
  });

  useEffect(() => {
    if (verification.data?.status === "success") {
      // Refresh everything that depends on what the learner owns.
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["course"] });
    }
  }, [verification.data?.status, queryClient]);

  const data = verification.data;

  return (
    <main className="studio-page">
      <div className="studio-content narrow">
        {!reference ? (
          <ErrorState error={new Error("No payment reference was provided.")} />
        ) : verification.isPending || data?.status === "pending" ? (
          <LoadingState label="Confirming your payment with Paystack..." />
        ) : verification.isError ? (
          <ErrorState error={verification.error} />
        ) : data?.status === "success" ? (
          <div className="state-card">
            <span className="state-icon state-icon-success">
              <Icon name="check" size={22} />
            </span>
            <h2>Payment successful 🎉</h2>
            <p>You now have lifetime access to the course. Happy learning!</p>
            <Link className="primary-button" href={data.courseSlug ? `/courses/${data.courseSlug}` : "/my-courses"}>
              Start learning <Icon name="arrow" size={15} />
            </Link>
          </div>
        ) : (
          <div className="state-card" role="alert">
            <span className="state-icon state-icon-error">
              <Icon name="x" size={22} />
            </span>
            <h2>Payment not completed</h2>
            <p>
              Your payment was {data?.status}. If money left your account, contact support with reference{" "}
              <code>{reference}</code>.
            </p>
            <Link className="primary-button" href={data?.courseSlug ? `/courses/${data.courseSlug}` : "/courses"}>
              Try again
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
