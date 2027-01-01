import { headers } from "next/headers";
import { isHostedProofbench, readHostedCheck } from "@/features/proofbench/sandbox";
import { verifyProofbenchResult } from "./proofbench-result";

const statuses = ["created", "in_progress", "processing", "needs_review", "reviewed", "approved", "retry_required", "expired"] as const;
type ProofbenchStatus = typeof statuses[number];
type Check = { id: string; status: ProofbenchStatus };
type Settings = { origin: string; key: string };
const idPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export async function localProofbenchSettings(): Promise<Settings | null> {
  const key = process.env.HB_PROOFBENCH_OPERATOR_KEY?.trim();
  if (!key || process.env.VERCEL === "1") return null;
  const host = (await headers()).get("host") ?? "";
  if (!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host)) return null;
  try {
    const origin = new URL(process.env.HB_IDENTITY_PROVIDER_URL ?? "");
    if (origin.origin !== "http://127.0.0.1:" + origin.port || origin.href !== origin.origin + "/") return null;
    return { origin: origin.origin, key };
  } catch {
    return null;
  }
}

async function request(settings: Settings, path: string, init?: RequestInit) {
  return fetch(settings.origin + path, {
    ...init,
    headers: { Authorization: "Bearer " + settings.key, ...init?.headers },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
}

function parseCheck(value: { id?: unknown; status?: unknown }): Check {
  if (typeof value?.id !== "string" || !idPattern.test(value.id)
      || !statuses.includes(value.status as ProofbenchStatus)) throw new Error("Invalid Proofbench check");
  return { id: value.id, status: value.status as ProofbenchStatus };
}

function referenceFor(accountId: string) {
  return "housingbridge-" + accountId;
}

export async function getProofbenchCheck(settings: Settings, accountId: string) {
  const response = await request(settings, "/v1/checks/by-reference/" + encodeURIComponent(referenceFor(accountId)));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Proofbench status unavailable");
  return parseCheck(await response.json());
}

export async function readProofbenchStatus(accountId: string) {
  try {
    if (await isHostedProofbench()) return (await readHostedCheck(accountId))?.status ?? "not_started";
    const settings = await localProofbenchSettings();
    if (!settings) return "unavailable";
    const key = process.env.HB_PROOFBENCH_RESULT_SIGNING_KEY?.trim();
    if (!key) return "unavailable";
    const reference = referenceFor(accountId);
    const response = await request(settings, "/v1/checks/by-reference/" + encodeURIComponent(reference) + "/result");
    if (response.status === 404) return "not_started";
    if (!response.ok) return "unavailable";
    const result = verifyProofbenchResult((await response.json()).token, key, reference);
    return result?.status ?? "unavailable";
  } catch {
    return "unavailable";
  }
}

export async function openProofbenchCheck(settings: Settings, accountId: string): Promise<string | null> {
  let check = await getProofbenchCheck(settings, accountId);
  const reference = referenceFor(accountId);
  if (!check || check.status === "expired" || check.status === "retry_required" || check.status === "reviewed") {
    const response = await request(settings, "/v1/checks", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": reference + "-" + (check?.id ?? "first") },
      body: JSON.stringify({ customer_reference: reference }),
    });
    if (!response.ok) throw new Error("Proofbench check unavailable");
    check = parseCheck(await response.json());
  }

  const destination = new URL("/apply", settings.origin);
  destination.searchParams.set("check", check.id);
  if (check.status === "in_progress") return destination.href;
  if (check.status !== "created") return null;

  const response = await request(settings, "/v1/checks/" + check.id + "/invitation", { method: "POST" });
  if (!response.ok) throw new Error("Proofbench invitation unavailable");
  const { url } = await response.json();
  if (typeof url !== "string" || !url.startsWith(destination.href + "#")) throw new Error("Invalid Proofbench invitation");
  const token = url.slice(destination.href.length + 1);
  if (!/^[a-zA-Z0-9_-]{20,80}$/.test(token)) throw new Error("Invalid Proofbench invitation token");
  destination.hash = token;
  return destination.href;
}
