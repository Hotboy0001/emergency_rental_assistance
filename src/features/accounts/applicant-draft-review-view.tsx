import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { agencies } from "@/features/drafts/config";
import { draftMessages } from "@/features/drafts/messages";
import { submitApplicantAccountDraft } from "./actions";
import {
  AccountDraftSummaryCard,
  AccountReceiptCard,
  ApplicantLandlordStatusCard,
  missingDraftFieldLabels,
  RelatedProtectedDraftLinks,
} from "./applicant-draft-summary";
import { accountCookie, accountPresets } from "./config";
import { readProofbenchStatus } from "./proofbench";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";

const copy = draftMessages["en-US"];

const noticeMessages: Record<string, string> = {
  incomplete:
    "Complete all sample household and rent fields (with positive past-due rent balance) and check the sample declaration box before submitting.",
  conflict:
    "This protected draft changed in another tab or was already updated on the server. Review the latest saved summary below before submitting.",
  invalid: "One or more draft values do not match the selected fictional agency programme rules.",
  "verification-required": "Complete the required verification checks before submitting. Your saved draft is still available.",
  "stale-session":
    "That submission came from an earlier or signed-out session. Your draft and current session were not modified.",
};

const identityStatusLabels: Record<Awaited<ReturnType<typeof readProofbenchStatus>>, string> = {
  not_started: "Not started",
  created: "Ready to start",
  in_progress: "In progress",
  processing: "Processing",
  needs_review: "Awaiting review",
  reviewed: "Reviewed without approval",
  approved: "Approved",
  retry_required: "Retry requested",
  expired: "Expired",
  unavailable: "Proofbench unavailable",
};

export async function ApplicantDraftReviewView({ notice }: { notice?: string }) {
  await requireSandboxRole("applicant");
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const result = await accountStore().getApplicantAccountDraft(token);

  if (!result.ok) {
    if (result.reason === "role") {
      forbidden();
    }
    redirect("/sign-in?reason=signin-required");
  }

  const { account, session, draft, completionPercent } = result;
  const profileResult = await accountStore().getApplicantProfile(token);
  const landlordRequestRes =
    draft?.status === "submitted"
      ? await accountStore().getApplicantLandlordRequest(token, draft.id)
      : undefined;
  const preset = accountPresets[account.presetId];
  const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";
  const missingFields = draft ? missingDraftFieldLabels(draft) : [];
  const identityStatus = draft?.status === "draft" ? await readProofbenchStatus(account.id) : "not_started";
  const phoneRequired = Boolean(draft && agencies[draft.agency].requiresVerifiedPhone);
  const verified = account.emailVerified && identityStatus === "approved" && (!phoneRequired || account.phoneVerified);
  const profileDetailsComplete =
    profileResult.ok &&
    profileResult.progress.steps
      .filter((step) => step.key === "personalInformation" || step.key === "residentialAddress")
      .every((step) => step.complete);

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected applicant workspace · Review &amp; simulated submit</p>
          <h1>Review and submit sample application</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      {noticeText && (
        <div className="alert-banner" role="alert">
          {noticeText}
        </div>
      )}

      <div className="notice-banner" role="note">
        <strong>Synthetic review only:</strong> Review your account-scoped sample values below for{" "}
        <code>{account.id}</code>. Submitting simulates confirmation in local SQLite only; document
        uploads, landlord review, and live agency transmission are deferred, and anonymous{" "}
        <code>hb_draft_session</code> drafts stay separate.
      </div>

      {!draft ? (
        <section className="card stack">
          <h2>No protected draft started yet</h2>
          <p className="field-hint">
            Choose a supported fictional programme first before reviewing and simulating submission.
          </p>
          <div className="actions">
            <Link className="button" href="/workspace/applicant/draft">
              Choose programme &amp; start draft
            </Link>
            <Link className="button secondary" href="/workspace/applicant">
              Back to protected applicant workspace
            </Link>
          </div>
        </section>
      ) : draft.status === "submitted" ? (
        <div className="stack">
          <AccountReceiptCard account={account} receipt={draft} />
          {landlordRequestRes?.ok && (
            <ApplicantLandlordStatusCard
              draftId={draft.id}
              request={landlordRequestRes.request}
              history={landlordRequestRes.history}
              testIdPrefix="submitted-review"
            />
          )}
          <AccountDraftSummaryCard
            account={account}
            draft={draft}
            completionPercent={completionPercent}
            showSteps
          />
          <div className="actions">
            <Link className="button" href={`/workspace/applicant/draft/receipt?id=${draft.id}`}>
              Open confirmation receipt
            </Link>
            <Link className="button secondary" href="/workspace/applicant">
              Back to protected applicant workspace
            </Link>
          </div>
        </div>
      ) : (
        <div className="stack">
          <AccountDraftSummaryCard
            account={account}
            draft={draft}
            completionPercent={completionPercent}
            showSteps
          />

          <section className="card stack" aria-labelledby="submission-verification-heading">
            <h2 id="submission-verification-heading">Verification checklist</h2>
            <p>Complete the required sample checks to submit. You can edit and save this draft while you wait.</p>
            <ul className="rows">
              <li>
                <strong>Applicant details:</strong>{" "}
                {profileDetailsComplete ? (
                  <span data-testid="review-profile-details-status">Complete</span>
                ) : (
                  <>
                    <span data-testid="review-profile-details-status">Not complete</span> ·{" "}
                    <Link href="/workspace/applicant/profile">Complete name, DOB, phone, and address</Link>
                  </>
                )}
              </li>
              <li>
                <strong>Sample email:</strong> {account.emailVerified ? "Verified" : <Link href="/verify-email">Verify sample email</Link>}
              </li>
              <li>
                <strong>Proofbench identity:</strong> {identityStatusLabels[identityStatus]}
                {identityStatus !== "approved" && <> · <Link href="/workspace/applicant/identity">Open identity verification</Link></>}
              </li>
              <li>
                <strong>Sample phone:</strong>{" "}
                {!phoneRequired ? "Optional for this programme" : account.phoneVerified ? "Verified" : <Link href="/verify-phone">Verify sample phone</Link>}
              </li>
            </ul>
            {identityStatus === "unavailable" && <p>Try again when the sandbox verifier is available.</p>}
          </section>

          <section className="card stack" aria-labelledby="declaration-submit-heading">
            <h2 id="declaration-submit-heading">Sample declaration and simulated submission</h2>

            {missingFields.length > 0 && (
              <div className="alert-banner" role="note" data-testid="review-missing-fields">
                Missing or incomplete fields before simulated submission for{" "}
                <strong>{agencies[draft.agency].name}</strong>: {missingFields.join(", ")}.
              </div>
            )}

            <form
              key={`${account.id}:${draft.id}:v${draft.revision}:review`}
              className="stack"
              action={submitApplicantAccountDraft}
            >
              <input type="hidden" name="sessionId" value={session.sessionId} />
              <input type="hidden" name="draftId" value={draft.id} />
              <input type="hidden" name="agency" value={draft.agency} />
              <input type="hidden" name="revision" value={String(draft.revision)} />

              <div className="review-box stack">
                <label className="checkbox-field" htmlFor="acct-draft-declaration">
                  <input
                    id="acct-draft-declaration"
                    name="declaration"
                    type="checkbox"
                    defaultChecked={draft.declaration}
                  />
                  <span>{copy.declaration}</span>
                </label>
              </div>

              <div className="actions">
                <button className="button" type="submit" disabled={!verified}>
                  {copy.submit}
                </button>
                <Link className="button secondary" href="/workspace/applicant/draft">
                  Edit draft details
                </Link>
              </div>
            </form>
          </section>
        </div>
      )}

      <RelatedProtectedDraftLinks
        sessionId={session.sessionId}
        returnTo="/workspace/applicant/draft/review"
      />
    </div>
  );
}
