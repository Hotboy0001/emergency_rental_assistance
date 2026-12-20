import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { signOutPilot } from "@/features/pilot/actions";
import { PilotCodeForm } from "@/features/pilot/code-form";
import { getPilotAuth } from "@/features/pilot/server";
import { isHostedProofbench, isHostedReviewer } from "@/features/proofbench/sandbox";

export const dynamic = "force-dynamic";

export default async function PilotAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const pilot = await getPilotAuth(false);
  if (!pilot) notFound();
  const { data: { user }, error } = await pilot.supabase.auth.getUser();
  if (error || !user) redirect("/pilot");
  const { notice } = await searchParams;
  const phoneVerified = user.factors?.some((factor) => factor.factor_type === "phone" && factor.status === "verified");
  const canReview = user.email_confirmed_at && await isHostedProofbench() &&
    await isHostedReviewer(user.id).catch(() => false);

  return (
    <div className="container narrow page stack">
      <h1>Your HousingBridge pilot account</h1>
      {notice === "sign-out" && <p role="alert">Sign-out could not be completed. Please try again.</p>}
      <section className="card stack">
        <h2>Contact verification</h2>
        <dl className="meta-list">
          <div>
            <dt>Email</dt>
            <dd>{user.email} {user.email_confirmed_at && <span className="badge status-open">Verified</span>}</dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>{phoneVerified ? "Verified" : "Unverified"}</dd>
          </div>
        </dl>
        {pilot.settings.phoneEnabled && !phoneVerified && (
          <>
            <h3>Verify phone by text</h3>
            <p>Phone verification is optional for pilot access.</p>
            <PilotCodeForm key={user.id} userId={user.id} />
          </>
        )}
      </section>
      <div className="actions">
        {canReview && <Link className="button" href="/pilot/proofbench">Open Proofbench review queue</Link>}
        <Link className="button secondary" href="/find-assistance">Browse rental resources</Link>
        <form action={signOutPilot}>
          <input type="hidden" name="userId" value={user.id} />
          <button className="button secondary" type="submit">Sign out of pilot</button>
        </form>
      </div>
    </div>
  );
}
