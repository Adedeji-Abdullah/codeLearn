"use client";

/** List of the learner's certificates. */
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Icon } from "@/components/ui/icon";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { formatDate } from "@/lib/format";
import { languageStyle } from "@/lib/languages";
import { useMyCertificates } from "@/lib/queries";

export default function CertificatesPage() {
  const certificates = useMyCertificates();

  return (
    <AppShell breadcrumb="Certificates">
      <div className="page-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">ACHIEVEMENTS</p>
            <h1>Your certificates</h1>
            <p className="welcome-subtitle">Finish every lesson in a course to earn its certificate.</p>
          </div>
        </section>

        {certificates.isPending ? (
          <LoadingState />
        ) : certificates.isError ? (
          <ErrorState error={certificates.error} />
        ) : certificates.data.length === 0 ? (
          <EmptyState
            icon="award"
            title="No certificates yet"
            action={
              <Link className="primary-button" href="/my-courses">
                Continue learning <Icon name="arrow" size={15} />
              </Link>
            }
          >
            Complete a course and your certificate will appear here.
          </EmptyState>
        ) : (
          <div className="course-grid catalog-grid">
            {certificates.data.map((certificate) => {
              const style = languageStyle(certificate.courseLanguage);
              return (
                <article key={certificate.code} className={`course-card ${style.accent}`}>
                  <div className="course-card-top">
                    <span className="course-symbol">
                      <Icon name="award" size={16} />
                    </span>
                    <span className="price-pill">{certificate.code}</span>
                  </div>
                  <span className="course-category">ISSUED {formatDate(certificate.issuedAt).toUpperCase()}</span>
                  <h3>
                    <Link className="stretched-link" href={`/certificates/${certificate.code}`}>
                      {certificate.courseTitle}
                    </Link>
                  </h3>
                  <span className="text-link">
                    View &amp; download <Icon name="arrow" size={13} />
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
