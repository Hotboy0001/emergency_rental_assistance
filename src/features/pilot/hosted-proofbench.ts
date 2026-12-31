import { createHmac, randomBytes } from "node:crypto";
import { stagingDatabase } from "@/lib/staging-demo-store";
import { getPilotSettings } from "./config";
import { verifyHostedResult } from "./hosted-proofbench-result";

export const pilotPresets = { avery: "Avery Morgan", averyFull: "Avery James Morgan" } as const;
export const pilotPrograms = ["harbor", "cedar", "oakridge"] as const;
export type PilotPreset = keyof typeof pilotPresets;
export type PilotProgram = typeof pilotPrograms[number];
export type PilotDraft = { preset: PilotPreset; program: PilotProgram; identity_revision: number;
  version: number; status: "draft" | "submitted"; proofbench_check_id: string | null };
export function validPreset(value: unknown): value is PilotPreset {
  return typeof value === "string" && Object.hasOwn(pilotPresets, value);
}
export function validProgram(value: unknown): value is PilotProgram {
  return typeof value === "string" && pilotPrograms.includes(value as PilotProgram);
}
export function hostedSettings() {
  const pilot = getPilotSettings();
  const origin = process.env.HB_PROOFBENCH_HOSTED_ORIGIN ?? "";
  const serviceKey = process.env.HB_PROOFBENCH_SERVICE_KEY ?? "";
  const resultKey = process.env.HB_PROOFBENCH_HOSTED_RESULT_KEY ?? "";
  const ssoKey = process.env.HB_PROOFBENCH_REVIEW_SSO_KEY ?? "";
  if (!pilot || pilot.origin !== "https://housingbridge-staging.vercel.app" || !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin) ||
      [serviceKey, resultKey, ssoKey].some(key => Buffer.byteLength(key) < 32) ||
      new Set([serviceKey, resultKey, ssoKey]).size !== 3) return null;
  return { origin, serviceKey, resultKey, ssoKey, pilotOrigin: pilot.origin };
}
function database() {
  const sql = stagingDatabase();
  if (!sql) throw new Error("Staging database unavailable");
  return sql;
}
export async function getPilotDraft(userId: string): Promise<PilotDraft | null> {
  const sql = database();
  const [draft] = await sql<PilotDraft[]>`select preset,program,identity_revision,version,status,proofbench_check_id
    from housingbridge_staging.pilot_verification_drafts where user_id=${userId}::uuid`;
  return draft ?? null;
}
export async function savePilotDraft(userId: string, preset: PilotPreset, program: PilotProgram, version: number) {
  const sql = database();
  if (version === 0) {
    const rows = await sql`insert into housingbridge_staging.pilot_verification_drafts(user_id,preset,program,identity_revision,version)
      values (${userId}::uuid,${preset},${program},1,1) on conflict do nothing returning user_id`;
    return rows.length === 1;
  }
  const rows = await sql`update housingbridge_staging.pilot_verification_drafts set
    identity_revision=identity_revision+case when preset <> ${preset} then 1 else 0 end,
    preset=${preset},program=${program},version=version+1,updated_at=now()
    where user_id=${userId}::uuid and version=${version} and status='draft' returning user_id`;
  return rows.length === 1;
}
export async function submitPilotDraft(userId: string, version: number, checkId: string) {
  const sql = database();
  const rows = await sql`update housingbridge_staging.pilot_verification_drafts set status='submitted',
    proofbench_check_id=${checkId}::uuid,submitted_at=now(),updated_at=now(),version=version+1
    where user_id=${userId}::uuid and version=${version} and status='draft' returning user_id`;
  return rows.length === 1;
}
const reference = (id: string) => "hb-" + id;
const now = () => Math.floor(Date.now() / 1000);
function signedBody(key: string, purpose: string, claims: Record<string, unknown>) {
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const body = purpose + "." + payload;
  return body + "." + createHmac("sha256", key).update(body).digest("base64url");
}
export async function hostedRequest(userId: string, draft: PilotDraft, start = false) {
  const settings = hostedSettings();
  if (!settings) throw new Error("Proofbench unavailable");
  const response = await fetch(settings.origin + (start ? "/v2/start" : "/v2/status"), {
    method: "POST", headers: { Authorization: "Bearer " + settings.serviceKey, "Content-Type": "application/json" },
    body: JSON.stringify({ reference: reference(userId), revision: draft.identity_revision, ...(start ? { preset: draft.preset } : {}) }),
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new Error("Proofbench unavailable");
  const data = await response.json() as { token?: unknown; url?: unknown };
  const result = data.token === null && !start ? null : verifyHostedResult(data.token, settings.resultKey, settings.origin, userId, draft.identity_revision);
  if (!result && (start || data.token !== null)) throw new Error("Invalid Proofbench result");
  let url: string | null = null;
  if (data.url != null) {
    if (typeof data.url !== "string") throw new Error("Invalid invitation");
    const destination = new URL(data.url);
    if (destination.origin !== settings.origin || destination.pathname !== "/apply" || destination.search ||
        !/^#[A-Za-z0-9_-]{43}$/.test(destination.hash)) throw new Error("Invalid invitation");
    url = destination.href;
  }
  return { result, url };
}
export function reviewerUrl(userId: string) {
  const settings = hostedSettings();
  if (!settings) throw new Error("Proofbench unavailable");
  const issued = now();
  const token = signedBody(settings.ssoKey, "hb-review-v1", { aud: settings.origin, sub: userId,
    nonce: randomBytes(32).toString("base64url"), iat: issued, exp: issued + 60 });
  return settings.origin + "/review#" + token;
}
