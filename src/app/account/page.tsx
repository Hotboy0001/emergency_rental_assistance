import { cookies } from "next/headers";
import Link from "next/link";
import {
  confirmSampleEmail,
  confirmSamplePhone,
  signOutAccount,
} from "@/features/accounts/actions";
import { ApplicantLandlordStatusCard } from "@/features/accounts/applicant-draft-summary";
import {
  accountCookie,
  accountOnboardingPercent,
  accountPresets,
  authProviders,
} from "@/features/accounts/config";
import { ReturnKeyIssuer } from "@/features/accounts/return-key-views";
import { requireSandboxAccount } from "@/features/accounts/session";
import { accountStore } from "@/features/accounts/store";
import { getProgramById, getSupportedDraftProgramId } from "@/lib/programs";

export const dynamic = "force-dynamic";

const noticeMessages: Record<string, string> = {
  "signed-in": "Fresh sandbox account session started on the server.",
  returned: "Returned to your existing sandbox account with a fresh server session.",
  "email-verified": "Sample email verification recorded on the server.",
  "email-already-verified": "Sample email was already verified on the server (no duplicate action needed).",
  "phone-verified": "Sample phone verification recorded on the server.",
  "phone-already-verified": "Sample phone was already verified on the server (no duplicate action needed).",
  "session-revoked": "Selected sandbox session was revoked.",
  "stale-session":
    "That form came from an earlier or signed-out session. Your current account session and verification state were not changed.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { account, session } = await requireSandboxAccount();
  const params = await searchParams;
  const noticeKey = typeof params.notice === "string" ? params.notice : "";
  const noticeText = Object.hasOwn(noticeMessages, noticeKey) ? noticeMessages[noticeKey] : "";
  const requestedProgram = getSupportedDraftProgramId(params.program ?? params.agency);
  const selectedProgram =
    account.role === "applicant" && requestedProgram ? getProgramById(requestedProgram) : undefined;
  const programQuery = requestedProgram ? `?program=${requestedProgram}` : "";
  const workspaceHref =
    account.role === "applicant" && requestedProgram
      ? `/workspace/applicant?program=${requestedProgram}`
      : `/workspace/${account.role}`;
  const preset = accountPresets[account.presetId];
  const progress = accountOnboardingPercent(account);
  const expiresIso = new Date(session.expiresAt * 1000).toISOString();
  const hasActiveReturnKey = await accountStore().hasActiveReturnKey(account.id);
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const applicantDraft =
    account.role === "applicant" ? await accountStore().getApplicantAccountDraft(token) : undefined;
  const submittedReceipt =
    applicantDraft?.ok && applicantDraft.draft?.status === "submitted"
      ? applicantDraft.draft
      : null;
  const landlordStatusRes = submittedReceipt
    ? await accountStore().getApplicantLandlordRequest(token, submittedReceipt.id)
    : undefined;

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected sandbox account</p>
          <h1>{account.displayName}</h1>
        </div>
        <span className="badge">{preset.roleLabel}</span>
      </div>

      {noticeText && (
        <div
          className={noticeKey === "stale-session" ? "alert-banner" : "status-banner"}
          role="status"
        >
          {noticeText}
        </div>
      )}

      <div className="notice-banner" role="note">
        <strong>Synthetic prototype account:</strong> Identity and role are resolved server-side from your{" "}
        <code>HttpOnly</code> account session cookie (<code>hb_account_session</code>). Account sessions remain
        separate from anonymous draft sessions (<code>hb_draft_session</code>) and do not claim or modify any draft.
      </div>

      <section className="card stack">
        <div className="split">
          <h2>Next step: Open your protected workspace</h2>
          <span className="badge status-open">{preset.roleLabel}</span>
        </div>
        <p className="field-hint">
          {account.role === "applicant"
            ? selectedProgram
              ? `Go to your protected applicant workspace to start a new protected sample draft preselected for ${selectedProgram.name}, build your synthetic profile, and share lease details with a sandbox landlord.`
              : "Go to your protected applicant workspace to build your synthetic profile, start and submit a sample rental assistance application, and share lease details with a sandbox landlord."
            : "Go to your protected landlord workspace to copy your sandbox landlord account ID and review or respond to verification requests shared with you."}
        </p>
        <div className="actions">
          <Link className="button" href={workspaceHref}>
            Open protected {preset.roleLabel.toLowerCase()} workspace
          </Link>
        </div>
      </section>

      {submittedReceipt && landlordStatusRes?.ok && (
        <ApplicantLandlordStatusCard
          draftId={submittedReceipt.id}
          request={landlordStatusRes.request}
          history={landlordStatusRes.history}
          testIdPrefix="account"
        />
      )}

      <section className="card stack">
        <div className="split">
          <h2>Server-resolved identity</h2>
          <span className="badge status-open">{authProviders[account.provider]} · Demo</span>
        </div>
        <dl className="meta-list">
          <div>
            <dt>Server-generated account ID</dt>
            <dd>
              <code>{account.id}</code>
            </dd>
          </div>
          <div>
            <dt>Server-resolved role</dt>
            <dd>{preset.roleLabel}</dd>
          </div>
          <div>
            <dt>Synthetic email</dt>
            <dd>{account.syntheticEmail}</dd>
          </div>
          <div>
            <dt>Synthetic phone</dt>
            <dd>{account.syntheticPhone}</dd>
          </div>
        </dl>
      </section>

      <section className="card stack">
        <div className="split">
          <h2>Simulated contact verification</h2>
          <strong aria-live="polite">{progress}% onboarding</strong>
        </div>
        <progress value={progress} max={100} aria-label="Sandbox account onboarding progress" />
        <p className="field-hint">
          No messages or verification codes are sent. Repeat confirmations are harmless and keep the existing verified timestamp.
        </p>
        <ul className="rows">
          <li>
            <span>
              <strong>Sample email</strong> ({account.syntheticEmail})
            </span>
            <span className={`badge ${account.emailVerified ? "status-open" : "status-limited"}`}>
              {account.emailVerified ? "Verified" : "Pending"}
            </span>
          </li>
          <li>
            <span>
              <strong>Sample phone</strong> ({account.syntheticPhone})
            </span>
            <span className={`badge ${account.phoneVerified ? "status-open" : "status-limited"}`}>
              {account.phoneVerified ? "Verified" : "Pending"}
            </span>
          </li>
        </ul>
        <div className="actions">
          <form action={confirmSampleEmail}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value="/account" />
            <input type="hidden" name="next" value="/account" />
            <input type="hidden" name="program" value={requestedProgram ?? ""} />
            <button className="button secondary" type="submit">
              Confirm sample email
            </button>
          </form>
          <form action={confirmSamplePhone}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value="/account" />
            <input type="hidden" name="next" value="/account" />
            <input type="hidden" name="program" value={requestedProgram ?? ""} />
            <button className="button secondary" type="submit">
              Confirm sample phone
            </button>
          </form>
          <Link href={"/verify-email" + programQuery}>Open guided email step</Link>
          <Link href={"/verify-phone" + programQuery}>Open guided phone step</Link>
        </div>
      </section>

      <ReturnKeyIssuer sessionId={session.sessionId} hasActiveKey={hasActiveReturnKey} />

      <section className="card stack">
        <div className="split">
          <h2>Active server session</h2>
          <Link href="/sessions">Manage sessions</Link>
        </div>
        <dl className="meta-list">
          <div>
            <dt>Session ID</dt>
            <dd>
              <code>{session.sessionId}</code>
            </dd>
          </div>
          <div>
            <dt>Expires at (UTC)</dt>
            <dd>
              <code>{expiresIso}</code>
            </dd>
          </div>
        </dl>
        <div className="actions">
          <Link className="button" href={workspaceHref}>
            Go to {preset.roleLabel.toLowerCase()} workspace
          </Link>
          <form action={signOutAccount}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value="/account" />
            <button className="button secondary" type="submit">
              Sign out
            </button>
          </form>
          <Link className="button secondary" href={`/${account.role}`}>
            Open {preset.roleLabel.toLowerCase()} demo portal
          </Link>
          <Link href="/applicant/new-application">Open anonymous draft workspace</Link>
        </div>
      </section>
    </div>
  );
}
