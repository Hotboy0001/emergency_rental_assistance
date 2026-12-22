import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";
import { isUuid } from "@/features/drafts/config";
import { getPilotSettings } from "@/features/pilot/config";
import { getPilotActionAuth, getPilotUser } from "@/features/pilot/server";
import { decideHostedCheck, isHostedProofbench, isHostedReviewer, pendingHostedChecks } from "@/features/proofbench/sandbox";

export const dynamic = "force-dynamic";

const queuePath = "/pilot/proofbench";

async function requireReviewer(write = false) {
  if (!getPilotSettings() || !await isHostedProofbench()) notFound();
  let user;
  if (write) {
    const pilot = await getPilotActionAuth();
    if (!pilot) forbidden();
    const result = await pilot.supabase.auth.getUser();
    user = result.error ? null : result.data.user;
  } else {
    user = await getPilotUser();
  }
  if (!user) redirect("/pilot");
  if (!user.email_confirmed_at || !await isHostedReviewer(user.id)) forbidden();
  return user.id;
}

async function reviewSample(form: FormData) {
  "use server";
  const reviewerId = await requireReviewer(true);
  if (form.get("reviewerId") !== reviewerId) redirect(`${queuePath}?notice=stale`);
  const checkId = form.get("checkId");
  const decision = form.get("decision");
  if (!isUuid(checkId) || (decision !== "approved" && decision !== "retry_required")) {
    redirect(`${queuePath}?notice=invalid`);
  }
  const updated = await decideHostedCheck(checkId, reviewerId, decision);
  redirect(`${queuePath}?notice=${updated ? decision : "conflict"}`);
}

const messages: Record<string, string> = {
  approved: "Sample identity approved.",
  retry_required: "Retake requested.",
  conflict: "That check has already changed. Review the current queue.",
  invalid: "Choose an available check and a review decision.",
  stale: "Your reviewer account changed. Review the current queue before deciding.",
};

export default async function ProofbenchReviewPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const reviewerId = await requireReviewer();
  const [checks, { notice }] = await Promise.all([pendingHostedChecks(), searchParams]);
  return (
    <div className="container narrow page stack">
      <h1>Proofbench review queue</h1>
      <p>Review built-in fictional identity records from the HousingBridge sandbox.</p>
      {notice && Object.hasOwn(messages, notice) && <p role="status">{messages[notice]}</p>}
      {checks.length === 0 && (
        <section className="card stack" aria-labelledby="proofbench-empty-heading">
          <h2 id="proofbench-empty-heading">Nothing is waiting yet</h2>
          <p>This is the reviewer queue. To create a check, open the synthetic applicant sign-in, complete the sample profile, then choose <strong>Open simulated identity verification</strong> and send the built-in record for review.</p>
          <div className="actions">
            <Link className="button" href="/sign-in">Start a synthetic applicant check</Link>
            <Link className="button secondary" href="/pilot/account">Return to your pilot account</Link>
          </div>
        </section>
      )}
      {checks.map((check) => (
        <section className="card stack" key={check.id}>
          <h2>Sample identity check</h2>
          <p>Applicant reference <code>{check.account_id}</code></p>
          <p>Evidence: built-in sample identity record and matching sample ownership record.</p>
          <form action={reviewSample} className="actions">
            <input type="hidden" name="reviewerId" value={reviewerId} />
            <input type="hidden" name="checkId" value={check.id} />
            <button className="button" name="decision" value="approved">Approve sample identity</button>
            <button className="button secondary" name="decision" value="retry_required">Request a retake</button>
          </form>
        </section>
      ))}
      <Link href="/pilot/account">Return to your pilot account</Link>
    </div>
  );
}
