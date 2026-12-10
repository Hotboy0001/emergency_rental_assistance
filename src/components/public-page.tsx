import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EligibilityScreener } from "@/components/eligibility-screener";
import { ProgramDetailsView } from "@/components/program-details";
import { ProgramDirectory } from "@/components/program-discovery";
import { Action } from "@/components/ui";
import { AccountAuthView } from "@/features/accounts/auth-views";
import { authPages, hasKey, publicPages, roles } from "@/lib/catalog";
import type { SupportedDraftProgramId } from "@/lib/programs";

const protectedAuthPages = new Set(["verify-email", "verify-phone", "sessions"]);

export function publicStaticParams() {
  return [
    ...Object.keys(publicPages),
    ...Object.keys(authPages).filter((page) => !protectedAuthPages.has(page)),
    "demo-portals",
  ].map((role) => ({ role }));
}

const deferredRecovery: Record<string, [string, string]> = {
  "forgot-password": ["Try sample recovery", "/recovery"],
  recovery: ["Continue to sample reset", "/reset-password"],
  "reset-password": ["Return to sign in", "/sign-in"],
};

export function PublicPage({
  page,
  reason,
  notice,
  program,
}: {
  page: string;
  reason?: string;
  notice?: string;
  program?: SupportedDraftProgramId;
}) {
  if (page === "demo-portals") {
    return (
      <div className="container narrow page stack">
        <h1>Demo portals</h1>
        <p>Browse sample workspaces by role. All portals below display public synthetic demonstration data only; signed-in applicant and landlord accounts also have role-protected workspaces at <Link href="/workspace">Protected workspaces</Link>.</p>
        <ul className="card rows">
          {Object.entries(roles).map(([key, role]) => (
            <li key={key}>
              <Link href={"/" + key}>{role.title}</Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (hasKey(authPages, page)) {
    const recovery = deferredRecovery[page];
    return (
      <div className="container narrow page">
        <p className="eyebrow">Sandbox account</p>
        <h1>{authPages[page]}</h1>
        {recovery ? (
          <div className="card stack">
            <p>
              Password and recovery flows are deferred to a later phase. This link uses a static sample preview and sends no messages.
            </p>
            <Action href={recovery[1]}>{recovery[0]}</Action>
          </div>
        ) : (
          <Suspense fallback={<div className="card" role="status">Loading sandbox account controls…</div>}>
            <AccountAuthView
              page={page as "sign-in" | "register" | "verify-email" | "verify-phone" | "sessions"}
              reason={reason}
              notice={notice}
              program={program}
            />
          </Suspense>
        )}
      </div>
    );
  }
  if (!hasKey(publicPages, page)) notFound();
  const [title, description] = publicPages[page];
  const widePage = page === "find-assistance" || page === "eligibility" || page === "program-details";

  return (
    <div className={`container ${widePage ? "" : "narrow "}page`}>
      <h1>{title}</h1>
      <p className="lede">{description}</p>

      {page === "find-assistance" && (
        <Suspense fallback={<div className="card" role="status">Loading fictional programme directory…</div>}>
          <ProgramDirectory />
        </Suspense>
      )}

      {page === "program-details" && (
        <Suspense fallback={<div className="card" role="status">Loading sample programme details…</div>}>
          <ProgramDetailsView />
        </Suspense>
      )}

      {page === "eligibility" && (
        <Suspense fallback={<div className="card" role="status">Loading preliminary eligibility screener…</div>}>
          <EligibilityScreener />
        </Suspense>
      )}

      {page === "faq" && (
        <div className="card stack">
          <details>
            <summary>Are these real government rental assistance programmes?</summary>
            <p>
              No. HousingBridge is an independent prototype. All listed agencies, service areas, income limits, and application statuses are fictional sample data.
            </p>
          </details>
          <details>
            <summary>How are sample application drafts stored?</summary>
            <p>
              Drafts created in the Applicant portal are stored server-side in a local SQLite database scoped to a random browser-session cookie for up to seven days. Do not enter real personal data.
            </p>
          </details>
          <details>
            <summary>How can I get help with verification?</summary>
            <p>Try the assisted verification topic in the support widget or inspect the Applicant identity verification demo.</p>
          </details>
        </div>
      )}

      {page === "how-it-works" && (
        <ol className="card flow">
          <li>
            <Link href="/find-assistance">Search fictional programmes by state, county, or ZIP code</Link>
          </li>
          <li>
            <Link href="/eligibility">Check preliminary sample eligibility against fictional agency policies</Link>
          </li>
          <li>
            <Link href="/register">Create a sample account</Link> to save, submit, and share a protected sample application (or <Link href="/applicant/new-application">try the separate anonymous draft demo</Link>)
          </li>
          <li>
            <Link href="/workspace">Open your protected sandbox workspace</Link> to submit your application, share lease details with a sandbox landlord, and check landlord responses (or <Link href="/applicant/my-applications">view public demo status</Link>)
          </li>
        </ol>
      )}

      {page === "privacy" && (
        <div className="stack">
          <div className="notice-banner" role="note">
            <strong>Do not enter real applicant information:</strong> HousingBridge is an independent prototype with no government affiliation, live authentication, identity proofing, or payment processing.
          </div>

          <section className="card stack">
            <h2>Server-side draft storage</h2>
            <p>
              When you start a sample draft in <Link href="/applicant/new-application">Applicant → New application</Link>, the server creates a browser-scoped sandbox session using a random <code>HttpOnly</code>, <code>SameSite=Lax</code> cookie (<code>hb_draft_session</code>) valid for up to seven days.
            </p>
            <p>
              Your synthetic draft selections—selected fictional agency, household size, income band, outstanding rent inputs, preset persona/landlord choices, declaration state, and simulated submission status—are stored server-side in a local SQLite database (<code>.housingbridge/drafts.sqlite</code>) keyed by server-generated tenant and owner identifiers.
            </p>
            <p>
              Other browser sessions cannot view or modify your draft, and stale concurrent edits are rejected. Expired draft sessions and their linked draft records are removed automatically when a new draft session starts, and you can delete your active sandbox session and start fresh at any time inside the draft workspace.
            </p>
          </section>

          <section className="card stack">
            <h2>Server-side sandbox account sessions</h2>
            <p>
              Each signed-out enrolment on <Link href="/register">Create an account</Link> or <Link href="/sign-in">Sign in</Link> starts a fresh synthetic sample account with a new server-generated account ID, even if you choose the same synthetic preset again. Reusing a synthetic preset or account ID never grants access to an existing account.
            </p>
            <p>
              While signed in, you can generate a single-use sandbox return key (valid for 7 days) on <Link href="/account">Account</Link> to return after signing out. The raw key is generated on the server, displayed only when issued alongside its UTC expiration timestamp, kept out of URLs and logs, and stored solely as a cryptographic digest in local SQLite (<code>account_return_keys</code>). Issuing a replacement key revokes any prior unused key for that account, unused keys expire automatically after 7 days, and signing in with a valid key consumes it immediately and starts a fresh revocable session for the same sample account. Key loss recovery, passwords, and live provider OAuth remain deferred.
            </p>
            <p>
              Simulated email/phone verification state, revocable 24-hour sessions, per-account workspace state (such as synthetic workspace tour completion), synthetic applicant profile presets, simulated identity verification scenario statuses (without document uploads, cameras, biometrics, or hosted provider calls), account-scoped synthetic application drafts, optional built-in sample supporting-document fixture selections, simulated submission receipts, and applicant-initiated synthetic landlord verification requests, withdrawals, resend history, and landlord responses (storing only sample lease and arrears details separately from immutable receipts, without real file uploads or live agency transmission) are stored in local SQLite (<code>sandbox_accounts</code>, <code>account_sessions</code>, <code>account_workspace_state</code>, <code>applicant_profiles</code>, <code>applicant_identity_verifications</code>, <code>account_application_drafts</code>, and <code>landlord_verification_requests</code> tables) using a separate <code>HttpOnly</code>, <code>SameSite=Lax</code> cookie (<code>hb_account_session</code>, <code>Secure</code> in production). Active sessions are never silently replaced by a new enrolment or return-key submission, and account sessions remain strictly separate from anonymous draft sessions (<code>hb_draft_session</code>). Signing out revokes the server-side session immediately.
            </p>
          </section>

          <section className="card stack">
            <h2>First-party URL parameters and browser-only simulations</h2>
            <p>
              Directory filter selections—including state, county, and ZIP code inputs—are placed in first-party URLs (for example, <code>/find-assistance?state=WA&amp;zip=98520</code>) so searches can be shared or reloaded locally.
            </p>
            <p>
              Other interactive features—including the identity verification result selector, preliminary eligibility screener, and support chat canned messages—operate with synthetic fixtures in browser memory and do not send credentials, files, or messages to external government or commercial services.
            </p>
          </section>

          <section className="card stack">
            <h2>Fictional programmes and prohibited inputs</h2>
            <ul>
              <li>All agencies (such as Harbor County, Cedar City, Oakridge County, Mesa Verde, and Bayview) are fictional demonstration entities.</li>
              <li>Do not submit real names, Social Security numbers, birthdates, street addresses, email addresses, phone numbers, or bank details anywhere in this site.</li>
              <li>Eligibility screening outputs and simulated submission confirmations carry no legal or financial effect.</li>
            </ul>
          </section>
        </div>
      )}

      {page === "about" && (
        <div className="card stack">
          <h2>Independent prototype scope</h2>
          <p>
            HousingBridge demonstrates a shared, multi-agency Emergency Rental Assistance experience designed for potential adoption by authorized U.S. agencies. Every integration, programme listing, and application record in this build is synthetic.
          </p>
          <div className="actions">
            <Link className="button" href="/find-assistance">Browse sample programmes</Link>
            <Link className="button secondary" href="/demo-portals">Explore role portals</Link>
          </div>
        </div>
      )}

      {page === "terms" && (
        <div className="card stack">
          <h2>Demonstration terms</h2>
          <p>
            No real assistance applications are accepted, reviewed, or funded through this prototype. Sample eligibility screening and simulated draft submissions are provided solely to evaluate workflows and accessibility.
          </p>
        </div>
      )}

      {page === "contact" && (
        <div className="card stack">
          <h2>Assisted verification</h2>
          <p>Use the support widget in the bottom-right corner to try requesting help when automated verification is unavailable.</p>
          <Link href="/applicant/identity-verification">Open sample identity verification</Link>
        </div>
      )}
    </div>
  );
}
