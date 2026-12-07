import Link from "next/link";

export default function ReceiptForbidden() {
  return (
    <div className="container narrow page stack">
      <p className="eyebrow">HTTP 403 · Access denied</p>
      <h1>Access denied</h1>
      <div className="alert-banner" role="alert">
        Only the signed-in applicant owner of a submitted sample application can view its receipt.
      </div>
      <section className="card stack">
        <p>
          Confirmation receipts are bound on the server to the submitting applicant account inside{" "}
          <code>hb_account_session</code>. Landlord accounts and other applicant accounts cannot open
          another applicant&apos;s receipt.
        </p>
        <div className="actions">
          <Link className="button" href="/workspace/applicant">
            Open applicant workspace
          </Link>
          <Link className="button secondary" href="/account">
            Open your sandbox account
          </Link>
        </div>
      </section>
    </div>
  );
}
