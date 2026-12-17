import Link from "next/link";
import { agencies, draftCompletion } from "@/features/drafts/config";
import { draftMessages } from "@/features/drafts/messages";
import { getProgramById } from "@/lib/programs";
import { signOutAccount } from "./actions";
import {
  landlordResponseNotePresets,
  resolveDisplaySampleDocuments,
  sampleDraftDocumentCatalog,
  type SampleDraftDocumentsCatalog,
  type SandboxAccount,
} from "./config";
import type {
  AccountApplicationDraft,
  LandlordVerificationRequest,
} from "./store";

const copy = draftMessages["en-US"];

function formatCurrencyUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

export function missingDraftFieldLabels(draft: AccountApplicationDraft): string[] {
  const missing: string[] = [];
  if (draft.months === null) missing.push(copy.months);
  if (draft.reason === null) missing.push(copy.reason);
  if (draft.householdSize === null) missing.push(copy.householdSize);
  if (draft.incomeBand === null) missing.push(copy.incomeBand);
  if (draft.rentArrears === null || draft.rentArrears <= 0) missing.push(copy.rentArrears);
  if (draft.applicantPreset === null) missing.push(copy.applicantPreset);
  if (draft.landlordPreset === null) missing.push(copy.landlordPreset);
  return missing;
}

export function AccountDraftSummaryCard({
  account,
  draft,
  completionPercent,
  showSteps = false,
  sampleCatalog = sampleDraftDocumentCatalog,
}: {
  account: SandboxAccount;
  draft: AccountApplicationDraft;
  completionPercent: number;
  showSteps?: boolean;
  sampleCatalog?: SampleDraftDocumentsCatalog;
}) {
  const policy = agencies[draft.agency];
  const program = getProgramById(draft.agency);
  const steps = draftCompletion(draft).steps;
  const displayedDocuments = resolveDisplaySampleDocuments(draft, sampleCatalog);
  const hasUnrecoverableSnapshot = displayedDocuments.some((doc) => doc.unrecoverable);

  return (
    <section className="card stack" aria-labelledby="account-draft-summary-card-heading">
      <div className="split">
        <div>
          <h2 id="account-draft-summary-card-heading">
            {program?.name ?? policy.name} — Read-only summary
          </h2>
          <p className="field-hint">
            {policy.name} · Up to {policy.maxMonths} months of sample rent ·{" "}
            {program?.maxAwardSummary ?? "Synthetic award limit"}
          </p>
        </div>
        <span
          className={`badge ${draft.status === "submitted" ? "status-open" : "status-limited"}`}
          data-testid="account-draft-status-badge"
        >
          {draft.status === "submitted" ? "Submitted (Demo)" : `Draft · ${completionPercent}%`}
        </span>
      </div>

      <progress
        value={completionPercent}
        max={100}
        aria-label="Protected applicant application progress"
      />

      {showSteps && (
        <ul className="rows" aria-label="Protected draft review steps">
          {steps.map((step) => (
            <li key={step.id}>
              <span>{copy[`step-${step.id}`]}</span>
              <span
                className={`badge ${step.done ? "status-open" : "status-limited"}`}
                data-testid={`account-draft-step-${step.id}`}
              >
                {step.done ? copy.stepDone : copy.stepPending}
              </span>
            </li>
          ))}
        </ul>
      )}

      <dl className="meta-list">
        <div>
          <dt>Server-generated account ID</dt>
          <dd>
            <code>{account.id}</code>
          </dd>
        </div>
        <div>
          <dt>Scoped fictional agency</dt>
          <dd data-testid="summary-draft-agency">{policy.name}</dd>
        </div>
        <div>
          <dt>Draft reference</dt>
          <dd>
            <code data-testid="summary-draft-id">{draft.id}</code> · <code>v{draft.revision}</code>
          </dd>
        </div>
        <div>
          <dt>{copy.months}</dt>
          <dd data-testid="summary-draft-months">
            {draft.months !== null ? String(draft.months) : "Not provided"}
          </dd>
        </div>
        <div>
          <dt>{copy.reason}</dt>
          <dd data-testid="summary-draft-reason">
            {draft.reason && (draft.reason === "lost-income" || draft.reason === "unexpected-expense")
              ? copy[draft.reason]
              : "Not provided"}
          </dd>
        </div>
        <div>
          <dt>{copy.householdSize}</dt>
          <dd data-testid="summary-draft-household-size">
            {draft.householdSize !== null ? String(draft.householdSize) : "Not provided"}
          </dd>
        </div>
        <div>
          <dt>{copy.incomeBand}</dt>
          <dd data-testid="summary-draft-income-band">
            {draft.incomeBand ? copy[draft.incomeBand] : "Not provided"}
          </dd>
        </div>
        <div>
          <dt>{copy.rentArrears}</dt>
          <dd data-testid="summary-draft-rent-arrears">
            {draft.rentArrears !== null ? formatCurrencyUsd(draft.rentArrears) : "Not provided"}
          </dd>
        </div>
        <div>
          <dt>{copy.applicantPreset}</dt>
          <dd data-testid="summary-draft-applicant-preset">
            {draft.applicantPreset ? copy[draft.applicantPreset] : "Not provided"}
          </dd>
        </div>
        <div>
          <dt>{copy.landlordPreset}</dt>
          <dd data-testid="summary-draft-landlord-preset">
            {draft.landlordPreset ? copy[draft.landlordPreset] : "Not provided"}
          </dd>
        </div>
        <div>
          <dt>Synthetic sample declaration</dt>
          <dd data-testid="summary-draft-declaration">
            {draft.declaration ? "Confirmed (Synthetic prototype)" : "Not yet confirmed"}
          </dd>
        </div>
      </dl>

      <div className="stack" data-testid="summary-draft-documents">
        <h3>Optional supporting documents (Sample fixtures)</h3>
        {hasUnrecoverableSnapshot && (
          <p className="field-hint" data-testid="summary-draft-documents-unrecoverable">
            Some historical sample document labels from a pre-snapshot submission could not be
            recovered after a fixture catalogue change.
          </p>
        )}
        {displayedDocuments.length === 0 ? (
          <p className="field-hint">
            None attached (optional sample documents; no file upload occurred).
          </p>
        ) : (
          <ul className="rows" aria-label="Attached sample supporting documents">
            {displayedDocuments.map((doc) => (
              <li key={doc.id} data-testid={`summary-draft-document-${doc.id}`}>
                <span>
                  <strong>{doc.title}</strong> · {doc.requirement}
                </span>
                <span className="badge status-open">
                  {doc.unrecoverable ? "Unrecoverable fixture" : "Sample fixture"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function AccountReceiptCard({
  account,
  receipt,
}: {
  account: SandboxAccount;
  receipt: AccountApplicationDraft;
}) {
  const policy = agencies[receipt.agency];
  const program = getProgramById(receipt.agency);

  return (
    <section className="card stack" aria-labelledby="account-receipt-heading">
      <div className="split">
        <div>
          <p className="eyebrow">Owner-only confirmation receipt</p>
          <h2 id="account-receipt-heading">{copy.confirmationHeading}</h2>
        </div>
        <span className="badge status-open">Read-only receipt</span>
      </div>

      <div className="notice-banner" role="note">
        <strong>Simulated submission only:</strong> {copy.confirmationNote} You can share sample lease
        and past-due rent details with a sandbox landlord, who can confirm them or flag a discrepancy.
        The response is recorded separately from this receipt. Real document uploads are outside this prototype.
      </div>

      <dl className="meta-list">
        <div>
          <dt>{copy.confirmationCode}</dt>
          <dd>
            <code data-testid="account-receipt-code">{receipt.confirmationCode}</code>
          </dd>
        </div>
        <div>
          <dt>{copy.submittedAt} (UTC)</dt>
          <dd>
            <code data-testid="account-receipt-submitted-at">{receipt.submittedAt}</code>
          </dd>
        </div>
        <div>
          <dt>Draft reference</dt>
          <dd>
            <code data-testid="account-receipt-draft-id">{receipt.id}</code>
          </dd>
        </div>
        <div>
          <dt>Owner applicant account ID</dt>
          <dd>
            <code data-testid="account-receipt-account-id">{account.id}</code>
          </dd>
        </div>
        <div>
          <dt>Scoped fictional agency &amp; programme</dt>
          <dd data-testid="account-receipt-agency">
            {program?.name ?? policy.name} ({policy.name})
          </dd>
        </div>
        <div>
          <dt>Recorded revision</dt>
          <dd>
            <code data-testid="account-receipt-revision">v{receipt.revision}</code>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function describeApplicantLandlordStatus(
  request: LandlordVerificationRequest | null,
  history: readonly LandlordVerificationRequest[]
): {
  label: string;
  badgeClass: string;
  hasResponded: boolean;
  isDiscrepancy: boolean;
  noteLabel: string | null;
} {
  if (request) {
    if (request.status === "confirmed") {
      return {
        label: "Confirmed by landlord",
        badgeClass: "status-open",
        hasResponded: true,
        isDiscrepancy: false,
        noteLabel: landlordResponseNotePresets[request.landlordNotePreset].label,
      };
    }
    if (request.status === "discrepancy") {
      return {
        label: "Discrepancy flagged by landlord",
        badgeClass: "status-closed",
        hasResponded: true,
        isDiscrepancy: true,
        noteLabel: landlordResponseNotePresets[request.landlordNotePreset].label,
      };
    }
    return {
      label: "Pending landlord review",
      badgeClass: "status-limited",
      hasResponded: false,
      isDiscrepancy: false,
      noteLabel: null,
    };
  }
  const hasWithdrawn = history.some((item) => item.status === "withdrawn");
  return {
    label: hasWithdrawn ? "Withdrawn (ready to resend)" : "Not shared with landlord",
    badgeClass: "status-waitlist",
    hasResponded: false,
    isDiscrepancy: false,
    noteLabel: null,
  };
}

export function ApplicantLandlordStatusCard({
  draftId,
  request,
  history,
  testIdPrefix,
}: {
  draftId: string;
  request: LandlordVerificationRequest | null;
  history: readonly LandlordVerificationRequest[];
  testIdPrefix: string;
}) {
  const summary = describeApplicantLandlordStatus(request, history);

  return (
    <section
      className="card stack"
      aria-labelledby={`${testIdPrefix}-landlord-status-heading`}
    >
      <div className="split">
        <h2 id={`${testIdPrefix}-landlord-status-heading`}>Landlord verification response</h2>
        <span
          className={`badge ${summary.badgeClass}`}
          data-testid={`${testIdPrefix}-landlord-request-status`}
        >
          {summary.label}
        </span>
      </div>
      <p className="field-hint">
        {summary.hasResponded
          ? `Landlord note: ${summary.noteLabel}`
          : request
            ? "Waiting for the linked sandbox landlord to confirm lease and arrears details or flag a discrepancy."
            : "Your submitted receipt is ready. Open the confirmation receipt to share lease and arrears details with a sandbox landlord."}
      </p>
      <div className="actions">
        <Link className="button" href={`/workspace/applicant/draft/receipt?id=${draftId}`}>
          {summary.hasResponded ? "View landlord response & receipt" : "Open receipt & landlord sharing"}
        </Link>
      </div>
    </section>
  );
}

export function RelatedProtectedDraftLinks({
  sessionId,
  returnTo,
}: {
  sessionId: string;
  returnTo:
    | "/workspace/applicant/draft"
    | "/workspace/applicant/draft/review"
    | "/workspace/applicant/draft/receipt";
}) {
  return (
    <section className="card stack">
      <h2>Related pages (kept separate)</h2>
      <div className="actions">
        <Link className="button secondary" href="/workspace/applicant/profile">
          Synthetic applicant profile
        </Link>
        <Link className="button secondary" href="/eligibility">
          Check preliminary eligibility
        </Link>
        <Link className="button secondary" href="/applicant/new-application">
          Open anonymous draft workspace
        </Link>
        <form action={signOutAccount}>
          <input type="hidden" name="sessionId" value={sessionId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <button className="button secondary" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </section>
  );
}
