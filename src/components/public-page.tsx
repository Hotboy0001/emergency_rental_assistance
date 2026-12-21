import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EligibilityScreener } from "@/components/eligibility-screener";
import { ProgramDetailsView } from "@/components/program-details";
import { ProgramDirectory } from "@/components/program-discovery";
import { Support } from "@/components/support";
import { Action, Brand } from "@/components/ui";
import { AccountAuthView } from "@/features/accounts/auth-views";
import { authPages, hasKey, publicPages, roles } from "@/lib/catalog";
import { counselorDirectory, emergencyRentHelpUrl, housingHelpUrl } from "@/lib/housing-resources";
import type { SupportedDraftProgramId } from "@/lib/programs";

const protectedAuthPages = new Set(["verify-email", "verify-phone", "sessions"]);
const mainNavigation = [
  ["/find-assistance", "Find assistance"],
  ["/how-it-works", "How it works"],
  ["/contact", "Get support"],
];

export function PublicHeader({ pilotEnabled, pilotAuthenticated }: { pilotEnabled: boolean; pilotAuthenticated: boolean }) {
  return (
    <header className="top">
      <div className="container header-inner">
        <Brand />
        <nav className="header-links" aria-label="Main navigation">
          {mainNavigation.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        {pilotEnabled && !pilotAuthenticated && (
          <div className="header-account">
            <Link href="/pilot">Sign in</Link>
            <Link className="button compact" href="/pilot/sign-up">Sign up</Link>
          </div>
        )}
        <details className="header-menu">
          <summary>Menu</summary>
          <nav aria-label="Main navigation">
            {mainNavigation.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
        </details>
      </div>
    </header>
  );
}

function getSupportChatUrl() {
  const websiteId = process.env.HB_CRISP_WEBSITE_ID?.trim();
  if (!websiteId || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(websiteId)) return null;
  const url = new URL("https://go.crisp.chat/chat/embed/");
  url.searchParams.set("website_id", websiteId);
  return url.href;
}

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
        <div className="actions">
          <Action href="/demo-programmes">Browse all sample programmes</Action>
          <Link href="/eligibility">Try the demo screener</Link>
          <Link href="/sign-in">Sign in to the demo</Link>
          <Link href="/register">Create a demo account</Link>
        </div>
        <ul className="card rows">
          {Object.entries(roles).map(([key, role]) => (
            <li key={key}>
              <Link href={"/" + key}>{role.title}</Link>
            </li>
          ))}
        </ul>
        <Support />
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
  const supportChatUrl = page === "contact" ? getSupportChatUrl() : null;
  const widePage = page === "demo-programmes" || page === "eligibility" || page === "program-details";

  return (
    <div className={`container ${widePage ? "" : "narrow "}page`}>
      <h1>{title}</h1>
      <p className="lede">{description}</p>

      {widePage && <Support />}
      {page === "demo-programmes" && (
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
            <summary>Do I need an account to browse?</summary>
            <p>
              You can browse the directory and visit provider websites without signing in.
            </p>
          </details>
          <details>
            <summary>How do I apply for rental assistance?</summary>
            <p>
              Open the provider’s website to check who qualifies, whether they are accepting applications, and how to apply.
            </p>
          </details>
          <details>
            <summary>What if I can’t find help near me?</summary>
            <p><a href={housingHelpUrl}>Find your local 211</a> or <a href="tel:211">call 211</a> to ask about housing resources near you.</p>
          </details>
          <details>
            <summary>Can I apply through my HousingBridge account?</summary>
            <p>Apply directly with the provider listed for your state. HousingBridge accounts give you access to your own sign-in and contact settings.</p>
          </details>
        </div>
      )}

      {page === "how-it-works" && (
        <div className="stack">
          <nav className="renter-guide-links" aria-label="On this page">
            <a href="#find-resources">Find resources</a>
            <a href="#ask-provider">Questions to ask</a>
            <a href="#prepare">What to have ready</a>
            <a href="#help-soon">Time-sensitive help</a>
          </nav>
          <section id="find-resources" className="card stack renter-guide-section">
            <h2>Find resources in your state</h2>
            <p>Open <Link href="/find-assistance">Find assistance</Link>, choose your state, then select <strong>Filter resources</strong>. Follow the provider’s link for local contacts, waitlists, and application instructions. Select <strong>View all states</strong> to change your search.</p>
          </section>
          <section id="ask-provider" className="card stack renter-guide-section">
            <h2>Questions to ask the provider</h2>
            <ul>
              <li>Do you serve my county or ZIP code, and is intake open?</li>
              <li>What can the program help with, and who qualifies?</li>
              <li>How do I apply, what documents do you need, and when can I expect a response?</li>
            </ul>
            <p>Ask about a waitlist or another local referral if the provider cannot help right away.</p>
          </section>
          <section id="prepare" className="card stack renter-guide-section">
            <h2>What to have ready</h2>
            <p>The provider can tell you what it needs. Start by gathering your lease if you have one, a recent rent statement or balance, and any notice with a date or deadline. Keep a copy of any application and write down who you spoke with.</p>
            <p>Send documents through the provider’s designated application channel.</p>
          </section>
          <section id="help-soon" className="card stack renter-guide-section">
            <h2>If you need help soon</h2>
            <p><a href="tel:211">Call 211</a> about local rent, utility, and shelter options. If you have an eviction notice or court date, tell the person you contact about the deadline and ask about local legal help.</p>
            <a href={emergencyRentHelpUrl}>Read the USAGov guide to emergency rent assistance</a>
            <a href="https://www.usa.gov/eviction-and-foreclosure">Find eviction resources on USAGov</a>
          </section>
        </div>
      )}

      {page === "privacy" && (
        <div className="stack">
          <div className="notice-banner" role="note">
            <strong>Share application information directly with your provider.</strong> HousingBridge’s product demo accepts fictional applicant information only.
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
              While signed in, you can generate a single-use sandbox return key (valid for 7 days) on <Link href="/account">Account</Link> to return after signing out. The raw key is generated on the server, displayed only when issued alongside its UTC expiration timestamp, kept out of URLs and logs, and stored solely as a cryptographic digest in local SQLite (<code>account_return_keys</code>). Issuing a replacement key revokes any prior unused key for that account, unused keys expire automatically after 7 days, and signing in with a valid key consumes it immediately and starts a fresh revocable session for the same sample account. Sample account access uses synthetic presets or a sandbox return key.
            </p>
            <p>
              Simulated email/phone verification state, revocable 24-hour sessions, per-account workspace state (such as synthetic workspace tour completion), synthetic applicant profile presets, simulated identity verification scenario statuses (without document uploads, cameras, biometrics, or hosted provider calls), account-scoped synthetic application drafts, optional built-in sample supporting-document fixture selections, simulated submission receipts, and applicant-initiated synthetic landlord verification requests, withdrawals, resend history, and landlord responses (storing only sample lease and arrears details separately from immutable receipts, without real file uploads or live agency transmission) are stored in local SQLite (<code>sandbox_accounts</code>, <code>account_sessions</code>, <code>account_workspace_state</code>, <code>applicant_profiles</code>, <code>applicant_identity_verifications</code>, <code>account_application_drafts</code>, and <code>landlord_verification_requests</code> tables) using a separate <code>HttpOnly</code>, <code>SameSite=Lax</code> cookie (<code>hb_account_session</code>, <code>Secure</code> in production). Active sessions are never silently replaced by a new enrolment or return-key submission, and account sessions remain strictly separate from anonymous draft sessions (<code>hb_draft_session</code>). Signing out revokes the server-side session immediately.
            </p>
          </section>

          <section className="card stack">
            <h2>Pilot sign-in and contact details</h2>
            <p>
              When pilot sign-in is enabled, Supabase Auth stores your pilot email address and verification status.
              If you choose Google sign-in, Google handles the sign-in prompt. If SMS verification is enabled
              and you request a code, Supabase and the configured SMS provider process your phone number.
              The pilot session uses an HttpOnly cookie scoped to the pilot. Sample rental applications
              use a separate sandbox account.
            </p>
          </section>


          <section className="card stack">
            <h2>First-party URL parameters and browser-only simulations</h2>
            <p>
              The public directory puts the selected state in its URL (for example, <code>/find-assistance?state=NE</code>). The demo directory also uses URL parameters for its fictional county and ZIP code filters.
            </p>
            <p>
              Other interactive features—including the identity verification result selector, preliminary eligibility screener, and support chat canned messages—operate with synthetic fixtures in browser memory and do not send credentials, files, or messages to external government or commercial services.
            </p>
          </section>

          <section className="card stack">
            <h2>Fictional programmes and prohibited inputs</h2>
            <ul>
              <li>Agencies listed in the product demo are fictional. The public directory links to real providers.</li>
              <li>Use fictional information in the product demo. Account sign-in uses your email as described above.</li>
              <li>Eligibility screening outputs and simulated submission confirmations carry no legal or financial effect.</li>
            </ul>
          </section>
        </div>
      )}

      {page === "about" && (
        <div className="card stack">
          <h2>How HousingBridge helps</h2>
          <p>
            The directory helps renters find housing providers and local support. Providers handle applications and make their own eligibility and funding decisions.
          </p>
          <div className="actions">
            <Link className="button" href="/find-assistance">Browse housing resources</Link>
          </div>
        </div>
      )}

      {page === "terms" && (
        <div className="card stack">
          <h2>Provider information</h2>
          <p>
            Contact the provider to confirm program rules, funding, and application dates. The optional product demo uses fictional records and simulated submissions.
          </p>
        </div>
      )}

      {page === "contact" && (
        <div className="stack">
          <section id="housing-counseling" className="card stack renter-guide-section">
            <h2>Speak to a housing counselor</h2>
            <p>Find a HUD-approved counseling agency or call HUD’s referral line for help locating one near you.</p>
            <div className="actions">
              <a className="button" href={counselorDirectory}>Find a housing counselor</a>
              <a href="tel:+18005694287">Call 800-569-4287</a>
            </div>
          </section>
          <section id="housingbridge-support" className="card stack renter-guide-section">
            <h2>HousingBridge customer support</h2>
            {supportChatUrl ? (
              <>
                <p>Message the team about navigating HousingBridge or using your account. The chat opens on Crisp. Keep passwords, sign-in codes, and application documents out of the conversation.</p>
                <a className="button" href={supportChatUrl} rel="noreferrer">Chat with HousingBridge support</a>
              </>
            ) : (
              <p>Live messaging with the HousingBridge team is currently unavailable. The site guide and FAQs cover finding resources, applying with a provider, and using your account.</p>
            )}
            <div className="actions"><Link href="/faq">Read the FAQs</Link><Link href="/how-it-works">Read the renter’s guide</Link></div>
          </section>
          <section className="card stack">
            <h2>Get connected with 211</h2>
            <p>Ask 211 about help with rent, utilities, emergency shelter, and other services in your area.</p>
            <div className="actions"><a className="button" href="tel:211">Call 211</a><a href={housingHelpUrl}>Find your local 211 online</a></div>
          </section>
        </div>
      )}
    </div>
  );
}
