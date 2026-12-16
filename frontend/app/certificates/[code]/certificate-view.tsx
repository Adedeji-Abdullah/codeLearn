"use client";

/**
 * The certificate itself - a STATIC TEMPLATE (pure HTML/CSS in lms.css under
 * "Certificate"). Only three things change per learner: their name, the course
 * title and the date. "Download PDF" uses the browser's print dialog, and the
 * print styles make the certificate fill exactly one landscape A4 page.
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { formatDate } from "@/lib/format";
import { useCertificate } from "@/lib/queries";

export function CertificateView() {
  const { code } = useParams<{ code: string }>();
  const certificate = useCertificate(code);

  return (
    <main className="certificate-page">
      <div className="certificate-toolbar no-print">
        <Link className="ghost-button" href="/certificates">
          <Icon name="back" size={15} /> My certificates
        </Link>
        {certificate.data ? (
          <button type="button" className="primary-button" onClick={() => window.print()}>
            <Icon name="print" size={15} /> Download PDF / Print
          </button>
        ) : null}
      </div>

      {certificate.isPending ? (
        <LoadingState label="Loading certificate..." />
      ) : certificate.isError ? (
        <ErrorState error={certificate.error} />
      ) : (
        <>
          <article className="certificate" aria-label={`Certificate of completion for ${certificate.data.recipientName}`}>
            <div className="certificate-border">
              <header className="certificate-header">
                <span className="certificate-brand">
                  <span className="brand-mark">
                    <Icon name="code" size={20} />
                  </span>
                  AL codelearn<span className="brand-period">.</span>
                </span>
                <span className="certificate-kicker">CERTIFICATE OF COMPLETION</span>
              </header>

              <p className="certificate-lead">This is to certify that</p>
              <h1 className="certificate-name">{certificate.data.recipientName}</h1>
              <p className="certificate-lead">has successfully completed the course</p>
              <h2 className="certificate-course">{certificate.data.courseTitle}</h2>
              <p className="certificate-language">{certificate.data.courseLanguage}</p>

              <footer className="certificate-footer">
                <div>
                  <strong>{formatDate(certificate.data.issuedAt)}</strong>
                  <span>Date issued</span>
                </div>
                <div className="certificate-seal" aria-hidden="true">
                  <Icon name="award" size={34} />
                </div>
                <div>
                  <strong>{certificate.data.code}</strong>
                  <span>Certificate ID</span>
                </div>
              </footer>
            </div>
          </article>
          <p className="certificate-verify no-print">
            <Icon name="shield" size={14} /> Verified certificate. Share this page&apos;s link to prove it.
          </p>
        </>
      )}
    </main>
  );
}
