import Link from "next/link";

export default function LandlordRequestsForbidden() {
  return (
    <div className="container narrow page stack">
      <p className="eyebrow">HTTP 403 · Access denied</p>
      <h1>Access denied</h1>
      <div className="alert-banner" role="alert">
        Only the linked sandbox landlord account can view or respond to this verification request.
      </div>
      <section className="card stack">
        <p>
          Landlord verification requests are scoped on the server to your signed-in landlord
          account inside <code>hb_account_session</code>. Applicant accounts and other landlord
          accounts cannot view or respond to another landlord&apos;s linked requests.
        </p>
        <div className="actions">
          <Link className="button" href="/workspace/landlord/requests">
            View your landlord requests
          </Link>
          <Link className="button secondary" href="/workspace/landlord">
            Open landlord workspace
          </Link>
        </div>
      </section>
    </div>
  );
}
