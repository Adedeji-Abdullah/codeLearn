"use client";

/** Every Paystack payment attempt, newest first. */
import { useState } from "react";
import { AdminPage, AdminTabs } from "@/components/admin/admin-guard";
import { Pagination } from "@/components/admin/pagination";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { formatDate, formatPrice } from "@/lib/format";
import { useAdminPayments } from "@/lib/queries";

const statusClass = { success: "status-success", pending: "status-warning", failed: "status-error", abandoned: "status-muted" } as const;

function PaymentsTable() {
  const [page, setPage] = useState(1);
  const payments = useAdminPayments(page);

  if (payments.isPending) return <LoadingState />;
  if (payments.isError) return <ErrorState error={payments.error} />;
  if (payments.data.payments.length === 0) {
    return (
      <EmptyState icon="card" title="No payments yet">
        Payments appear here when learners buy courses.
      </EmptyState>
    );
  }

  return (
    <>
      <div className="table-wrap panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Learner</th>
              <th>Course</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Date</th>
              <th>Reference</th>
            </tr>
          </thead>
          <tbody>
            {payments.data.payments.map((payment) => (
              <tr key={payment.reference}>
                <td>
                  <strong>{payment.learner?.name ?? "Deleted user"}</strong>
                  <small className="table-sub">{payment.learner?.email}</small>
                </td>
                <td>{payment.course}</td>
                <td>{formatPrice(payment.amount)}</td>
                <td>
                  <span className={`status-pill ${statusClass[payment.status]}`}>{payment.status}</span>
                </td>
                <td>{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                <td>
                  <code className="table-code">{payment.reference}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageSize={payments.data.pageSize} total={payments.data.total} onChange={setPage} />
    </>
  );
}

export default function AdminPaymentsPage() {
  return (
    <AdminPage breadcrumb="Payments">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">ADMIN</p>
          <h1>Payments</h1>
          <p className="welcome-subtitle">Verified by Paystack before any access is granted.</p>
        </div>
      </section>
      <AdminTabs active="payments" />
      <PaymentsTable />
    </AdminPage>
  );
}
