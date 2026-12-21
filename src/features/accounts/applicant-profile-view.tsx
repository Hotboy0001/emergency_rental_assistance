import { cookies } from "next/headers";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { saveApplicantProfile, signOutAccount } from "./actions";
import {
  accountCookie,
  accountPresets,
  applicantLocationPresets,
  applicantPersonalPresets,
  applicantSetupPresets,
} from "./config";
import { requireSandboxRole } from "./session";
import { accountStore } from "./store";
import { housingResources } from "@/lib/housing-resources";

const noticeMessages: Record<string, string> = {
  saved: "Synthetic applicant profile and server completion progress saved.",
  conflict:
    "Your profile was updated in another tab after this form opened. The latest saved profile was preserved—review the updated values or refresh, then retry your change.",
  invalid: "Select valid synthetic presets from the list before saving.",
  "stale-session":
    "That form came from an earlier or signed-out session. Your saved synthetic profile and current session were not changed.",
};

const personalEntries = Object.entries(applicantPersonalPresets);
const locationEntries = Object.entries(applicantLocationPresets);
const setupEntries = Object.entries(applicantSetupPresets);
const stateEntries = Array.from(
  new Map(housingResources.map((resource) => [resource.code, resource.state])).entries()
).sort((a, b) => a[1].localeCompare(b[1], "en-US"));

export async function ApplicantProfileView({ notice }: { notice?: string }) {
  await requireSandboxRole("applicant");
  const token = (await cookies()).get(accountCookie)?.value ?? "";
  const result = await accountStore().getApplicantProfile(token);

  if (!result.ok) {
    if (result.reason === "role") {
      forbidden();
    }
    redirect("/sign-in?reason=signin-required");
  }

  const { account, session, profile, progress } = result;
  const preset = accountPresets[account.presetId];
  const noticeText = notice && Object.hasOwn(noticeMessages, notice) ? noticeMessages[notice] : "";
  const profileSteps = progress.steps.filter((step) => !step.identity);
  const identitySteps = progress.steps.filter((step) => step.identity);
  const verifiedIdentityWeight = identitySteps.reduce(
    (sum, step) => sum + (step.complete ? step.weight : 0),
    0
  );

  return (
    <div className="container narrow page stack">
      <div className="split">
        <div>
          <p className="eyebrow">Protected applicant workspace · Synthetic profile</p>
          <h1>Applicant synthetic profile</h1>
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
        <strong>Synthetic presets only:</strong> This protected profile is scoped on the server to your{" "}
        <code>hb_account_session</code> (<code>{account.id}</code>). Choose sample presets only—do not enter
        real personal data. Profile completion does not determine rental assistance eligibility and stays
        separate from anonymous drafts (<code>hb_draft_session</code>).
      </div>

      <section className="card stack" aria-labelledby="profile-progress-heading">
        <div className="split">
          <div>
            <h2 id="profile-progress-heading">Server-calculated profile progress</h2>
            <p className="field-hint">
              Account creation (10%), email/phone verification (20%), name and contact details (15%),
              residential address (10%), profile setup (5%), and Proofbench-verified identity steps (40%)
              total up to {progress.maxReachablePercent}%.
            </p>
          </div>
          <strong aria-live="polite" data-testid="applicant-profile-percent">
            {progress.percent}%
          </strong>
        </div>

        <progress
          value={progress.percent}
          max={100}
          aria-label="Protected applicant profile completion"
          aria-valuetext={`${progress.percent}% complete`}
          data-testid="applicant-profile-progress"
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
              <code data-testid="applicant-profile-revision">v{profile.revision}</code>
            </dd>
          </div>
          <div>
            <dt>Last saved (UTC)</dt>
            <dd>
              <code data-testid="applicant-profile-updated">
                {profile.updatedAt ?? "Not saved yet"}
              </code>
            </dd>
          </div>
        </dl>

        <ul className="rows" aria-label="Included profile steps">
          {profileSteps.map((step) => (
            <li key={step.key}>
              <span>
                {step.label} <small>({step.weight}%)</small>
              </span>
              <span
                className={`badge ${step.complete ? "status-open" : "status-limited"}`}
                data-testid={`step-status-${step.key}`}
              >
                {step.status}
              </span>
            </li>
          ))}
        </ul>

        <p className="field-hint">
          Need to confirm sample email or phone verification for the extra 20%? Visit{" "}
          <Link href="/account">Account overview</Link>.
        </p>
      </section>

      <section className="card stack" aria-labelledby="editable-profile-heading">
        <h2 id="editable-profile-heading">Applicant details and profile sections</h2>
        <p className="field-hint">
          Complete the sample details below to build your application profile. This prototype stores
          synthetic values only; never enter a real applicant&apos;s personal information.
        </p>

        <form
          key={`${account.id}:v${profile.revision}:${profile.updatedAt ?? "empty"}`}
          className="stack"
          action={saveApplicantProfile}
        >
          <input type="hidden" name="sessionId" value={session.sessionId} />
          <input type="hidden" name="revision" value={String(profile.revision)} />

          <fieldset className="stack">
            <legend>Personal information (15%)</legend>
            <p className="field-hint">Name, date of birth, and phone number are required for this section to count as complete.</p>
            <div className="form-grid">
              <div className="draft-field">
                <label htmlFor="firstName">Synthetic first name</label>
                <input id="firstName" name="firstName" type="text" maxLength={80} defaultValue={profile.firstName ?? ""} autoComplete="off" />
              </div>
              <div className="draft-field">
                <label htmlFor="lastName">Synthetic last name</label>
                <input id="lastName" name="lastName" type="text" maxLength={80} defaultValue={profile.lastName ?? ""} autoComplete="off" />
              </div>
              <div className="draft-field">
                <label htmlFor="dateOfBirth">Synthetic date of birth</label>
                <input id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={profile.dateOfBirth ?? ""} />
              </div>
              <div className="draft-field">
                <label htmlFor="phoneNumber">Synthetic phone number</label>
                <input id="phoneNumber" name="phoneNumber" type="tel" maxLength={32} defaultValue={profile.phoneNumber ?? ""} autoComplete="off" />
              </div>
            </div>
          </fieldset>

          <fieldset className="stack">
            <legend>Residential address (10%)</legend>
            <p className="field-hint">Use a built-in fictional location or enter a synthetic state and address.</p>
            <div className="draft-field">
              <label htmlFor="residentialState">State of residence</label>
              <select id="residentialState" name="residentialState" defaultValue={profile.residentialState ?? ""}>
                <option value="">Not completed</option>
                {stateEntries.map(([code, state]) => <option key={code} value={code}>{state} ({code})</option>)}
              </select>
            </div>
            <div className="draft-field">
              <label htmlFor="residentialAddress">Synthetic residential address</label>
              <input id="residentialAddress" name="residentialAddress" type="text" maxLength={240} defaultValue={profile.residentialAddress ?? ""} autoComplete="off" placeholder="123 Sample Street, Demo City" />
            </div>
          </fieldset>

          <div className="draft-field">
            <label htmlFor="personalPreset">Synthetic personal information preset (15%)</label>
            <select
              id="personalPreset"
              name="personalPreset"
              defaultValue={profile.personalPreset ?? ""}
            >
              <option value="">Not completed</option>
              {personalEntries.map(([id, item]) => (
                <option key={id} value={id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="draft-field">
            <label htmlFor="locationPreset">Synthetic residential location preset (10%)</label>
            <select
              id="locationPreset"
              name="locationPreset"
              defaultValue={profile.locationPreset ?? ""}
            >
              <option value="">Not completed</option>
              {locationEntries.map(([id, item]) => (
                <option key={id} value={id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="draft-field">
            <label htmlFor="setupPreset">Synthetic profile setup preset (5%)</label>
            <select id="setupPreset" name="setupPreset" defaultValue={profile.setupPreset ?? ""}>
              <option value="">Not completed</option>
              {setupEntries.map(([id, item]) => (
                <option key={id} value={id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="actions">
            <button className="button" type="submit">
              Save synthetic profile
            </button>
            <Link className="button secondary" href="/workspace/applicant">
              Back to protected applicant workspace
            </Link>
          </div>
        </form>
      </section>

      <section className="card stack" aria-labelledby="simulated-identity-heading">
        <div className="split">
          <h2 id="simulated-identity-heading">Simulated identity verification (+40% max)</h2>
          <span
            className={`badge ${verifiedIdentityWeight === 40 ? "status-open" : "status-limited"}`}
            data-testid="profile-identity-weight"
          >
            {verifiedIdentityWeight}% / 40% verified
          </span>
        </div>
        <p className="field-hint">
          Try synthetic pass, pending, unsuccessful, and manual-review scenarios for document
          verification (20%) and identity ownership verification (20%). Only verified steps add 20% to
          your total profile progress; no real documents, cameras, or biometrics are used.
        </p>
        <ul className="rows" aria-label="Simulated identity verification steps">
          {identitySteps.map((step) => (
            <li key={step.key}>
              <span>
                {step.label} <small>({step.weight}%)</small>
              </span>
              <span
                className={`badge ${step.complete ? "status-open" : "status-limited"}`}
                data-testid={`step-status-${step.key}`}
              >
                {step.status}
              </span>
            </li>
          ))}
        </ul>
        <div className="actions">
          <Link className="button" href="/workspace/applicant/identity">
            Open simulated identity verification
          </Link>
        </div>
      </section>

      <section className="card stack">
        <h2>Related pages (kept separate)</h2>
        <div className="actions">
          <Link className="button secondary" href="/applicant/my-profile">
            Open public demo profile
          </Link>
          <Link className="button secondary" href="/eligibility">
            Check preliminary eligibility
          </Link>
          <Link className="button secondary" href="/applicant/new-application">
            Open anonymous draft workspace
          </Link>
          <form action={signOutAccount}>
            <input type="hidden" name="sessionId" value={session.sessionId} />
            <input type="hidden" name="returnTo" value="/workspace/applicant/profile" />
            <button className="button secondary" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
