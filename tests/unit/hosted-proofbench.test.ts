import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyHostedResult } from "../../src/features/pilot/hosted-proofbench-result";

const key = "synthetic-test-signing-key-".repeat(2);
const origin = "https://proofbench-test.onrender.com";
const user = "12345678-1234-1234-1234-123456789abc";
function token(overrides = {}) {
  const payload = Buffer.from(JSON.stringify({ iss: origin, aud: "housingbridge-staging", reference: "hb-" + user,
    revision: 2, checkId: user, status: "approved", approvedAt: 1000, validUntil: 1000 + 90 * 86400,
    iat: 1000, exp: 1300, ...overrides })).toString("base64url");
  const body = "pb-hosted-v1." + payload;
  return body + "." + createHmac("sha256", key).update(body).digest("base64url");
}
describe("hosted Proofbench results", () => {
  it("requires the current applicant, revision and unexpired approval", () => {
    expect(verifyHostedResult(token(), key, origin, user, 2, 1100)?.status).toBe("approved");
    expect(verifyHostedResult(token(), key, origin, user, 3, 1100)).toBeNull();
    expect(verifyHostedResult(token(), key, origin, "another", 2, 1100)).toBeNull();
    expect(verifyHostedResult(token({ validUntil: 1100 }), key, origin, user, 2, 1100)).toBeNull();
    expect(verifyHostedResult(token(), key, origin, user, 2, 1300)).toBeNull();
    expect(verifyHostedResult(token() + "x", key, origin, user, 2, 1100)).toBeNull();
  });
});
