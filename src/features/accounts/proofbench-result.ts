import { createHmac, timingSafeEqual } from "node:crypto";

type ResultStatus = "created" | "in_progress" | "processing" | "needs_review" | "reviewed" | "approved" | "retry_required" | "expired";

export function verifyProofbenchResult(token: unknown, key: string, reference: string, now = Math.floor(Date.now() / 1000)) {
  if (Buffer.byteLength(key) < 32 || typeof token !== "string" || token.length > 2048) return null;
  const match = /^pb-result-v1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return null;
  const expected = createHmac("sha256", key).update("pb-result-v1." + match[1]).digest();
  const supplied = Buffer.from(match[2], "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const claims = JSON.parse(Buffer.from(match[1], "base64url").toString("utf8"));
    if (!claims || claims.iss !== "proofbench-sandbox" || claims.aud !== "housingbridge-sandbox" ||
        claims.reference !== reference || typeof claims.checkId !== "string" ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(claims.checkId) ||
        !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp) ||
        claims.iat > now || claims.exp <= now || claims.exp - claims.iat !== 300 ||
        !["created", "in_progress", "processing", "needs_review", "reviewed", "approved", "retry_required", "expired"].includes(claims.status)) return null;
    return { id: claims.checkId as string, status: claims.status as ResultStatus };
  } catch {
    return null;
  }
}
