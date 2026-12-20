import { redirect } from "next/navigation";
import Link from "next/link";
import { isHostedProofbench, submitHostedSample } from "@/features/proofbench/sandbox";
import { getProofbenchCheck, localProofbenchSettings, openProofbenchCheck, readProofbenchStatus } from "./proofbench";
import { requireSandboxRole } from "./session";

const identityPath = "/workspace/applicant/identity";
const labels = {
  created: "Ready to start",
  in_progress: "In progress",
  processing: "Processing",
  needs_review: "Awaiting review",
  reviewed: "Review completed without approval",
  approved: "Approved",
  retry_required: "Retry requested",
  expired: "Expired",
};

async function startProofbench(form: FormData) {
  "use server";
  const { account, session } = await requireSandboxRole("applicant");
  if (form.get("sessionId") !== session.sessionId) redirect(identityPath + "?proofbench=unavailable");
  if (await isHostedProofbench()) {
    try {
      await submitHostedSample(account.id);
    } catch {
      redirect(identityPath + "?proofbench=unavailable");
    }
    redirect(identityPath);
  }
  const settings = await localProofbenchSettings();
  if (!settings) redirect(identityPath + "?proofbench=unavailable");
  let destination: string | null;
  try {
    destination = await openProofbenchCheck(settings, account.id);
  } catch {
    redirect(identityPath + "?proofbench=unavailable");
  }
  redirect(destination ?? identityPath);
}

export async function ProofbenchView({ accountId, sessionId, notice }: { accountId: string; sessionId: string; notice?: string }) {
  if (await isHostedProofbench()) {
    const status = await readProofbenchStatus(accountId);
    return (
      <section className="card stack" aria-labelledby="proofbench-heading">
        <h2 id="proofbench-heading">Proofbench identity check</h2>
        <p>This sandbox uses built-in fictional evidence. It never asks for your ID, selfie, or personal details.</p>
        <p>Check status: <strong>{status === "not_started" ? "Not started" : status === "unavailable" ? "Service unavailable" : labels[status]}</strong></p>
        {notice === "unavailable" && <p role="status">The sample check could not be sent. Please try again.</p>}
        {(status === "not_started" || status === "retry_required") && (
          <form action={startProofbench}>
            <input type="hidden" name="sessionId" value={sessionId} />
            <button className="button" type="submit">Send sample identity for review</button>
          </form>
        )}
        <Link href="/workspace/applicant/draft/review">Return to application review</Link>
      </section>
    );
  }
  const settings = await localProofbenchSettings();
  if (!settings) return null;

  const check = await getProofbenchCheck(settings, accountId).catch(() => undefined);
  const status = check?.status;
  const canOpen = check === null || status === "created" || status === "in_progress" || status === "expired" || status === "retry_required" || status === "reviewed";

  return (
    <section className="card stack" aria-labelledby="proofbench-heading">
      <h2 id="proofbench-heading">Proofbench identity check</h2>
      <p>Use synthetic records and sample images in Proofbench. After submitting, return here and refresh to see the reviewer’s status.</p>
      <p>Check status: <strong>{status ? labels[status] : check === null ? "Not started" : "Service unavailable"}</strong></p>
      {notice === "unavailable" && <p role="status">The check couldn’t open. Refresh this page and try again.</p>}
      {canOpen && (
        <form action={startProofbench}>
          <input type="hidden" name="sessionId" value={sessionId} />
          <button className="button" type="submit">{status === "in_progress" ? "Resume in Proofbench" : "Open Proofbench"}</button>
        </form>
      )}
    </section>
  );
}
