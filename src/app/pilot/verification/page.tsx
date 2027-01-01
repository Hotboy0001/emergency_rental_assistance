import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getPilotActionAuth, getPilotUser } from "@/features/pilot/server";
import { isHostedVerificationReviewer as isHostedReviewer } from "@/features/pilot/hosted-database";
import { getPilotDraft, hostedRequest, hostedSettings, pilotPresets, pilotPrograms, reviewerUrl,
  savePilotDraft, submitPilotDraft, validPreset, validProgram } from "@/features/pilot/hosted-proofbench";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const path = "/pilot/verification";
async function actionUser(form: FormData) {
  const pilot = await getPilotActionAuth();
  if (!pilot || !hostedSettings()) redirect("/pilot");
  const { data: { user }, error } = await pilot.supabase.auth.getUser();
  if (error || !user || user.id !== form.get("userId")) redirect(path + "?notice=stale");
  return user;
}
function versionOf(form: FormData) {
  const value = form.get("version");
  return typeof value === "string" && /^(0|[1-9]\d{0,8})$/.test(value) ? Number(value) : -1;
}
async function save(form: FormData) {
  "use server";
  const user = await actionUser(form);
  const preset = form.get("preset"), program = form.get("program"), version = versionOf(form);
  if (!validPreset(preset) || !validProgram(program) || version < 0) redirect(path + "?notice=invalid");
  let saved = false;
  try { saved = await savePilotDraft(user.id, preset, program, version); } catch { redirect(path + "?notice=unavailable"); }
  redirect(path + (saved ? "?notice=saved" : "?notice=conflict"));
}
async function start(form: FormData) {
  "use server";
  const user = await actionUser(form);
  let url: string | null = null;
  try {
    const draft = await getPilotDraft(user.id);
    if (draft?.status === "draft" && draft.version === versionOf(form)) url = (await hostedRequest(user.id, draft, true)).url;
  } catch { redirect(path + "?notice=unavailable"); }
  redirect(url ?? path + "?notice=refresh");
}
async function submit(form: FormData) {
  "use server";
  const user = await actionUser(form);
  let submitted = false;
  try {
    const draft = await getPilotDraft(user.id);
    const phone = user.factors?.some(f => f.factor_type === "phone" && f.status === "verified");
    if (draft?.status === "draft" && draft.version === versionOf(form) && user.email_confirmed_at &&
        (draft.program !== "oakridge" || phone) && form.get("declaration") === "yes") {
      const { result } = await hostedRequest(user.id, draft);
      if (result?.status === "approved") submitted = await submitPilotDraft(user.id, draft.version, result.id);
    }
  } catch { redirect(path + "?notice=unavailable"); }
  redirect(path + (submitted ? "?notice=submitted" : "?notice=verification"));
}
async function review(form: FormData) {
  "use server";
  const user = await actionUser(form);
  if (!user.email_confirmed_at || !await isHostedReviewer(user.id)) redirect(path + "?notice=stale");
  redirect(reviewerUrl(user.id));
}
const notices: Record<string, string> = {
  saved: "Synthetic draft saved.", submitted: "Simulated application submitted.",
  stale: "Your sign-in changed. Please reload.", invalid: "Choose valid sample values.",
  conflict: "Another tab changed your draft. Reload and try again.", refresh: "Check the latest verification status.",
  unavailable: "Proofbench or staging storage is temporarily unavailable. Your saved draft is preserved.",
  verification: "Complete the required checks and declaration before submitting.",
};
export default async function VerificationPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  if (!hostedSettings()) notFound();
  const user = await getPilotUser();
  if (!user) redirect("/pilot");
  const { notice } = await searchParams;
  let draft: Awaited<ReturnType<typeof getPilotDraft>> = null;
  let status = "not_started";
  try {
    draft = await getPilotDraft(user.id);
    if (draft) status = (await hostedRequest(user.id, draft)).result?.status ?? "not_started";
  } catch { status = "unavailable"; }
  const canReview = Boolean(user.email_confirmed_at && await isHostedReviewer(user.id).catch(() => false));
  const phone = Boolean(user.factors?.some(f => f.factor_type === "phone" && f.status === "verified"));
  const version = draft?.version ?? 0;
  const hidden = <><input type="hidden" name="userId" value={user.id} /><input type="hidden" name="version" value={version} /></>;
  const percent = 25 + (draft ? 25 : 0) + (status === "approved" ? 40 : 0) +
    (draft && user.email_confirmed_at && (draft.program !== "oakridge" || phone) ? 10 : 0);
  return <div className="container narrow page stack">
    <p className="eyebrow">HousingBridge · Synthetic staging</p><h1>Application verification</h1>
    <p>Use fictional presets only. Proofbench reviews the sample document and selfie. Your draft stays saved while review is pending.</p>
    {notice && Object.hasOwn(notices, notice) && <p className="notice-banner" role="status">{notices[notice]}</p>}
    <section className="card stack"><h2>Verification progress · {percent}%</h2>
      <progress max={100} value={percent} aria-label="Verification progress" />
      <p>Email: {user.email_confirmed_at ? "Verified" : "Required"} · Phone: {phone ? "Verified" : "Not verified"}</p>
      <p>Proofbench: <strong>{status.replaceAll("_", " ")}</strong></p></section>
    {draft?.status === "submitted" ? <p>Simulated submission complete.</p> : <>
      <form action={save} className="card stack">{hidden}<h2>Save synthetic draft</h2>
        <label>Sample identity <select name="preset" defaultValue={draft?.preset ?? "avery"}>
          {Object.entries(pilotPresets).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label><p>Sample birth date 1990-04-12 · Sample address 100 Sample Way, Ohio</p>
        <label>Programme <select name="program" defaultValue={draft?.program ?? "harbor"}>
          {pilotPrograms.map(p => <option key={p} value={p}>{p}</option>)}
        </select></label><button className="button">Save draft</button></form>
      {draft && <><section className="card stack"><h2>Proofbench verification</h2>
        {["not_started", "created", "in_progress", "retry_required", "expired", "unavailable"].includes(status) &&
          <form action={start}>{hidden}<button className="button">{status === "retry_required" || status === "expired" ? "Start a retake" : "Start or resume verification"}</button></form>}
        <Link href={path}>Refresh verification status</Link></section>
        <form action={submit} className="card stack">{hidden}<label><input type="checkbox" name="declaration" value="yes" required /> I confirm this is a synthetic application.</label>
          <button className="button" disabled={status !== "approved" || !user.email_confirmed_at || (draft.program === "oakridge" && !phone)}>Submit simulated application</button></form></>}
    </>}
    {canReview && <form action={review}><input type="hidden" name="userId" value={user.id} /><button className="button secondary">Open Proofbench reviewer dashboard</button></form>}
    <Link href="/pilot/account">Back to pilot account and phone verification</Link>
  </div>;
}
