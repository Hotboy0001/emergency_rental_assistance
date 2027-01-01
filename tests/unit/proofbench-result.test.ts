import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyProofbenchResult } from "../../src/features/accounts/proofbench-result";

const key = "synthetic-test-result-signing-key-0001";
const reference = "housingbridge-acct-example";
const id = "12345678-1234-1234-1234-123456789abc";
function token(overrides = {}) {
  const payload = Buffer.from(JSON.stringify({
    iss: "proofbench-sandbox", aud: "housingbridge-sandbox", reference, checkId: id,
    status: "approved", iat: 1000, exp: 1300, ...overrides,
  })).toString("base64url");
  const sig = createHmac("sha256", key).update("pb-result-v1." + payload).digest("base64url");
  return "pb-result-v1." + payload + "." + sig;
}

describe("Proofbench signed results", () => {
  it("accepts a current result for the exact applicant", () => {
    expect(verifyProofbenchResult(token(), key, reference, 1100)).toEqual({ id, status: "approved" });
  });
  it("rejects tampering, wrong keys, references, audience, expiry and unknown statuses", () => {
    expect(verifyProofbenchResult(token() + "x", key, reference, 1100)).toBeNull();
    expect(verifyProofbenchResult(token(), "other-key-".repeat(4), reference, 1100)).toBeNull();
    expect(verifyProofbenchResult(token(), key, "another", 1100)).toBeNull();
    expect(verifyProofbenchResult(token({ aud: "other" }), key, reference, 1100)).toBeNull();
    expect(verifyProofbenchResult(token(), key, reference, 1300)).toBeNull();
    expect(verifyProofbenchResult(token({ status: "unknown" }), key, reference, 1100)).toBeNull();
    expect(verifyProofbenchResult(token({ iat: 1200, exp: 1500 }), key, reference, 1100)).toBeNull();
  });
});
