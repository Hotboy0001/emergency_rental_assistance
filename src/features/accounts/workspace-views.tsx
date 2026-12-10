import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { agencies } from "@/features/drafts/config";
import { getProgramById, type SupportedDraftProgramId } from "@/lib/programs";
import {
  signOutAccount,
  toggleApplicantWorkspaceTour,
  toggleLandlordWorkspaceTour,
} from "./actions";
import {
  accountCookie,
  accountPresets,
  landlordResponseNotePresets,
  type AccountRole,
} from "./config";
import { CopyIdButton } from "./copy-id-button";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";

const noticeMessages: Record<string, string> = {
  "tour-completed": "Workspace tour complete saved for your synthetic sandbox account.",
  "tour-reset": "Workspace tour status reset to incomplete for your synthetic sandbox account.",
  "stale-session":
    "That form came from an earlier or signed-out session. Your workspace state and current session were not changed.",
};

const workspaceSpecs: Record<
  AccountRole,
  {
    eyebrow: string;
    title: string;
    summary: string;
    checklist: readonly string[];
    demoPortalHref: string;
    demoPortalLabel: string;
    secondaryHref: string;
    secondaryLabel: string;
    toggleAction: (formData: FormData) => Promise<void>;
  }
> = {
  applicant: {
    eyebrow: "Protected applicant workspace",
    title: "Applicant sandbox workspace",
    summary:
      "Server-protected workspace for signed-in synthetic applicant accounts. Anonymous application drafts remain separate in their own browser draft session.",
    checklist: [
      "Verify sample email and phone channels from your account page",
      "Search fictional assistance programmes before starting an anonymous demo draft",
      "Confirm anonymous draft storage (hb_draft_session) remains independent of your account",
    ],
    demoPortalHref: "/applicant",
    demoPortalLabel: "Open applicant demo portal",
    secondaryHref: "/applicant/new-application",
    secondaryLabel: "Open anonymous draft workspace",
    toggleAction: toggleApplicantWorkspaceTour,
  },
  landlord: {
    eyebrow: "Protected landlord workspace",
    title: "Landlord sandbox workspace",
    summary:
      "Server-protected workspace for signed-in synthetic landlord accounts. Synthetic role fixtures stay separated from applicant accounts and anonymous drafts.",
    checklist: [
      "Verify sample landlord contact channels from your account page",
      "Preview synthetic tenant assistance confirmations in the public landlord demo portal",
      "Confirm role checks keep applicant and landlord workspaces isolated per account",
    ],
    demoPortalHref: "/landlord",
    demoPortalLabel: "Open landlord demo portal",
    secondaryHref: "/landlord/tenant-assistance-requests",
    secondaryLabel: "Open synthetic tenant requests",
    toggleAction: toggleLandlordWorkspaceTour,
  },
};

export async function ProtectedWorkspaceView({
  role,
  notice,
  requestedProgram,
}: {
  role: AccountRole;
  notice?: string;
  requestedProgram?: SupportedDraftProgramId;
}) {
  await requireSandboxRole(role);
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const workspaceResult = accountStore().getWorkspaceState(token, role);

  if (!workspaceResult.ok) {
    if (workspaceResult.reason === "role") {
      forbidden();
    }
    redirect("/sign-in?reason=signin-required");
  }

  const { account, session, state } = workspaceResult;
  const applicantProfile =
    role === "applicant" ? accountStore().getApplicantProfile(token) : undefined;
  const applicantDraft =
    role === "applicant" ? accountStore().getApplicantAccountDraft(token) : undefined;
  const applicantLandlordRequest =
    role === "applicant" && applicantDraft?.ok && applicantDraft.draft?.status === "submitted"
      ? accountStore().getApplicantLandlordRequest(token, applicantDraft.draft.id)
      : undefined;
  const landlordRequests =
    role === "landlord" ? accountStore().listLandlordVerificationRequests(token) : undefined;
  const spec = workspaceSpecs[role];
  const preset = accountPresets[account.presetId];
  const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">{spec.eyebrow}</p>
          <h1>{spec.title}</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      {noticeText && (
        <div
          className={notice === "stale-session" ? "alert-banner" : "status-banner"}
          role="status"
        >
          {noticeText}
        </div>
      )}

      <div className="notice-banner" role="note">
        <strong>Synthetic role-protected workspace:</strong> Account identity (<code>{account.id}</code>) and
        role (<code>{account.role}</code>) are resolved on the server from your active{" "}
        <code>hb_account_session</code> cookie. Anonymous drafts remain separate under{" "}
        <code>hb_draft_session</code>.
      </div>

      <section className="card stack">
        <div className="split">
          <h2>Signed-in {preset.roleLabel.toLowerCase()} account</h2>
          <Link href="/account">Account overview</Link>
        </div>
        <p>{spec.summary}</p>
        <dl className="meta-list">
          <div>
            <dt>Account name</dt>
            <dd>{account.displayName}</dd>
          </div>
          <div>
            <dt>Server-generated account ID</dt>
            <dd>
              <code data-testid={`${role}-account-id`}>{account.id}</code>
              {role === "landlord" && (
                <CopyIdButton value={account.id} label="Copy landlord ID" />
              )}
            </dd>
          </div>
          <div>
            <dt>Server-resolved role</dt>
            <dd>{preset.roleLabel}</dd>
          </div>
        </dl>
      </section>

      <section className="card stack" aria-labelledby="workspace-tour-heading">
        <div className="split">
          <h2 id="workspace-tour-heading">Workspace tour checklist</h2>
          <span
            className={`badge ${state.tourComplete ? "status-open" : "status-limited"}`}
            data-testid="workspace-tour-badge"
          >
            {state.tourComplete ? "Workspace tour complete" : "Tour incomplete"}
          </span>
        </div>
        <ol className="flow">
          {spec.checklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
        <dl className="meta-list">
          <div>
            <dt>Workspace tour status</dt>
            <dd data-testid="workspace-tour-status">
              {state.tourComplete ? "Completed" : "Not completed"}
            </dd>
          </div>
          <div>
            <dt>Last updated (UTC)</dt>
            <dd>
              <code data-testid="workspace-tour-updated">{state.updatedAt ?? "Not updated yet"}</code>
            </dd>
          </div>
        </dl>
        <form action={spec.toggleAction}>
          <input type="hidden" name="sessionId" value={session.sessionId} />
          <input type="hidden" name="completed" value={state.tourComplete ? "false" : "true"} />
          <button className="button" type="submit">
            {state.tourComplete ? "Mark workspace tour incomplete" : "Mark workspace tour complete"}
          </button>
        </form>
      </section>

      {role === "applicant" && applicantProfile?.ok && (
        <section className="card stack" aria-labelledby="applicant-profile-card-heading">
          <div className="split">
            <h2 id="applicant-profile-card-heading">Synthetic applicant profile</h2>
            <span className="badge status-open" data-testid="workspace-profile-percent">
              {applicantProfile.progress.percent}% of {applicantProfile.progress.maxReachablePercent}%
              {" "}profile completion
            </span>
          </div>
          <p className="field-hint">
            Save or revise your synthetic personal information (15%), residential location (10%),
            profile setup (5%), and simulated identity verification scenarios (40%). Profile completion
            stays separate from eligibility checks and anonymous drafts.
          </p>
          <div className="actions">
            <Link className="button" href="/workspace/applicant/profile">
              Edit synthetic applicant profile
            </Link>
            <Link className="button secondary" href="/workspace/applicant/identity">
              Simulated identity verification
            </Link>
          </div>
        </section>
      )}

      {role === "applicant" && applicantDraft?.ok && (
        <section className="card stack" aria-labelledby="applicant-draft-card-heading">
          <div className="split">
            <h2 id="applicant-draft-card-heading">Protected sample application draft</h2>
            <span
              className={`badge ${applicantDraft.draft ? "status-open" : "status-limited"}`}
              data-testid="workspace-draft-status"
            >
              {applicantDraft.draft
                ? applicantDraft.draft.status === "submitted"
                  ? `${agencies[applicantDraft.draft.agency].name} · Submitted (Demo)`
                  : `${agencies[applicantDraft.draft.agency].name} · ${applicantDraft.completionPercent}%`
                : "Not started"}
            </span>
          </div>
          <p className="field-hint">
            Choose a supported fictional programme, save synthetic household and rent details to your
            applicant account, review and simulate submission, and reopen your confirmation receipt
            after signing out. Anonymous drafts (<code>hb_draft_session</code>) stay separate at the
            public demo draft workspace.
          </p>
          {applicantDraft.draft?.status === "submitted" && applicantLandlordRequest?.ok && (
            <div className="stack">
              <div className="split">
                <strong>Landlord verification</strong>
                <span
                  className={`badge ${
                    applicantLandlordRequest.request?.status === "confirmed"
                      ? "status-open"
                      : applicantLandlordRequest.request?.status === "discrepancy"
                        ? "status-closed"
                        : applicantLandlordRequest.request?.status === "pending"
                          ? "status-limited"
                          : "status-waitlist"
                  }`}
                  data-testid="workspace-landlord-request-status"
                >
                  {applicantLandlordRequest.request
                    ? applicantLandlordRequest.request.status === "confirmed"
                      ? "Confirmed by landlord"
                      : applicantLandlordRequest.request.status === "discrepancy"
                        ? "Discrepancy flagged by landlord"
                        : "Pending landlord review"
                    : applicantLandlordRequest.history.some((item) => item.status === "withdrawn")
                      ? "Withdrawn (ready to resend)"
                      : "Not shared with landlord"}
                </span>
              </div>
              {applicantLandlordRequest.request &&
                applicantLandlordRequest.request.status !== "pending" && (
                  <p className="field-hint">
                    Landlord note:{" "}
                    {
                      landlordResponseNotePresets[
                        applicantLandlordRequest.request.landlordNotePreset
                      ].label
                    }
                  </p>
                )}
            </div>
          )}
          <div className="actions">
            {applicantDraft.draft?.status === "submitted" ? (
              <>
                <Link
                  className="button"
                  href={`/workspace/applicant/draft/receipt?id=${applicantDraft.draft.id}`}
                >
                  View submitted receipt
                </Link>
                <Link className="button secondary" href="/workspace/applicant/draft/review">
                  Review submitted summary
                </Link>
              </>
            ) : (
              <>
                {!applicantDraft.draft && requestedProgram && (
                  <p className="field-hint">
                    Preselected fictional programme for a new draft:{" "}
                    <strong>{getProgramById(requestedProgram)?.name}</strong>.
                  </p>
                )}
                <Link
                  className="button"
                  href={
                    !applicantDraft.draft && requestedProgram
                      ? `/workspace/applicant/draft?agency=${requestedProgram}`
                      : "/workspace/applicant/draft"
                  }
                >
                  Open protected draft workspace
                </Link>
                {applicantDraft.draft && (
                  <Link className="button secondary" href="/workspace/applicant/draft/review">
                    Review &amp; simulated submit
                  </Link>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {role === "landlord" && landlordRequests?.ok && (
        <section className="card stack" aria-labelledby="landlord-requests-card-heading">
          <div className="split">
            <h2 id="landlord-requests-card-heading">Landlord verification requests</h2>
            <span
              className={`badge ${landlordRequests.requests.length > 0 ? "status-open" : "status-limited"}`}
              data-testid="workspace-landlord-request-count"
            >
              {landlordRequests.requests.length} linked request(s)
            </span>
          </div>
          <p className="field-hint">
            Review sample lease and arrears details explicitly shared with your sandbox landlord
            account (<code>{account.id}</code>). Only requests addressed to your account appear here.
          </p>
          <div className="actions">
            <Link className="button" href="/workspace/landlord/requests">
              Open landlord verification requests
            </Link>
          </div>
        </section>
      )}

      <section className="card stack">
        <h2>Related sandbox links</h2>
        <div className="actions">
          <Link className="button secondary" href={spec.demoPortalHref}>
            {spec.demoPortalLabel}
          </Link>
          <Link className="button secondary" href={spec.secondaryHref}>
            {spec.secondaryLabel}
          </Link>
          <Link href="/account">Back to sandbox account</Link>
          <form action={signOutAccount}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value={`/workspace/${role}`} />
            <button className="button secondary" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
