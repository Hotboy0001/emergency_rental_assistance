import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { saveApplicantIdentityVerification, signOutAccount } from "./actions";
import {
  accountCookie,
  accountPresets,
  identityScenarioStatuses,
} from "./config";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";
import { ProofbenchView } from "./proofbench-view";

const noticeMessages: Record<string, string> = {
  saved: "Simulated identity verification scenario statuses saved on the server.",
  conflict:
    "Your identity verification scenario statuses changed in another tab. The latest saved statuses were preserved—refresh and retry if needed.",
  invalid: "Select valid synthetic identity verification scenarios before saving.",
  "stale-session":
    "That form came from an earlier or signed-out session. Your saved verification statuses and current session were not changed.",
};

const scenarioEntries = Object.entries(identityScenarioStatuses);

function badgeClassForIdentityStatus(status: string): string {
  if (status === "Verified") return "badge status-open";
  if (status === "Pending" || status === "Manual review" || status === "Unsuccessful") {
    return "badge status-limited";
  }
  return "badge";
}

export async function ApplicantIdentityView({ notice, proofbenchNotice }: { notice?: string; proofbenchNotice?: string }) {
  await requireSandboxRole("applicant");
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const result = await accountStore().getApplicantIdentityVerification(token);

  if (!result.ok) {
    if (result.reason === "role") {
      forbidden();
    }
    redirect("/sign-in?reason=signin-required");
  }

  const { account, session, identity, progress } = result;
  const preset = accountPresets[account.presetId];
  const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";
  const identitySteps = progress.steps.filter((step) => step.identity);

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected applicant workspace · Simulated identity verification</p>
          <h1>Simulated identity verification</h1>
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

      <ProofbenchView accountId={account.id} sessionId={session.sessionId} notice={proofbenchNotice} />

      <div className="notice-banner" role="note">
        <strong>Entirely simulated sandbox scenarios:</strong> Choose synthetic outcomes for document
        verification and identity ownership verification below. No document uploads, cameras, biometrics,
        real personal data, or hosted identity providers are used. Completion stays separate from
        preliminary rental assistance eligibility and anonymous drafts (<code>hb_draft_session</code>).
      </div>

      <section className="card stack" aria-labelledby="identity-progress-heading">
        <div className="split">
          <div>
            <h2 id="identity-progress-heading">Server-calculated profile progress</h2>
            <p className="field-hint">
              Each verified identity step adds 20% toward your full 100% profile. Pending, unsuccessful,
              manual-review, and incomplete outcomes remain saved per account and contribute 0%.
            </p>
          </div>
          <strong aria-live="polite" data-testid="identity-profile-percent">
            {progress.percent}%
          </strong>
        </div>

        <progress
          value={progress.percent}
          max={100}
          aria-label="Protected applicant profile completion including identity verification"
        />

        <dl className="meta-list">
          <div>
            <dt>Server-generated account ID</dt>
            <dd>
              <code>{account.id}</code>
            </dd>
          </div>
          <div>
            <dt>Saved revision</dt>
            <dd>
              <code data-testid="identity-revision">v{identity.revision}</code>
            </dd>
          </div>
          <div>
            <dt>Last saved (UTC)</dt>
            <dd>
              <code data-testid="identity-updated">{identity.updatedAt ?? "Not saved yet"}</code>
            </dd>
          </div>
        </dl>

        <ul className="rows" aria-label="Identity verification steps">
          {identitySteps.map((step) => (
            <li key={step.key}>
              <span>
                {step.label} <small>({step.weight}% when verified)</small>
              </span>
              <span
                className={badgeClassForIdentityStatus(step.status)}
                data-testid={`identity-step-status-${step.key}`}
              >
                {step.status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card stack" aria-labelledby="identity-scenarios-heading">
        <h2 id="identity-scenarios-heading">Choose synthetic verification outcomes (up to 40%)</h2>
        <p className="field-hint">
          Demonstrate verified, pending, unsuccessful, or manual-review states independently for each
          identity step.
        </p>

        <form
          key={`${account.id}:id-v${identity.revision}:${identity.updatedAt ?? "empty"}`}
          className="stack"
          action={saveApplicantIdentityVerification}
        >
          <input type="hidden" name="sessionId" value={session.sessionId} />
          <input type="hidden" name="revision" value={String(identity.revision)} />

          <div className="draft-field">
            <label htmlFor="documentStatus">
              Identity document verification scenario (20% when verified)
            </label>
            <select
              id="documentStatus"
              name="documentStatus"
              defaultValue={identity.documentStatus}
            >
              {scenarioEntries.map(([id, scenario]) => (
                <option key={id} value={id}>
                  {scenario.label}
                </option>
              ))}
            </select>
            <p className="field-hint">
              {identityScenarioStatuses[identity.documentStatus].description}
            </p>
          </div>

          <div className="draft-field">
            <label htmlFor="ownershipStatus">
              Identity ownership verification scenario (20% when verified)
            </label>
            <select
              id="ownershipStatus"
              name="ownershipStatus"
              defaultValue={identity.ownershipStatus}
            >
              {scenarioEntries.map(([id, scenario]) => (
                <option key={id} value={id}>
                  {scenario.label}
                </option>
              ))}
            </select>
            <p className="field-hint">
              {identityScenarioStatuses[identity.ownershipStatus].description}
            </p>
          </div>

          <div className="actions">
            <button className="button" type="submit">
              Save simulated verification scenarios
            </button>
            <Link className="button secondary" href="/workspace/applicant/profile">
              Back to synthetic applicant profile
            </Link>
          </div>
        </form>
      </section>

      <section className="card stack">
        <h2>Related pages (kept separate)</h2>
        <div className="actions">
          <Link className="button secondary" href="/workspace/applicant">
            Back to protected applicant workspace
          </Link>
          <Link className="button secondary" href="/applicant/identity-verification">
            Open public identity demo
          </Link>
          <Link className="button secondary" href="/eligibility">
            Check preliminary eligibility
          </Link>
          <Link className="button secondary" href="/applicant/new-application">
            Open anonymous draft workspace
          </Link>
          <form action={signOutAccount}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value="/workspace/applicant/identity" />
            <button className="button secondary" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
