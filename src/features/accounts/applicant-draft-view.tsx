import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import {
  agencies,
  applicantPresets,
  incomeBands,
  isAgency,
  landlordPresets,
  type Agency,
} from "@/features/drafts/config";
import { draftMessages } from "@/features/drafts/messages";
import {
  fictionalPrograms,
  getProgramById,
  getSupportedDraftProgramId,
} from "@/lib/programs";
import {
  attachApplicantAccountDocument,
  removeApplicantAccountDocument,
  resetApplicantAccountDraft,
  saveApplicantAccountDraft,
  startApplicantAccountDraft,
} from "./actions";
import {
  AccountDraftSummaryCard,
  AccountReceiptCard,
  ApplicantLandlordStatusCard,
  RelatedProtectedDraftLinks,
} from "./applicant-draft-summary";
import { accountCookie, accountPresets, listSampleDraftDocuments } from "./config";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";

const noticeMessages: Record<string, string> = {
  started: "Protected synthetic draft started for your signed-in applicant account.",
  saved: "Protected synthetic draft saved to SQLite on the server.",
  "doc-attached":
    "Built-in sample document attached to your protected draft. No real file upload occurred.",
  "doc-removed": "Built-in sample document removed from your protected draft.",
  reset: "Protected draft cleared. Choose another supported fictional programme when ready.",
  "already-submitted":
    "This sample application was already submitted and is now read-only. Reopen your confirmation receipt below.",
  conflict:
    "This protected draft changed in another tab or browser window. Your latest server draft was preserved—review the updated values or refresh before saving again.",
  invalid: "Choose sample values or built-in sample documents allowed by the selected fictional agency programme rules.",
  "stale-session":
    "That form came from an earlier or signed-out session. Your protected draft and current session were not changed.",
};

const supportedPrograms = fictionalPrograms.filter(
  (program): program is typeof program & { id: Agency } =>
    program.draftSupported && isAgency(program.id)
);

const copy = draftMessages["en-US"];

export async function ApplicantDraftView({
  notice,
  agency,
}: {
  notice?: string;
  agency?: string;
}) {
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
  const landlordRequestRes =
    draft?.status === "submitted"
      ? await accountStore().getApplicantLandlordRequest(token, draft.id)
      : undefined;
  const preset = accountPresets[account.presetId];
  const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";
  const preselectedAgency = getSupportedDraftProgramId(agency) ?? "harbor";
  const activePolicy = draft ? agencies[draft.agency] : undefined;
  const activeProgram = draft ? getProgramById(draft.agency) : undefined;
  const agencyDocuments = draft ? listSampleDraftDocuments(draft.agency) : [];

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected applicant workspace · Synthetic account draft</p>
          <h1>Protected sample application draft</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      {noticeText && (
        <div
          className={
            notice === "conflict" || notice === "stale-session" || notice === "invalid"
              ? "alert-banner"
              : "status-banner"
          }
          role="status"
        >
          {noticeText}
        </div>
      )}

      <div className="notice-banner" role="note">
        <strong>Synthetic account-scoped draft only:</strong> This protected draft is stored in SQLite
        for your signed-in applicant account (<code>{account.id}</code>) and scoped on the server to
        the chosen fictional agency. Attach optional built-in sample documents below, save your
        draft, and continue to Review &amp; simulated submit (real file uploads and live agency
        services remain deferred). Profile completion and simulated identity scores stay separate
        from programme eligibility, and anonymous browser drafts (<code>hb_draft_session</code>) stay
        separate.
      </div>

      {!draft || !activePolicy || !activeProgram ? (
        <section className="card stack" aria-labelledby="start-protected-draft-heading">
          <h2 id="start-protected-draft-heading">Choose a supported fictional programme</h2>
          <p className="field-hint">
            Only fictional programmes accepting sample drafts can be started. Agency rules (maximum
            months and eligible hardship reasons) are enforced on the server when saving.
          </p>

          <ul className="rows" aria-label="Supported fictional draft programmes">
            {supportedPrograms.map((program) => (
              <li key={program.id}>
                <span>
                  <strong>{program.name}</strong> · {program.agencyName} (up to {program.maxMonths}{" "}
                  months)
                </span>
                <span className="badge status-open">{program.availabilityLabel}</span>
              </li>
            ))}
          </ul>

          <form className="stack" action={startApplicantAccountDraft}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <div className="draft-field">
              <label htmlFor="protected-draft-agency">Supported fictional programme</label>
              <select
                id="protected-draft-agency"
                name="agency"
                defaultValue={preselectedAgency}
              >
                {supportedPrograms.map((program) => (
                  <option key={program.id} value={program.id}>
                    {agencies[program.id].name} (up to {program.maxMonths} mo)
                  </option>
                ))}
              </select>
            </div>
            <div className="actions">
              <button className="button" type="submit">
                Start protected sample draft
              </button>
              <Link className="button secondary" href="/workspace/applicant">
                Back to protected applicant workspace
              </Link>
            </div>
          </form>
        </section>
      ) : draft.status === "submitted" ? (
        <div className="stack">
          <div className="status-banner" role="status">
            <strong>Read-only submitted application:</strong> This synthetic draft was submitted (Demo)
            and is locked for editing. Reopen your confirmation receipt or summary below.
          </div>
          <AccountReceiptCard account={account} receipt={draft} />
          {landlordRequestRes?.ok && (
            <ApplicantLandlordStatusCard
              draftId={draft.id}
              request={landlordRequestRes.request}
              history={landlordRequestRes.history}
              testIdPrefix="submitted-draft"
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
          <section className="card stack" aria-labelledby="account-draft-summary-heading">
            <div className="split">
              <div>
                <h2 id="account-draft-summary-heading">{activeProgram.name}</h2>
                <p className="field-hint">
                  {activeProgram.agencyName} · Up to {activePolicy.maxMonths} months of sample rent ·{" "}
                  {activeProgram.maxAwardSummary}
                </p>
              </div>
              <strong aria-live="polite" data-testid="account-draft-percent">
                {completionPercent}%
              </strong>
            </div>

            <progress
              value={completionPercent}
              max={100}
              aria-label="Protected applicant draft progress"
            />

            <dl className="meta-list">
              <div>
                <dt>Server-generated account ID</dt>
                <dd>
                  <code>{account.id}</code>
                </dd>
              </div>
              <div>
                <dt>Scoped fictional agency</dt>
                <dd data-testid="account-draft-agency">{activePolicy.name}</dd>
              </div>
              <div>
                <dt>Draft reference</dt>
                <dd>
                  <code data-testid="account-draft-id">{draft.id}</code>
                </dd>
              </div>
              <div>
                <dt>Saved revision</dt>
                <dd>
                  <code data-testid="account-draft-revision">v{draft.revision}</code>
                </dd>
              </div>
              <div>
                <dt>Last saved (UTC)</dt>
                <dd>
                  <code data-testid="account-draft-updated">{draft.updatedAt}</code>
                </dd>
              </div>
            </dl>

            <form action={resetApplicantAccountDraft}>
              <input type="hidden" name="sessionId" value={session.sessionId} />
              <input type="hidden" name="draftId" value={draft.id} />
              <input type="hidden" name="agency" value={draft.agency} />
              <input type="hidden" name="revision" value={String(draft.revision)} />
              <button className="button secondary compact" type="submit">
                Start over / switch programme
              </button>
            </form>
          </section>

          <section className="card stack" aria-labelledby="account-draft-form-heading">
            <h2 id="account-draft-form-heading">Sample household and rent details</h2>
            <p className="field-hint">
              Save synthetic details for this fictional agency. Sign out and return with your sandbox
              return key to resume this exact draft at any time, or continue to Review &amp; simulated
              submit once ready (real file uploads and live transmission remain deferred).
            </p>

            <form
              key={`${account.id}:${draft.id}:v${draft.revision}:${draft.updatedAt}`}
              className="stack"
              action={saveApplicantAccountDraft}
            >
              <input type="hidden" name="sessionId" value={session.sessionId} />
              <input type="hidden" name="draftId" value={draft.id} />
              <input type="hidden" name="agency" value={draft.agency} />
              <input type="hidden" name="revision" value={String(draft.revision)} />

              <div className="filter-grid">
                <div className="draft-field">
                  <label htmlFor="acct-draft-months">{copy.months}</label>
                  <select
                    id="acct-draft-months"
                    name="months"
                    defaultValue={draft.months ?? ""}
                  >
                    <option value="">{copy.unset}</option>
                    {Array.from({ length: activePolicy.maxMonths }, (_, index) => (
                      <option key={index} value={index + 1}>
                        {index + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="draft-field">
                  <label htmlFor="acct-draft-reason">{copy.reason}</label>
                  <select
                    id="acct-draft-reason"
                    name="reason"
                    defaultValue={draft.reason ?? ""}
                  >
                    <option value="">{copy.unset}</option>
                    {activePolicy.reasons.map((reason) => (
                      <option key={reason} value={reason}>
                        {copy[reason]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="draft-field">
                  <label htmlFor="acct-draft-household-size">{copy.householdSize}</label>
                  <select
                    id="acct-draft-household-size"
                    name="householdSize"
                    defaultValue={draft.householdSize ?? ""}
                  >
                    <option value="">{copy.unset}</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="draft-field">
                  <label htmlFor="acct-draft-income-band">{copy.incomeBand}</label>
                  <select
                    id="acct-draft-income-band"
                    name="incomeBand"
                    defaultValue={draft.incomeBand ?? ""}
                  >
                    <option value="">{copy.unset}</option>
                    {incomeBands.map((band) => (
                      <option key={band} value={band}>
                        {copy[band]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="draft-field">
                  <label htmlFor="acct-draft-rent-arrears">
                    Sample past-due rent balance (USD, 0–25,000)
                  </label>
                  <input
                    id="acct-draft-rent-arrears"
                    name="rentArrears"
                    type="number"
                    min={0}
                    max={25000}
                    step={1}
                    inputMode="numeric"
                    defaultValue={draft.rentArrears ?? ""}
                  />
                </div>

                <div className="draft-field">
                  <label htmlFor="acct-draft-applicant-preset">{copy.applicantPreset}</label>
                  <select
                    id="acct-draft-applicant-preset"
                    name="applicantPreset"
                    defaultValue={draft.applicantPreset ?? ""}
                  >
                    <option value="">{copy.unset}</option>
                    {applicantPresets.map((id) => (
                      <option key={id} value={id}>
                        {copy[id]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="draft-field">
                  <label htmlFor="acct-draft-landlord-preset">{copy.landlordPreset}</label>
                  <select
                    id="acct-draft-landlord-preset"
                    name="landlordPreset"
                    defaultValue={draft.landlordPreset ?? ""}
                  >
                    <option value="">{copy.unset}</option>
                    {landlordPresets.map((id) => (
                      <option key={id} value={id}>
                        {copy[id]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="actions">
                <button className="button" type="submit">
                  Save protected draft
                </button>
                <Link className="button secondary" href="/workspace/applicant/draft/review">
                  Review &amp; simulated submit
                </Link>
                <Link className="button secondary" href="/workspace/applicant">
                  Back to protected applicant workspace
                </Link>
              </div>
            </form>
          </section>

          <section className="card stack" aria-labelledby="supporting-documents-heading">
            <div className="split">
              <div>
                <h2 id="supporting-documents-heading">
                  Supporting-document checklist ({activePolicy.name} requirements)
                </h2>
                <p className="field-hint">
                  Review the programme&apos;s fictional document requirements below and attach or remove
                  built-in sample documents (optional for this milestone; no file uploads or real
                  documents are accepted).
                </p>
              </div>
              <span className="badge status-limited" data-testid="account-draft-doc-count">
                {draft.attachedDocuments.length} / {agencyDocuments.length} attached
              </span>
            </div>

            <div className="notice-banner" role="note">
              <strong>Synthetic fixtures only:</strong> Attached sample documents represent{" "}
              {activeProgram.name} requirements locally in SQLite so you can test review and receipt
              summaries. Drafts remain submittable with zero or more sample attachments.
            </div>

            <ul className="rows" aria-label="Supporting document requirements checklist">
              {agencyDocuments.map((doc) => {
                const isAttached = (draft.attachedDocuments as readonly string[]).includes(doc.id);
                return (
                  <li key={doc.id} data-testid={`draft-doc-row-${doc.id}`}>
                    <div className="stack">
                      <strong>{doc.requirement}</strong>
                      <span>
                        {doc.title} · <small>{doc.fixtureNote}</small>
                      </span>
                    </div>
                    <div className="actions">
                      <span
                        className={`badge ${isAttached ? "status-open" : "status-limited"}`}
                        data-testid={`draft-doc-status-${doc.id}`}
                      >
                        {isAttached ? "Attached (Sample fixture)" : "Optional · Not attached"}
                      </span>
                      <form
                        key={`${account.id}:${draft.id}:v${draft.revision}:${doc.id}:${isAttached ? "1" : "0"}`}
                        action={
                          isAttached
                            ? removeApplicantAccountDocument
                            : attachApplicantAccountDocument
                        }
                      >
                        <input type="hidden" name="sessionId" value={session.sessionId} />
                        <input type="hidden" name="draftId" value={draft.id} />
                        <input type="hidden" name="agency" value={draft.agency} />
                        <input type="hidden" name="revision" value={String(draft.revision)} />
                        <input type="hidden" name="documentId" value={doc.id} />
                        <button
                          className={`button compact ${isAttached ? "secondary" : ""}`}
                          type="submit"
                        >
                          {isAttached ? `Remove ${doc.shortLabel}` : `Attach ${doc.shortLabel}`}
                        </button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}

      <RelatedProtectedDraftLinks sessionId={session.sessionId} returnTo="/workspace/applicant/draft" />
    </div>
  );
}
