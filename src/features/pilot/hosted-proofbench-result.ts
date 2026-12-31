import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyHostedResult(token: unknown, key: string, origin: string, userId: string, revision: number,
  time = Math.floor(Date.now() / 1000)) {
  if (Buffer.byteLength(key) < 32 || typeof token !== "string" || token.length > 2048) return null;
  const match = /^pb-hosted-v1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return null;
  const expected = createHmac("sha256", key).update("pb-hosted-v1." + match[1]).digest();
  const supplied = Buffer.from(match[2], "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const c = JSON.parse(Buffer.from(match[1], "base64url").toString());
    if (c.iss !== origin || c.aud !== "housingbridge-staging" || c.reference !== "hb-" + userId || c.revision !== revision ||
        typeof c.checkId !== "string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(c.checkId) ||
        !Number.isSafeInteger(c.iat) || !Number.isSafeInteger(c.exp) || c.iat > time || c.exp <= time || c.exp - c.iat !== 300 ||
        !["created","in_progress","processing","needs_review","approved","retry_required","expired"].includes(c.status)) return null;
    if (c.status === "approved" && (!Number.isSafeInteger(c.approvedAt) || !Number.isSafeInteger(c.validUntil) ||
        c.approvedAt > time || c.validUntil !== c.approvedAt + 90 * 86400 || c.validUntil <= time)) return null;
    return { id: c.checkId as string, status: c.status as string };
  } catch { return null; }
}
