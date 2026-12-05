import Link from "next/link";

export default function WorkspaceForbidden() {
  return (
    <div className="container narrow page stack">
      <p className="eyebrow">HTTP 403 · Access denied</p>
      <h1>Access denied</h1>
      <div className="alert-banner" role="alert">
        Your signed-in sandbox account does not have the required role for this protected workspace.
      </div>
      <section className="card stack">
        <p>
          Protected role workspaces derive permissions on the server from your active{" "}
          <code>hb_account_session</code>. Use the workspace that matches your signed-in account role, sign out to
          enrol or return with another role, or browse the open synthetic demo portals.
        </p>
        <div className="actions">
          <Link className="button" href="/account">
            Open your sandbox account
          </Link>
          <Link className="button secondary" href="/demo-portals">
            Browse public demo portals
          </Link>
          <Link href="/">Return home</Link>
        </div>
      </section>
    </div>
  );
}
