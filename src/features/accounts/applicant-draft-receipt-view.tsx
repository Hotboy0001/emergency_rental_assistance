import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { shareSubmittedDraftWithLandlord } from "./actions";
import {
  AccountDraftSummaryCard,
  AccountReceiptCard,
  RelatedProtectedDraftLinks,
} from "./applicant-draft-summary";
import {
  accountCookie,
  accountPresets,
  landlordResponseNotePresets,
  type LandlordRequestStatus,
} from "./config";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";

const noticeMessages: Record<string, { text: string; alert?: boolean }> = {
  submitted: {
    text: "Sample application submitted (Demo). Save or reopen this receipt from your applicant workspace.",
  },
  "already-submitted": {
    text: "This sample application was already submitted. Returning your single confirmation receipt without creating a duplicate.",
  },
  shared: {
    text: "Shared lease and arrears details with the selected sandbox landlord account. Your submission receipt remains unchanged.",
  },
  "already-shared": {
    text: "A verification request already exists for this submitted application. Showing the existing request below.",
    alert: true,
  },
  "invalid-landlord": {
    text: "That account ID does not match an active sandbox landlord account. Ask the landlord to copy their account ID from /workspace/landlord.",
    alert: true,
  },
  "share-conflict": {
    text: "This application changed before the landlord share request completed. Refresh and try again.",
    alert: true,
  },
  "stale-session": {
    text: "That request came from an earlier or signed-out session. Your receipt and current session were not changed.",
    alert: true,
  },
};

const requestStatusText: Record<LandlordRequestStatus, { label: string; badgeClass: string }> = {
  pending: { label: "Pending landlord review", badgeClass: "status-limited" },
  confirmed: { label: "Confirmed by landlord", badgeClass: "status-open" },
  discrepancy: { label: "Discrepancy flagged by landlord", badgeClass: "status-closed" },
};

export async function ApplicantDraftReceiptView({
  requestedId,
  notice,
}: {
  requestedId?: string;
  notice?: string;
}) {
  await requireSandboxRole("applicant");
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const result = accountStore().getApplicantAccountReceipt(token, requestedId);

  if (!result.ok) {
    if (result.reason === "role" || result.reason === "forbidden") {
      forbidden();
    }
    redirect("/sign-in?reason=signin-required");
  }

  const { account, session, receipt, completionPercent } = result;
  const landlordRequestRes = receipt
    ? accountStore().getApplicantLandlordRequest(token, receipt.id)
    : undefined;
  const landlordRequest = landlordRequestRes?.ok ? landlordRequestRes.request : null;
  const preset = accountPresets[account.presetId];
  const noticeEntry = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : undefined;

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected applicant workspace · Submitted receipt</p>
          <h1>Sample application receipt</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      {noticeEntry && (
        <div
          className={noticeEntry.alert ? "alert-banner" : "status-banner"}
          role={noticeEntry.alert ? "alert" : "status"}
        >
          {noticeEntry.text}
        </div>
      )}

      {!receipt ? (
        <section className="card stack">
          <h2>No submitted sample application for this account yet</h2>
          <p className="field-hint">
            Once you complete and submit your protected synthetic draft, your confirmation code and
            read-only summary will appear here for your signed-in applicant account only.
          </p>
          <div className="actions">
            <Link className="button" href="/workspace/applicant/draft">
              Open protected draft workspace
            </Link>
            <Link className="button secondary" href="/workspace/applicant">
              Back to protected applicant workspace
            </Link>
          </div>
        </section>
      ) : (
        <div className="stack">
          <AccountReceiptCard account={account} receipt={receipt} />
          <AccountDraftSummaryCard
            account={account}
            draft={receipt}
            completionPercent={completionPercent}
            showSteps
          />

          <section className="card stack" aria-labelledby="landlord-sharing-heading">
            <div className="split">
              <div>
                <h2 id="landlord-sharing-heading">
                  Landlord verification request (Separate from receipt)
                </h2>
                <p className="field-hint">
                  Optionally share only your sample lease and arrears details with one specific
                  sandbox landlord account. Income band, household size, hardship reason, and non-lease
                  documents are never shared, and your submission receipt stays immutable.
                </p>
              </div>
              {landlordRequest && (
                <span
                  className={`badge ${requestStatusText[landlordRequest.status].badgeClass}`}
                  data-testid="applicant-landlord-request-status"
                >
                  {requestStatusText[landlordRequest.status].label}
                </span>
              )}
            </div>

            {landlordRequest ? (
              <dl className="meta-list">
                <div>
                  <dt>Request reference</dt>
                  <dd>
                    <code data-testid="applicant-landlord-request-id">{landlordRequest.id}</code> ·{" "}
                    <code data-testid="applicant-landlord-request-revision">
                      v{landlordRequest.revision}
                    </code>
                  </dd>
                </div>
                <div>
                  <dt>Linked sandbox landlord account ID</dt>
                  <dd>
                    <code data-testid="applicant-landlord-account-id">
                      {landlordRequest.landlordAccountId}
                    </code>
                  </dd>
                </div>
                <div>
                  <dt>Landlord response status</dt>
                  <dd data-testid="applicant-landlord-response-label">
                    {requestStatusText[landlordRequest.status].label}
                  </dd>
                </div>
                <div>
                  <dt>Landlord synthetic note</dt>
                  <dd data-testid="applicant-landlord-request-note">
                    {landlordResponseNotePresets[landlordRequest.landlordNotePreset].label}
                  </dd>
                </div>
                <div>
                  <dt>Shared at (UTC)</dt>
                  <dd>
                    <code>{landlordRequest.requestedAt}</code>
                  </dd>
                </div>
                <div>
                  <dt>Responded at (UTC)</dt>
                  <dd data-testid="applicant-landlord-responded-at">
                    {landlordRequest.respondedAt ? (
                      <code>{landlordRequest.respondedAt}</code>
                    ) : (
                      "Awaiting landlord response"
                    )}
                  </dd>
                </div>
              </dl>
            ) : (
              <form className="stack" action={shareSubmittedDraftWithLandlord}>
                <input type="hidden" name="sessionId" value={session.sessionId} />
                <input type="hidden" name="draftId" value={receipt.id} />
                <input type="hidden" name="agency" value={receipt.agency} />
                <div className="draft-field">
                  <label htmlFor="share-landlord-account-id">
                    Target sandbox landlord account ID
                  </label>
                  <input
                    id="share-landlord-account-id"
                    name="landlordAccountId"
                    type="text"
                    required
                    placeholder="Paste landlord account ID from /workspace/landlord"
                  />
                </div>
                <div className="actions">
                  <button className="button" type="submit">
                    Share with sandbox landlord
                  </button>
                </div>
              </form>
            )}
          </section>

          <div className="actions">
            <Link className="button secondary" href="/workspace/applicant">
              Back to protected applicant workspace
            </Link>
            <Link className="button secondary" href="/account">
              Open sandbox account
            </Link>
          </div>
        </div>
      )}

      <RelatedProtectedDraftLinks
        sessionId={session.sessionId}
        returnTo="/workspace/applicant/draft/receipt"
      />
    </div>
  );
}
