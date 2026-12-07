import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import {
  AccountDraftSummaryCard,
  AccountReceiptCard,
  RelatedProtectedDraftLinks,
} from "./applicant-draft-summary";
import { accountCookie, accountPresets } from "./config";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";

const noticeMessages: Record<string, string> = {
  submitted: "Sample application submitted (Demo). Save or reopen this receipt from your applicant workspace.",
  "already-submitted":
    "This sample application was already submitted. Returning your single confirmation receipt without creating a duplicate.",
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
  const preset = accountPresets[account.presetId];
  const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected applicant workspace · Submitted receipt</p>
          <h1>Sample application receipt</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      {noticeText && (
        <div className="status-banner" role="status">
          {noticeText}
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
