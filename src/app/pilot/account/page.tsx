import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { signOutPilot } from "@/features/pilot/actions";
import { PilotCodeForm } from "@/features/pilot/code-form";
import { getPilotSettings } from "@/features/pilot/config";
import { getPilotUser } from "@/features/pilot/server";
import { isHostedProofbench, isHostedReviewer } from "@/features/proofbench/sandbox";
import { pilotEntryContext } from "@/features/pilot/entry-context";
import { hostedSettings } from "@/features/pilot/hosted-proofbench";

export const dynamic = "force-dynamic";

export default async function PilotAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; state?: string; topic?: string }>;
}) {
  const settings = getPilotSettings();
  if (!settings) notFound();
  const user = await getPilotUser();
  if (!user) redirect("/pilot");
  const { notice, state, topic } = await searchParams;
  const context = pilotEntryContext(state, topic);
  const resourceUrl = context.topic === "shelter" ? "https://www.usa.gov/emergency-housing"
    : context.topic === "affordable" ? "https://www.usa.gov/rental-housing-programs"
      : `/find-assistance${context.state ? `?state=${context.state}` : ""}`;
  const phoneVerified = user.factors?.some((factor) => factor.factor_type === "phone" && factor.status === "verified");
  const canReview = user.email_confirmed_at && await isHostedProofbench() &&
    await isHostedReviewer(user.id).catch(() => false);
  const verificationSteps = [
    {
      key: "account",
      label: "Account created",
      detail: "Your HousingBridge pilot account is active.",
      complete: true,
    },
    {
      key: "email",
      label: "Email address",
      detail: user.email_confirmed_at ? "Confirmed with your sign-in code." : "Confirm the code sent to your inbox.",
      complete: Boolean(user.email_confirmed_at),
    },
    {
      key: "phone",
      label: "Phone number",
      detail: phoneVerified
        ? "Confirmed with a verification text."
        : settings.phoneEnabled
          ? "Optional for pilot access; verify when SMS is enabled."
          : "Optional for pilot access in this synthetic preview.",
      complete: Boolean(phoneVerified),
    },
  ] as const;
  const completedChecks = verificationSteps.filter((step) => step.complete).length;
  const verificationPercent = Math.round((completedChecks / verificationSteps.length) * 100);

  return (
    <div className="container pilot-dashboard page stack">
      <header className="pilot-dashboard-header">
        <div>
          <p className="eyebrow">Your account</p>
          <h1>Keep your application moving.</h1>
          <p className="lede">See what is verified now and what comes next. This dashboard tracks account access checks; your synthetic application and Proofbench review remain separate steps.</p>
        </div>
        <span className="pilot-account-mark" aria-hidden="true">HB</span>
      </header>
      {notice === "sign-out" && <p role="alert">Sign-out could not be completed. Please try again.</p>}
      {context.topic && <section className="card stack">
        <h2>Continue to your resources</h2>
        <Link className="button" href={resourceUrl}>
          {context.topic === "shelter" ? "Find emergency shelter" : context.topic === "affordable" ? "Find affordable housing" : `Find rental help${context.state ? ` in ${context.state}` : ""}`}
        </Link>
      </section>}
      <section className="pilot-progress-hero" aria-labelledby="pilot-progress-heading">
        <div className="pilot-progress-copy">
          <p className="eyebrow">Account verification</p>
          <h2 id="pilot-progress-heading">{verificationPercent}% complete</h2>
          <p>{completedChecks} of {verificationSteps.length} account checks are complete.</p>
        </div>
        <div className="pilot-progress-ring" aria-hidden="true">
          <span>{verificationPercent}%</span>
        </div>
        <progress value={verificationPercent} max={100} aria-label="Account verification progress" />
      </section>

      <div className="pilot-dashboard-grid">
        <section className="card stack" aria-labelledby="verification-steps-heading">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow">Your checklist</p>
              <h2 id="verification-steps-heading">Verification status</h2>
            </div>
            <span className="badge status-open">Live status</span>
          </div>
          <ol className="pilot-checklist">
            {verificationSteps.map((step, index) => (
              <li key={step.key} className={step.complete ? "is-complete" : ""}>
                <span className="pilot-step-number" aria-hidden="true">{step.complete ? "✓" : index + 1}</span>
                <span><strong>{step.label}</strong><small>{step.detail}</small></span>
                <span className={`badge ${step.complete ? "status-open" : "status-limited"}`}>{step.complete ? "Verified" : "Next"}</span>
              </li>
            ))}
          </ol>
          <p className="field-hint">Signed in as <strong>{user.email}</strong></p>
        </section>

        <section className="card stack" aria-labelledby="next-steps-heading">
          <p className="eyebrow">Continue when ready</p>
          <h2 id="next-steps-heading">Next steps</h2>
          <p>After account checks, complete your synthetic applicant details and send the built-in identity record to Proofbench for review.</p>
          {hostedSettings() && <Link className="button" href="/pilot/verification">Open application verification</Link>}
          {settings.phoneEnabled && !phoneVerified && (
            <div className="pilot-phone-panel">
              <h3>Verify your phone</h3>
              <p>Phone verification is optional for pilot access.</p>
              <PilotCodeForm key={user.id} userId={user.id} />
            </div>
          )}
          {canReview && <>
            <Link className="button" href="/pilot/proofbench">Open Proofbench review queue</Link>
            <p className="field-hint">The queue fills after a synthetic applicant sends a built-in identity record.</p>
          </>}
          <Link className="button secondary" href="/find-assistance">Browse rental resources</Link>
          <form action={signOutPilot}>
            <input type="hidden" name="userId" value={user.id} />
            <button className="button secondary" type="submit">Sign out of pilot</button>
          </form>
        </section>
      </div>

      <p className="notice-banner" role="note"><strong>Synthetic preview:</strong> no real application, identity document, eligibility decision, or payment is created from this pilot account.</p>
    </div>
  );
}
