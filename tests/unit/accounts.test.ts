import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Worker } from "node:worker_threads";
import { describe, expect, it } from "vitest";
import {
  accountCookieOptions,
  accountOnboardingPercent,
  calculateApplicantProfileProgress,
  isAccountPreset,
  isAuthProvider,
  isCompatibleLandlordDecisionNote,
  isReturnKeyFormat,
  listCompatibleLandlordNoteOptions,
  normalizeReturnKey,
  resolveDisplaySampleDocuments,
  sampleDraftDocumentCatalog,
  type SampleDraftDocumentsCatalog,
} from "../../src/features/accounts/config";
import { openAccountStore } from "../../src/features/accounts/store";
import { openDraftStore } from "../../src/features/drafts/store";

describe("sandbox account onboarding, verification, and sessions", () => {
  it("uses a hardened sandbox session cookie policy", () => {
    expect(accountCookieOptions(false)).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    expect(accountCookieOptions(true).secure).toBe(true);
  });

  it("fails closed when an account role changes or its account row is deleted", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-auth-invariants-"));
    const dbPath = join(dir, "auth-invariants.sqlite");
    const store = openAccountStore(dbPath);
    try {
      const applicant = store.enroll("avery-morgan", "google");
      const db = new DatabaseSync(dbPath);
      try {
        db.prepare("UPDATE sandbox_accounts SET role = 'landlord' WHERE id = ?").run(applicant.account.id);
      } finally {
        db.close();
      }
      expect(store.getApplicantProfile(applicant.token)).toEqual({ ok: false, reason: "role" });

      const deleted = new DatabaseSync(dbPath);
      try {
        deleted.prepare("DELETE FROM sandbox_accounts WHERE id = ?").run(applicant.account.id);
      } finally {
        deleted.close();
      }
      expect(store.resolveSession(applicant.token)).toBeUndefined();
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("validates synthetic presets, providers, and onboarding weights", () => {
    expect(isAccountPreset("avery-morgan")).toBe(true);
    expect(isAccountPreset("taylor-chen")).toBe(true);
    expect(isAccountPreset("custom-user")).toBe(false);

    expect(isAuthProvider("google")).toBe(true);
    expect(isAuthProvider("login-gov")).toBe(true);
    expect(isAuthProvider("unknown")).toBe(false);

    expect(accountOnboardingPercent({ emailVerified: false, phoneVerified: false })).toBe(10);
    expect(accountOnboardingPercent({ emailVerified: true, phoneVerified: false })).toBe(20);
    expect(accountOnboardingPercent({ emailVerified: true, phoneVerified: true })).toBe(30);
  });

  it("assigns distinct server-generated account IDs, enforces session bindings, and isolates accounts", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-accounts-"));
    const dbPath = join(dir, "accounts.sqlite");
    let now = 1_800_000_000;
    let store = openAccountStore(dbPath, { nowSeconds: () => now, sessionTtlSeconds: 3600 });

    try {
      const first = store.enroll("avery-morgan", "google");
      const second = store.enroll("avery-morgan", "google");
      const landlord = store.enroll("taylor-chen", "login-gov");

      expect(first.account.id).toMatch(/^acct-[0-9a-f-]{36}$/i);
      expect(second.account.id).toMatch(/^acct-[0-9a-f-]{36}$/i);
      expect(first.account.id).not.toBe(second.account.id);
      expect(first.account.role).toBe("applicant");
      expect(landlord.account.role).toBe("landlord");
      expect(first.account.emailVerified).toBe(false);
      expect(first.account.phoneVerified).toBe(false);

      // Missing, malformed, or mismatched session bindings must not mutate or sign out first's session
      expect(store.confirmEmail(first.token, null)).toEqual({ ok: false, reason: "invalid" });
      expect(store.confirmEmail(first.token, "not-a-uuid")).toEqual({ ok: false, reason: "invalid" });
      expect(store.confirmEmail(first.token, second.session.sessionId)).toEqual({
        ok: false,
        reason: "conflict",
      });
      expect(store.confirmPhone(first.token, second.session.sessionId)).toEqual({
        ok: false,
        reason: "conflict",
      });
      expect(store.signOut(first.token, "not-a-uuid")).toBe("invalid");
      expect(store.signOut(first.token, second.session.sessionId)).toBe("conflict");
      expect(store.resolveSession(first.token)?.account.emailVerified).toBe(false);
      expect(store.resolveSession(first.token)?.account.phoneVerified).toBe(false);

      // Idempotent simulated email & phone verification with matching session binding
      now += 10;
      const email1 = store.confirmEmail(first.token, first.session.sessionId);
      expect(email1.ok).toBe(true);
      if (email1.ok) {
        expect(email1.alreadyVerified).toBe(false);
        expect(email1.account.emailVerified).toBe(true);
      }

      now += 20;
      const email2 = store.confirmEmail(first.token, first.session.sessionId);
      expect(email2.ok).toBe(true);
      if (email2.ok) {
        expect(email2.alreadyVerified).toBe(true);
        expect(email2.account.emailVerifiedAt).toBe(email1.ok ? email1.account.emailVerifiedAt : null);
      }

      const phone1 = store.confirmPhone(first.token, first.session.sessionId);
      expect(phone1.ok).toBe(true);
      if (phone1.ok) {
        expect(phone1.alreadyVerified).toBe(false);
        expect(phone1.account.phoneVerified).toBe(true);
      }
      const phone2 = store.confirmPhone(first.token, first.session.sessionId);
      expect(phone2.ok).toBe(true);
      if (phone2.ok) {
        expect(phone2.alreadyVerified).toBe(true);
      }

      // Second enrolment with the same preset remains completely independent and unverified
      const secondResolved = store.resolveSession(second.token);
      expect(secondResolved?.account.emailVerified).toBe(false);
      expect(secondResolved?.account.phoneVerified).toBe(false);

      // Persists across database reopen
      store.close();
      store = openAccountStore(dbPath, { nowSeconds: () => now, sessionTtlSeconds: 3600 });
      const persisted = store.resolveSession(first.token);
      expect(persisted?.account.id).toBe(first.account.id);
      expect(persisted?.account.emailVerified).toBe(true);
      expect(persisted?.account.phoneVerified).toBe(true);

      // Cross-account and stale-rendering session revocation are rejected
      expect(
        store.revokeSession(first.token, second.session.sessionId, second.session.sessionId)
      ).toBe("conflict");
      expect(
        store.revokeSession(first.token, second.session.sessionId, first.session.sessionId)
      ).toBe("not-found");
      expect(store.resolveSession(second.token)).toBeDefined();

      // Secondary session on same account can be listed and revoked cleanly
      const extra = store.startSessionForAccount(first.account.id)!;
      const list = store.listSessions(first.token)!;
      expect(list).toHaveLength(2);
      expect(store.revokeSession(first.token, extra.sessionId, first.session.sessionId)).toBe(
        "revoked-other"
      );
      expect(store.resolveSession(extra.token)).toBeUndefined();
      expect(store.resolveSession(first.token)).toBeDefined();

      // Sign-out with matching session binding revokes current session immediately; fresh enrolment after sign-out gets a new ID
      expect(store.signOut(first.token, first.session.sessionId)).toBe("signed-out");
      expect(store.resolveSession(first.token)).toBeUndefined();
      expect(store.confirmEmail(first.token, first.session.sessionId)).toEqual({
        ok: false,
        reason: "session",
      });

      const freshAfterSignOut = store.enroll("avery-morgan", "google");
      expect(freshAfterSignOut.account.id).not.toBe(first.account.id);
      expect(freshAfterSignOut.account.emailVerified).toBe(false);

      // Expiration invalidates session even without sign-out
      now += 4000;
      expect(store.resolveSession(second.token)).toBeUndefined();
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("keeps account sessions and anonymous draft sessions completely separate in SQLite", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-sep-"));
    const dbPath = join(dir, "shared.sqlite");
    const drafts = openDraftStore(dbPath);
    const accounts = openAccountStore(dbPath);

    try {
      const draftToken = drafts.start("harbor");
      const draftOwner = drafts.session(draftToken)!.owner;
      expect(
        drafts.save(draftToken, 0, { months: 3, reason: "lost-income" }, { owner: draftOwner, draftId: "" })
      ).toBe("saved");

      const enrolled = accounts.enroll("avery-morgan", "google");
      expect(drafts.session(enrolled.token)).toBeUndefined();
      expect(accounts.resolveSession(draftToken)).toBeUndefined();

      // Signing out the account does not touch the anonymous draft session
      expect(accounts.signOut(enrolled.token, enrolled.session.sessionId)).toBe("signed-out");
      expect(drafts.read(draftToken)).toMatchObject({ months: 3, reason: "lost-income" });
    } finally {
      accounts.close();
      drafts.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("issues digest-only single-use return keys, enforces session bindings, and restores the original account", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-return-keys-"));
    const dbPath = join(dir, "accounts.sqlite");
    let now = 1_800_100_000;
    const store = openAccountStore(dbPath, {
      nowSeconds: () => now,
      sessionTtlSeconds: 3600,
      returnKeyTtlSeconds: 7200,
    });

    try {
      expect(normalizeReturnKey("  hbrk-1234abcd-2345bcde-3456cdef-4567890a  ")).toBe(
        "HBRK-1234ABCD-2345BCDE-3456CDEF-4567890A"
      );
      expect(isReturnKeyFormat("HBRK-1234ABCD-2345BCDE-3456CDEF-4567890A")).toBe(true);
      expect(isReturnKeyFormat("acct-1234")).toBe(false);

      const original = store.enroll("avery-morgan", "google");
      expect(store.confirmEmail(original.token, original.session.sessionId)).toMatchObject({
        ok: true,
        alreadyVerified: false,
      });
      expect(store.confirmPhone(original.token, original.session.sessionId)).toMatchObject({
        ok: true,
        alreadyVerified: false,
      });

      // Issuing a valid key succeeds and stores ONLY the SHA-256 digest of the return key
      const firstIssued = store.issueReturnKey(original.token, original.session.sessionId);
      expect(firstIssued.ok).toBe(true);
      if (!firstIssued.ok) throw new Error("Expected first return key to be issued");
      expect(isReturnKeyFormat(firstIssued.returnKey)).toBe(true);
      expect(firstIssued.expiresAt).toBe(now + 7200);
      expect(store.hasActiveReturnKey(original.account.id)).toBe(true);

      // Rejected issuances (malformed binding, stale binding, invalid token) must leave existing active key intact
      expect(store.issueReturnKey(original.token, "not-a-uuid")).toEqual({
        ok: false,
        reason: "invalid",
      });
      expect(store.issueReturnKey(original.token, original.account.id.replace("acct-", ""))).toEqual({
        ok: false,
        reason: "conflict",
      });
      expect(store.issueReturnKey("invalid-token", original.session.sessionId)).toEqual({
        ok: false,
        reason: "session",
      });
      expect(store.hasActiveReturnKey(original.account.id)).toBe(true);

      // Verify SQLite stores ONLY the SHA-256 digest of the return key
      const rawDb = new DatabaseSync(dbPath, { readOnly: true });
      try {
        const expectedHash = createHash("sha256").update(firstIssued.returnKey).digest("hex");
        const rows = rawDb
          .prepare("SELECT key_hash, account_id, consumed_at, revoked_at FROM account_return_keys")
          .all() as Array<{
          key_hash: string;
          account_id: string;
          consumed_at: string | null;
          revoked_at: string | null;
        }>;
        expect(rows).toHaveLength(1);
        expect(rows[0]?.key_hash).toBe(expectedHash);
        expect(rows[0]?.account_id).toBe(original.account.id);
        expect(rows[0]?.consumed_at).toBeNull();
        expect(rows[0]?.revoked_at).toBeNull();
        expect(JSON.stringify(rows)).not.toContain(firstIssued.returnKey);
      } finally {
        rawDb.close();
      }

      // Issuing a replacement key revokes the prior unused key
      const replacement = store.issueReturnKey(original.token, original.session.sessionId);
      expect(replacement.ok).toBe(true);
      if (!replacement.ok) throw new Error("Expected replacement return key");
      expect(replacement.returnKey).not.toBe(firstIssued.returnKey);
      expect(store.consumeReturnKey(firstIssued.returnKey)).toEqual({ ok: false });

      // Public account IDs or invalid strings never grant access
      expect(store.consumeReturnKey(original.account.id)).toEqual({ ok: false });
      expect(store.consumeReturnKey("HBRK-00000000-00000000-00000000-00000000")).toEqual({
        ok: false,
      });

      // Sign out and confirm same preset enrolment creates a separate account without invalidating the key
      expect(store.signOut(original.token, original.session.sessionId)).toBe("signed-out");
      const separate = store.enroll("avery-morgan", "google");
      expect(separate.account.id).not.toBe(original.account.id);
      expect(separate.account.emailVerified).toBe(false);

      // Rejected issuance with revoked original token or separate account's wrong session binding still keeps replacement key active
      expect(store.issueReturnKey(original.token, original.session.sessionId)).toEqual({
        ok: false,
        reason: "session",
      });
      expect(store.hasActiveReturnKey(original.account.id)).toBe(true);

      // Returning with the valid replacement key creates a fresh session for the original account
      const returned = store.consumeReturnKey(`  ${replacement.returnKey.toLowerCase()}  `);
      expect(returned.ok).toBe(true);
      if (!returned.ok) throw new Error("Expected return key consumption to succeed");
      expect(returned.account.id).toBe(original.account.id);
      expect(returned.account.emailVerified).toBe(true);
      expect(returned.account.phoneVerified).toBe(true);
      expect(returned.session.sessionId).not.toBe(original.session.sessionId);
      expect(returned.token).not.toBe(original.token);
      expect(store.hasActiveReturnKey(original.account.id)).toBe(false);

      // Single-use enforcement: reusing the consumed key fails
      expect(store.consumeReturnKey(replacement.returnKey)).toEqual({ ok: false });

      // Exact expiry boundary regression: valid at expiresAt - 1, expired at expiresAt
      const justBeforeExpiryKey = store.issueReturnKey(returned.token, returned.session.sessionId);
      expect(justBeforeExpiryKey.ok).toBe(true);
      if (!justBeforeExpiryKey.ok) throw new Error("Expected key for expiry-1 boundary test");
      now = justBeforeExpiryKey.expiresAt - 1;
      expect(store.hasActiveReturnKey(original.account.id)).toBe(true);
      const consumedAtMinusOne = store.consumeReturnKey(justBeforeExpiryKey.returnKey);
      expect(consumedAtMinusOne.ok).toBe(true);
      if (!consumedAtMinusOne.ok) throw new Error("Expected key to remain valid at expiresAt - 1");

      const exactBoundaryKey = store.issueReturnKey(
        consumedAtMinusOne.token,
        consumedAtMinusOne.session.sessionId
      );
      expect(exactBoundaryKey.ok).toBe(true);
      if (!exactBoundaryKey.ok) throw new Error("Expected key for exact expiry boundary test");
      now = exactBoundaryKey.expiresAt;
      expect(store.hasActiveReturnKey(original.account.id)).toBe(false);
      expect(store.consumeReturnKey(exactBoundaryKey.returnKey)).toEqual({ ok: false });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("evaluates session binding on issuance and key expiration on return inside the SQLite write lock", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-return-lock-"));
    const dbPath = join(dir, "accounts.sqlite");
    const now = 1_800_200_000;
    const probeDb = new DatabaseSync(dbPath, { timeout: 0 });
    let recordLockStatus = false;
    const lockObservations: boolean[] = [];

    const store = openAccountStore(dbPath, {
      nowSeconds: () => {
        if (recordLockStatus) {
          try {
            probeDb.exec("BEGIN IMMEDIATE");
            probeDb.exec("ROLLBACK");
            lockObservations.push(false);
          } catch {
            lockObservations.push(true);
          }
        }
        return now;
      },
      sessionTtlSeconds: 3600,
      returnKeyTtlSeconds: 600,
    });

    try {
      const enrolled = store.enroll("avery-morgan", "google");

      // Issuance resolves session & verifies binding strictly inside BEGIN IMMEDIATE
      recordLockStatus = true;
      const issued = store.issueReturnKey(enrolled.token, enrolled.session.sessionId);
      recordLockStatus = false;
      expect(issued.ok).toBe(true);
      if (!issued.ok) throw new Error("Expected issued key");
      expect(lockObservations).toEqual([true]);

      // Rejected issuance due to mismatched binding inside lock leaves valid key active and unconsumed
      lockObservations.length = 0;
      recordLockStatus = true;
      const rejected = store.issueReturnKey(enrolled.token, enrolled.account.id.replace("acct-", ""));
      recordLockStatus = false;
      expect(rejected).toEqual({ ok: false, reason: "conflict" });
      expect(lockObservations).toEqual([true]);
      expect(store.hasActiveReturnKey(enrolled.account.id)).toBe(true);

      // Sign out and confirm return-key expiration is evaluated strictly inside BEGIN IMMEDIATE
      expect(store.signOut(enrolled.token, enrolled.session.sessionId)).toBe("signed-out");
      lockObservations.length = 0;
      recordLockStatus = true;
      const returned = store.consumeReturnKey(issued.returnKey);
      recordLockStatus = false;
      expect(returned.ok).toBe(true);
      if (!returned.ok) throw new Error("Expected return consumption inside lock");
      expect(lockObservations).toEqual([true]);
      expect(returned.account.id).toBe(enrolled.account.id);
    } finally {
      probeDb.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("enforces role boundaries, idempotent per-account workspace saves, and stale-session protection", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-workspace-"));
    const dbPath = join(dir, "workspace.sqlite");
    let now = 1_800_300_000;
    const store = openAccountStore(dbPath, { nowSeconds: () => now });
    const drafts = openDraftStore(dbPath);

    try {
      // Signed-out requests fail cleanly
      expect(store.getWorkspaceState("", "applicant")).toEqual({ ok: false, reason: "session" });
      expect(
        store.setWorkspaceTour("", "landlord", "00000000-0000-0000-0000-000000000000", true)
      ).toEqual({
        ok: false,
        reason: "session",
      });

      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const taylor = store.enroll("taylor-chen", "email-password");

      // Wrong-role reads and saves are denied for both roles
      expect(store.getWorkspaceState(avery.token, "landlord")).toEqual({
        ok: false,
        reason: "role",
      });
      expect(
        store.setWorkspaceTour(avery.token, "landlord", avery.session.sessionId, true)
      ).toEqual({
        ok: false,
        reason: "role",
      });
      expect(store.getWorkspaceState(taylor.token, "applicant")).toEqual({
        ok: false,
        reason: "role",
      });
      expect(
        store.setWorkspaceTour(taylor.token, "applicant", taylor.session.sessionId, true)
      ).toEqual({
        ok: false,
        reason: "role",
      });

      // Stale, malformed session bindings, and invalid boolean inputs are denied without mutating state
      expect(store.setWorkspaceTour(avery.token, "applicant", "not-a-uuid", true)).toEqual({
        ok: false,
        reason: "invalid",
      });
      expect(
        store.setWorkspaceTour(avery.token, "applicant", avery.session.sessionId, "yes")
      ).toEqual({
        ok: false,
        reason: "invalid",
      });
      expect(
        store.setWorkspaceTour(avery.token, "applicant", jordan.session.sessionId, true)
      ).toEqual({
        ok: false,
        reason: "conflict",
      });
      expect(store.getWorkspaceState(avery.token, "applicant")).toMatchObject({
        ok: true,
        state: { tourComplete: false, updatedAt: null },
      });

      // Saving true persists complete, and repeating true leaves complete + timestamp intact
      const completed = store.setWorkspaceTour(
        avery.token,
        "applicant",
        avery.session.sessionId,
        true
      );
      expect(completed).toMatchObject({
        ok: true,
        account: { id: avery.account.id, role: "applicant" },
        state: { tourComplete: true },
      });
      if (!completed.ok) throw new Error("Expected complete workspace save");
      const completedAt = completed.state.updatedAt;

      now += 15;
      const repeatedComplete = store.setWorkspaceTour(
        avery.token,
        "applicant",
        avery.session.sessionId,
        true
      );
      expect(repeatedComplete).toMatchObject({
        ok: true,
        state: { tourComplete: true, updatedAt: completedAt },
      });
      expect(store.getWorkspaceState(jordan.token, "applicant")).toMatchObject({
        ok: true,
        state: { tourComplete: false, updatedAt: null },
      });

      // Saving false resets incomplete, and repeating false leaves incomplete + timestamp intact
      now += 15;
      const reset = store.setWorkspaceTour(
        avery.token,
        "applicant",
        avery.session.sessionId,
        false
      );
      expect(reset).toMatchObject({
        ok: true,
        state: { tourComplete: false },
      });
      if (!reset.ok) throw new Error("Expected reset workspace save");
      const resetAt = reset.state.updatedAt;
      expect(resetAt).not.toBe(completedAt);

      now += 15;
      const repeatedReset = store.setWorkspaceTour(
        avery.token,
        "applicant",
        avery.session.sessionId,
        false
      );
      expect(repeatedReset).toMatchObject({
        ok: true,
        state: { tourComplete: false, updatedAt: resetAt },
      });

      expect(
        store.setWorkspaceTour(avery.token, "applicant", avery.session.sessionId, true)
      ).toMatchObject({
        ok: true,
        state: { tourComplete: true },
      });

      // Landlord workspace state persists independently of applicant accounts
      expect(
        store.setWorkspaceTour(taylor.token, "landlord", taylor.session.sessionId, true)
      ).toMatchObject({
        ok: true,
        account: { id: taylor.account.id, role: "landlord" },
        state: { tourComplete: true },
      });
      expect(store.getWorkspaceState(jordan.token, "applicant")).toMatchObject({
        ok: true,
        state: { tourComplete: false, updatedAt: null },
      });

      // Workspace state survives sign-out + return-key restoration for the same account
      const keyRes = store.issueReturnKey(avery.token, avery.session.sessionId);
      expect(keyRes.ok).toBe(true);
      if (!keyRes.ok) throw new Error("Expected return key");
      expect(store.signOut(avery.token, avery.session.sessionId)).toBe("signed-out");
      expect(store.getWorkspaceState(avery.token, "applicant")).toEqual({
        ok: false,
        reason: "session",
      });
      const returned = store.consumeReturnKey(keyRes.returnKey);
      expect(returned.ok).toBe(true);
      if (!returned.ok) throw new Error("Expected return key login");
      expect(store.getWorkspaceState(returned.token, "applicant")).toMatchObject({
        ok: true,
        state: { tourComplete: true },
      });

      // Anonymous draft sessions remain completely separate
      const draftToken = drafts.start("harbor");
      const draftOwner = drafts.session(draftToken)!.owner;
      expect(
        drafts.save(draftToken, 0, { months: 3, reason: "lost-income" }, { owner: draftOwner, draftId: "" })
      ).toBe("saved");
      expect(store.getWorkspaceState(draftToken, "applicant")).toEqual({
        ok: false,
        reason: "session",
      });
      expect(drafts.read(draftToken)).toMatchObject({ months: 3, reason: "lost-income" });
    } finally {
      drafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("calculates applicant profile weights up to 100% and counts 20% identity steps only when verified", () => {
    const base = calculateApplicantProfileProgress(
      { emailVerified: false, phoneVerified: false },
      { personalPreset: null, locationPreset: null, setupPreset: null }
    );
    expect(base.percent).toBe(10);
    expect(base.maxReachablePercent).toBe(100);
    expect(base.steps.filter((s) => s.identity)).toHaveLength(2);
    expect(base.steps.filter((s) => s.identity).every((s) => s.status === "Incomplete")).toBe(true);

    expect(
      calculateApplicantProfileProgress(
        { emailVerified: false, phoneVerified: false },
        { personalPreset: "household-avery", locationPreset: null, setupPreset: null }
      ).percent
    ).toBe(25);

    expect(
      calculateApplicantProfileProgress(
        { emailVerified: false, phoneVerified: false },
        { personalPreset: "household-avery", locationPreset: "wa-harbor", setupPreset: null }
      ).percent
    ).toBe(35);

    expect(
      calculateApplicantProfileProgress(
        { emailVerified: false, phoneVerified: false },
        { personalPreset: "household-avery", locationPreset: "wa-harbor", setupPreset: "en-email" }
      ).percent
    ).toBe(40);

    const profileSixty = { personalPreset: "household-avery", locationPreset: "wa-harbor", setupPreset: "en-email" } as const;
    const verifiedAccount = { emailVerified: true, phoneVerified: true };

    expect(
      calculateApplicantProfileProgress(verifiedAccount, profileSixty, {
        documentStatus: "pending",
        ownershipStatus: "manual-review",
      }).percent
    ).toBe(60);

    expect(
      calculateApplicantProfileProgress(verifiedAccount, profileSixty, {
        documentStatus: "unsuccessful",
        ownershipStatus: "incomplete",
      }).percent
    ).toBe(60);

    expect(
      calculateApplicantProfileProgress(verifiedAccount, profileSixty, {
        documentStatus: "verified",
        ownershipStatus: "pending",
      }).percent
    ).toBe(80);

    expect(
      calculateApplicantProfileProgress(verifiedAccount, profileSixty, {
        documentStatus: "manual-review",
        ownershipStatus: "verified",
      }).percent
    ).toBe(80);

    const maxCompleted = calculateApplicantProfileProgress(verifiedAccount, profileSixty, {
      documentStatus: "verified",
      ownershipStatus: "verified",
    });
    expect(maxCompleted.percent).toBe(100);
    expect(maxCompleted.steps.find((s) => s.key === "identityDocumentVerification")?.status).toBe(
      "Verified"
    );
    expect(maxCompleted.steps.find((s) => s.key === "identityOwnershipVerification")?.status).toBe(
      "Verified"
    );
  });

  it("persists synthetic applicant profile per account, enforces applicant role & session bindings, and isolates drafts", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-profile-"));
    const dbPath = join(dir, "profile.sqlite");
    const store = openAccountStore(dbPath);
    const drafts = openDraftStore(dbPath);

    try {
      // Signed-out requests fail cleanly
      expect(store.getApplicantProfile("")).toEqual({ ok: false, reason: "session" });
      expect(
        store.saveApplicantProfile("", "00000000-0000-0000-0000-000000000000", {
          expectedRevision: 0,
          personalPreset: "household-avery",
          locationPreset: "wa-harbor",
          setupPreset: "en-email",
        })
      ).toEqual({ ok: false, reason: "session" });

      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const taylor = store.enroll("taylor-chen", "email-password");

      // Landlord role is denied on both read and save
      expect(store.getApplicantProfile(taylor.token)).toEqual({ ok: false, reason: "role" });
      expect(
        store.saveApplicantProfile(taylor.token, taylor.session.sessionId, {
          expectedRevision: 0,
          personalPreset: "household-avery",
          locationPreset: "wa-harbor",
          setupPreset: "en-email",
        })
      ).toEqual({ ok: false, reason: "role" });

      // Invalid/stale session bindings, stale revisions, and non-allowlisted presets fail without saving
      expect(
        store.saveApplicantProfile(avery.token, "not-a-uuid", {
          expectedRevision: 0,
          personalPreset: "household-avery",
          locationPreset: "",
          setupPreset: "",
        })
      ).toEqual({ ok: false, reason: "invalid-session" });

      expect(
        store.saveApplicantProfile(avery.token, jordan.session.sessionId, {
          expectedRevision: 0,
          personalPreset: "household-avery",
          locationPreset: "",
          setupPreset: "",
        })
      ).toEqual({ ok: false, reason: "conflict" });

      expect(
        store.saveApplicantProfile(avery.token, avery.session.sessionId, {
          expectedRevision: "bad-rev",
          personalPreset: "household-avery",
          locationPreset: "",
          setupPreset: "",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      expect(
        store.saveApplicantProfile(avery.token, avery.session.sessionId, {
          expectedRevision: 0,
          personalPreset: "custom-pii",
          locationPreset: "",
          setupPreset: "",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });

      expect(store.getApplicantProfile(avery.token)).toMatchObject({
        ok: true,
        profile: {
          revision: 0,
          personalPreset: null,
          locationPreset: null,
          setupPreset: null,
          updatedAt: null,
        },
        progress: { percent: 10 },
      });

      // Partial save (personal +15%) increments revision 0 -> 1
      const partial = store.saveApplicantProfile(avery.token, avery.session.sessionId, {
        expectedRevision: 0,
        personalPreset: "household-avery",
        locationPreset: "",
        setupPreset: "",
      });
      expect(partial).toMatchObject({
        ok: true,
        profile: {
          revision: 1,
          personalPreset: "household-avery",
          locationPreset: null,
          setupPreset: null,
        },
        progress: { percent: 25 },
      });

      // Stale older-tab save at revision 0 is rejected without overwriting personalPreset
      expect(
        store.saveApplicantProfile(avery.token, avery.session.sessionId, {
          expectedRevision: 0,
          personalPreset: "",
          locationPreset: "wa-harbor",
          setupPreset: "",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      expect(store.getApplicantProfile(avery.token)).toMatchObject({
        ok: true,
        profile: {
          revision: 1,
          personalPreset: "household-avery",
          locationPreset: null,
          setupPreset: null,
        },
        progress: { percent: 25 },
      });

      // Contact verification adds +20% and completing location (+10%) + setup (+5%) at revision 1 reaches 60% (revision 2)
      store.confirmEmail(avery.token, avery.session.sessionId);
      store.confirmPhone(avery.token, avery.session.sessionId);
      const full = store.saveApplicantProfile(avery.token, avery.session.sessionId, {
        expectedRevision: 1,
        personalPreset: "household-avery",
        locationPreset: "wa-harbor",
        setupPreset: "en-email",
      });
      expect(full).toMatchObject({
        ok: true,
        profile: {
          revision: 2,
          personalPreset: "household-avery",
          locationPreset: "wa-harbor",
          setupPreset: "en-email",
        },
        progress: { percent: 60 },
      });

      // Second applicant account stays completely isolated
      expect(store.getApplicantProfile(jordan.token)).toMatchObject({
        ok: true,
        profile: {
          revision: 0,
          personalPreset: null,
          locationPreset: null,
          setupPreset: null,
          updatedAt: null,
        },
        progress: { percent: 10 },
      });

      // Revising/clearing a section at revision 2 increments to 3 and recalculates progress down accurately
      const revised = store.saveApplicantProfile(avery.token, avery.session.sessionId, {
        expectedRevision: 2,
        personalPreset: "household-avery",
        locationPreset: "",
        setupPreset: "es-phone",
      });
      expect(revised).toMatchObject({
        ok: true,
        profile: {
          revision: 3,
          personalPreset: "household-avery",
          locationPreset: null,
          setupPreset: "es-phone",
        },
        progress: { percent: 50 },
      });

      // Saved profile survives sign-out and return-key restoration
      const keyRes = store.issueReturnKey(avery.token, avery.session.sessionId);
      expect(keyRes.ok).toBe(true);
      if (!keyRes.ok) throw new Error("Expected return key");
      expect(store.signOut(avery.token, avery.session.sessionId)).toBe("signed-out");
      const returned = store.consumeReturnKey(keyRes.returnKey);
      expect(returned.ok).toBe(true);
      if (!returned.ok) throw new Error("Expected return key sign-in");
      expect(store.getApplicantProfile(returned.token)).toMatchObject({
        ok: true,
        profile: {
          revision: 3,
          personalPreset: "household-avery",
          locationPreset: null,
          setupPreset: "es-phone",
        },
        progress: { percent: 50 },
      });

      // Anonymous drafts stay completely isolated
      const draftToken = drafts.start("harbor");
      const draftOwner = drafts.session(draftToken)!.owner;
      expect(
        drafts.save(draftToken, 0, { months: 3, reason: "lost-income" }, { owner: draftOwner, draftId: "" })
      ).toBe("saved");
      expect(store.getApplicantProfile(draftToken)).toEqual({ ok: false, reason: "session" });
      expect(drafts.read(draftToken)).toMatchObject({ months: 3, reason: "lost-income" });
    } finally {
      drafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("preserves legacy applicant_profiles rows without a revision column during migration", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-profile-migrate-"));
    const dbPath = join(dir, "legacy.sqlite");
    const legacyDb = new DatabaseSync(dbPath);
    try {
      legacyDb.exec(`
        CREATE TABLE sandbox_accounts (
          id TEXT PRIMARY KEY,
          preset_id TEXT NOT NULL,
          display_name TEXT NOT NULL,
          synthetic_email TEXT NOT NULL,
          synthetic_phone TEXT NOT NULL,
          role TEXT NOT NULL,
          provider TEXT NOT NULL,
          email_verified INTEGER NOT NULL DEFAULT 0,
          email_verified_at TEXT,
          phone_verified INTEGER NOT NULL DEFAULT 0,
          phone_verified_at TEXT,
          created_at TEXT NOT NULL
        );
        CREATE TABLE applicant_profiles (
          account_id TEXT PRIMARY KEY,
          personal_preset TEXT,
          location_preset TEXT,
          setup_preset TEXT,
          updated_at TEXT NOT NULL
        );
        INSERT INTO sandbox_accounts (
          id, preset_id, display_name, synthetic_email, synthetic_phone,
          role, provider, email_verified, phone_verified, created_at
        ) VALUES (
          'acct-11111111-1111-1111-1111-111111111111', 'avery-morgan', 'Avery J. Morgan',
          'avery@example.test', '202-555-0100', 'applicant', 'google', 0, 0,
          '2026-12-01T00:00:00.000Z'
        );
        INSERT INTO applicant_profiles (
          account_id, personal_preset, location_preset, setup_preset, updated_at
        ) VALUES (
          'acct-11111111-1111-1111-1111-111111111111', 'household-avery', 'wa-harbor', NULL,
          '2026-12-01T01:00:00.000Z'
        );
      `);
    } finally {
      legacyDb.close();
    }

    const store = openAccountStore(dbPath);
    try {
      const started = store.startSessionForAccount("acct-11111111-1111-1111-1111-111111111111")!;
      expect(store.getApplicantProfile(started.token)).toMatchObject({
        ok: true,
        profile: {
          revision: 1,
          personalPreset: "household-avery",
          locationPreset: "wa-harbor",
          setupPreset: null,
        },
        progress: { percent: 35 },
      });

      expect(
        store.saveApplicantProfile(started.token, started.sessionId, {
          expectedRevision: 0,
          personalPreset: "household-jordan",
          locationPreset: "",
          setupPreset: "",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      expect(
        store.saveApplicantProfile(started.token, started.sessionId, {
          expectedRevision: 1,
          personalPreset: "household-avery",
          locationPreset: "wa-harbor",
          setupPreset: "en-email",
        })
      ).toMatchObject({
        ok: true,
        profile: {
          revision: 2,
          personalPreset: "household-avery",
          locationPreset: "wa-harbor",
          setupPreset: "en-email",
        },
        progress: { percent: 40 },
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("persists synthetic application identity fields and counts them in server progress", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-profile-fields-"));
    const dbPath = join(dir, "profile-fields.sqlite");
    const store = openAccountStore(dbPath);
    try {
      const applicant = store.enroll("avery-morgan", "google");
      const saved = store.saveApplicantProfile(applicant.token, applicant.session.sessionId, {
        expectedRevision: 0,
        firstName: "Avery",
        lastName: "Morgan",
        dateOfBirth: "1988-04-12",
        phoneNumber: "202-555-0100",
        residentialState: "NE",
        residentialAddress: "123 Sample Street, Lincoln",
        personalPreset: "",
        locationPreset: "",
        setupPreset: "",
      });
      expect(saved).toMatchObject({
        ok: true,
        profile: {
          revision: 1,
          firstName: "Avery",
          lastName: "Morgan",
          dateOfBirth: "1988-04-12",
          phoneNumber: "202-555-0100",
          residentialState: "NE",
          residentialAddress: "123 Sample Street, Lincoln",
        },
        progress: { percent: 35 },
      });
      expect(
        store.saveApplicantProfile(applicant.token, applicant.session.sessionId, {
          expectedRevision: 1,
          firstName: "Avery",
          lastName: "Morgan",
          dateOfBirth: "not-a-date",
          phoneNumber: "202-555-0100",
          residentialState: "NE",
          residentialAddress: "123 Sample Street, Lincoln",
          personalPreset: "",
          locationPreset: "",
          setupPreset: "",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(store.getApplicantProfile(applicant.token)).toMatchObject({
        ok: true,
        profile: { revision: 1, dateOfBirth: "1988-04-12" },
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("persists simulated identity verification scenarios per account, enforces role & revision checks, and reaches 100%", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-identity-"));
    const dbPath = join(dir, "identity.sqlite");
    const store = openAccountStore(dbPath);
    const drafts = openDraftStore(dbPath);

    try {
      expect(store.getApplicantIdentityVerification("")).toEqual({
        ok: false,
        reason: "session",
      });
      expect(
        store.saveApplicantIdentityVerification("", "00000000-0000-0000-0000-000000000000", {
          expectedRevision: 0,
          documentStatus: "verified",
          ownershipStatus: "verified",
        })
      ).toEqual({ ok: false, reason: "session" });

      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const taylor = store.enroll("taylor-chen", "email-password");

      // Landlord denied on both read and write
      expect(store.getApplicantIdentityVerification(taylor.token)).toEqual({
        ok: false,
        reason: "role",
      });
      expect(
        store.saveApplicantIdentityVerification(taylor.token, taylor.session.sessionId, {
          expectedRevision: 0,
          documentStatus: "verified",
          ownershipStatus: "verified",
        })
      ).toEqual({ ok: false, reason: "role" });

      // Invalid/stale bindings, stale revision, and unknown scenario rejected cleanly
      expect(
        store.saveApplicantIdentityVerification(avery.token, "not-a-uuid", {
          expectedRevision: 0,
          documentStatus: "verified",
          ownershipStatus: "pending",
        })
      ).toEqual({ ok: false, reason: "invalid-session" });
      expect(
        store.saveApplicantIdentityVerification(avery.token, jordan.session.sessionId, {
          expectedRevision: 0,
          documentStatus: "verified",
          ownershipStatus: "pending",
        })
      ).toEqual({ ok: false, reason: "conflict" });
      expect(
        store.saveApplicantIdentityVerification(avery.token, avery.session.sessionId, {
          expectedRevision: "stale",
          documentStatus: "verified",
          ownershipStatus: "pending",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.saveApplicantIdentityVerification(avery.token, avery.session.sessionId, {
          expectedRevision: 0,
          documentStatus: "bogus",
          ownershipStatus: "pending",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });

      // Bring Avery's account & profile to 60%
      store.confirmEmail(avery.token, avery.session.sessionId);
      store.confirmPhone(avery.token, avery.session.sessionId);
      store.saveApplicantProfile(avery.token, avery.session.sessionId, {
        expectedRevision: 0,
        personalPreset: "household-avery",
        locationPreset: "wa-harbor",
        setupPreset: "en-email",
      });

      // Pending + manual-review contribute 0% (remains 60%)
      expect(
        store.saveApplicantIdentityVerification(avery.token, avery.session.sessionId, {
          expectedRevision: 0,
          documentStatus: "pending",
          ownershipStatus: "manual-review",
        })
      ).toMatchObject({
        ok: true,
        identity: { revision: 1, documentStatus: "pending", ownershipStatus: "manual-review" },
        progress: { percent: 60 },
      });

      // One verified + one unsuccessful adds only +20% (80%)
      expect(
        store.saveApplicantIdentityVerification(avery.token, avery.session.sessionId, {
          expectedRevision: 1,
          documentStatus: "verified",
          ownershipStatus: "unsuccessful",
        })
      ).toMatchObject({
        ok: true,
        identity: { revision: 2, documentStatus: "verified", ownershipStatus: "unsuccessful" },
        progress: { percent: 80 },
      });

      // Stale older-tab revision 1 rejected without overwriting verified/unsuccessful
      expect(
        store.saveApplicantIdentityVerification(avery.token, avery.session.sessionId, {
          expectedRevision: 1,
          documentStatus: "incomplete",
          ownershipStatus: "incomplete",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      // Verifying both steps reaches 100%
      expect(
        store.saveApplicantIdentityVerification(avery.token, avery.session.sessionId, {
          expectedRevision: 2,
          documentStatus: "verified",
          ownershipStatus: "verified",
        })
      ).toMatchObject({
        ok: true,
        identity: { revision: 3, documentStatus: "verified", ownershipStatus: "verified" },
        progress: { percent: 100 },
      });

      // Jordan stays completely isolated at initial 10%
      expect(store.getApplicantIdentityVerification(jordan.token)).toMatchObject({
        ok: true,
        identity: { revision: 0, documentStatus: "incomplete", ownershipStatus: "incomplete" },
        progress: { percent: 10 },
      });

      // Survives sign-out + return-key restoration and reflects in getApplicantProfile too
      const keyRes = store.issueReturnKey(avery.token, avery.session.sessionId);
      expect(keyRes.ok).toBe(true);
      if (!keyRes.ok) throw new Error("Expected return key");
      expect(store.signOut(avery.token, avery.session.sessionId)).toBe("signed-out");
      const returned = store.consumeReturnKey(keyRes.returnKey);
      expect(returned.ok).toBe(true);
      if (!returned.ok) throw new Error("Expected return login");
      expect(store.getApplicantIdentityVerification(returned.token)).toMatchObject({
        ok: true,
        identity: { revision: 3, documentStatus: "verified", ownershipStatus: "verified" },
        progress: { percent: 100 },
      });
      expect(store.getApplicantProfile(returned.token)).toMatchObject({
        ok: true,
        progress: { percent: 100 },
      });

      // Anonymous drafts remain strictly isolated
      const draftToken = drafts.start("harbor");
      const draftOwner = drafts.session(draftToken)!.owner;
      expect(
        drafts.save(draftToken, 0, { months: 3, reason: "lost-income" }, { owner: draftOwner, draftId: "" })
      ).toBe("saved");
      expect(store.getApplicantIdentityVerification(draftToken)).toEqual({
        ok: false,
        reason: "session",
      });
      expect(drafts.read(draftToken)).toMatchObject({ months: 3, reason: "lost-income" });
    } finally {
      drafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("scopes protected account drafts to the applicant and fictional agency, enforces rules & revisions, resumes via return key, and isolates accounts", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-draft-"));
    const dbPath = join(dir, "drafts.sqlite");
    const store = openAccountStore(dbPath);
    const anonDrafts = openDraftStore(dbPath);

    try {
      // Signed-out requests fail cleanly
      expect(store.getApplicantAccountDraft("")).toEqual({ ok: false, reason: "session" });
      expect(
        store.startApplicantAccountDraft("", "00000000-0000-0000-0000-000000000000", "harbor")
      ).toEqual({ ok: false, reason: "session" });

      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const taylor = store.enroll("taylor-chen", "email-password");

      // Landlord denied on read, start, save, and reset
      expect(store.getApplicantAccountDraft(taylor.token)).toEqual({
        ok: false,
        reason: "role",
      });
      expect(
        store.startApplicantAccountDraft(taylor.token, taylor.session.sessionId, "harbor")
      ).toEqual({ ok: false, reason: "role" });
      expect(
        store.saveApplicantAccountDraft(taylor.token, taylor.session.sessionId, {
          expectedDraftId: "00000000-0000-0000-0000-000000000000",
          expectedAgency: "harbor",
          expectedRevision: 1,
          months: "1",
          reason: "lost-income",
          householdSize: "",
          incomeBand: "",
          rentArrears: "",
          applicantPreset: "",
          landlordPreset: "",
        })
      ).toEqual({ ok: false, reason: "role" });
      expect(
        store.resetApplicantAccountDraft(taylor.token, taylor.session.sessionId, {
          expectedDraftId: "00000000-0000-0000-0000-000000000000",
          expectedAgency: "harbor",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "role" });

      // Waitlist/closed/unknown programmes cannot start a draft
      expect(
        store.startApplicantAccountDraft(avery.token, avery.session.sessionId, "mesa")
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(
        store.startApplicantAccountDraft(avery.token, avery.session.sessionId, "bayview")
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(
        store.startApplicantAccountDraft(avery.token, avery.session.sessionId, "unknown")
      ).toEqual({ ok: false, reason: "invalid-input" });

      // Start a Cedar City draft (max 3 months, lost-income only)
      const started = store.startApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        "cedar"
      );
      expect(started).toMatchObject({
        ok: true,
        draft: { agency: "cedar", revision: 1, months: null, reason: null },
        completionPercent: 15,
      });
      if (!started.ok || !started.draft) throw new Error("Expected started draft");
      const cedarDraftId = started.draft.id;

      // Starting another draft while active is rejected cleanly
      expect(
        store.startApplicantAccountDraft(avery.token, avery.session.sessionId, "harbor")
      ).toEqual({ ok: false, reason: "revision-conflict" });

      // Enforce Cedar City rules & agency/draft/revision scope inside save transaction
      expect(
        store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          months: "4", // exceeds Cedar maxMonths: 3
          reason: "lost-income",
          householdSize: "2",
          incomeBand: "under-2000",
          rentArrears: "1500",
          applicantPreset: "",
          landlordPreset: "",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });

      expect(
        store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          months: "2",
          reason: "unexpected-expense", // disallowed by Cedar
          householdSize: "2",
          incomeBand: "under-2000",
          rentArrears: "1500",
          applicantPreset: "",
          landlordPreset: "",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });

      expect(
        store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "harbor", // wrong agency scope
          expectedRevision: 1,
          months: "2",
          reason: "lost-income",
          householdSize: "2",
          incomeBand: "under-2000",
          rentArrears: "1500",
          applicantPreset: "",
          landlordPreset: "",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      expect(
        store.saveApplicantAccountDraft(avery.token, jordan.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          months: "2",
          reason: "lost-income",
          householdSize: "2",
          incomeBand: "under-2000",
          rentArrears: "1500",
          applicantPreset: "",
          landlordPreset: "",
        })
      ).toEqual({ ok: false, reason: "conflict" });

      // Valid save at revision 1 -> revision 2 (85%)
      const saved = store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: cedarDraftId,
        expectedAgency: "cedar",
        expectedRevision: 1,
        months: "3",
        reason: "lost-income",
        householdSize: "2",
        incomeBand: "under-2000",
        rentArrears: "2400",
        applicantPreset: "avery-morgan",
        landlordPreset: "cedar-commons",
      });
      expect(saved).toMatchObject({
        ok: true,
        draft: {
          id: cedarDraftId,
          agency: "cedar",
          revision: 2,
          months: 3,
          reason: "lost-income",
          householdSize: 2,
          incomeBand: "under-2000",
          rentArrears: 2400,
          applicantPreset: "avery-morgan",
          landlordPreset: "cedar-commons",
        },
        completionPercent: 85,
      });

      // Stale older-tab save at revision 1 is rejected and preserves revision 2 values
      expect(
        store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          months: "1",
          reason: "lost-income",
          householdSize: "",
          incomeBand: "",
          rentArrears: "500",
          applicantPreset: "",
          landlordPreset: "",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(store.getApplicantAccountDraft(avery.token)).toMatchObject({
        ok: true,
        draft: { revision: 2, months: 3, rentArrears: 2400 },
      });

      // Second applicant (Jordan) starts an isolated Harbor draft without affecting Avery
      const jordanDraft = store.startApplicantAccountDraft(
        jordan.token,
        jordan.session.sessionId,
        "harbor"
      );
      expect(jordanDraft).toMatchObject({
        ok: true,
        draft: { agency: "harbor", revision: 1 },
      });
      expect(store.getApplicantAccountDraft(avery.token)).toMatchObject({
        ok: true,
        draft: { id: cedarDraftId, agency: "cedar", revision: 2 },
      });

      // Return-key sign-out and return resumes Avery's exact Cedar draft
      const keyRes = store.issueReturnKey(avery.token, avery.session.sessionId);
      expect(keyRes.ok).toBe(true);
      if (!keyRes.ok) throw new Error("Expected return key");
      expect(store.signOut(avery.token, avery.session.sessionId)).toBe("signed-out");
      expect(store.getApplicantAccountDraft(avery.token)).toEqual({ ok: false, reason: "session" });

      const returned = store.consumeReturnKey(keyRes.returnKey);
      expect(returned.ok).toBe(true);
      if (!returned.ok) throw new Error("Expected return login");
      expect(store.getApplicantAccountDraft(returned.token)).toMatchObject({
        ok: true,
        draft: {
          id: cedarDraftId,
          agency: "cedar",
          revision: 2,
          months: 3,
          rentArrears: 2400,
        },
        completionPercent: 85,
      });

      // Stale reset is rejected; matching reset clears draft cleanly
      expect(
        store.resetApplicantAccountDraft(returned.token, returned.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      expect(
        store.resetApplicantAccountDraft(returned.token, returned.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
        })
      ).toMatchObject({ ok: true, draft: null, completionPercent: 0 });

      // Anonymous drafts stay completely separate
      const anonToken = anonDrafts.start("harbor");
      const anonOwner = anonDrafts.session(anonToken)!.owner;
      expect(
        anonDrafts.save(
          anonToken,
          0,
          { months: 4, reason: "unexpected-expense" },
          { owner: anonOwner, draftId: "" }
        )
      ).toBe("saved");
      expect(store.getApplicantAccountDraft(anonToken)).toEqual({ ok: false, reason: "session" });
      expect(anonDrafts.read(anonToken)).toMatchObject({
        months: 4,
        reason: "unexpected-expense",
      });
    } finally {
      anonDrafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("validates completeness, declaration, ownership, agency, session, and revisions on draft submit, handles duplicate submission, and restricts receipts to the owner", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-submit-"));
    let currentTime = 1_700_000_000;
    const store = openAccountStore(join(dir, "accounts.sqlite"), {
      nowSeconds: () => currentTime,
    });
    const anonDrafts = openDraftStore(join(dir, "anon-drafts.sqlite"));

    try {
      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const taylor = store.enroll("taylor-chen", "email-password");

      const started = store.startApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        "cedar"
      );
      if (!started.ok || !started.draft) throw new Error("Expected started draft");
      const draftId = started.draft.id;

      // Partial save (missing fields + zero rent arrears -> incomplete on submit)
      const partial = store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 1,
        months: "2",
        reason: "lost-income",
        householdSize: "2",
        incomeBand: "under-2000",
        rentArrears: "0",
        applicantPreset: "avery-morgan",
        landlordPreset: "",
      });
      expect(partial).toMatchObject({ ok: true, draft: { revision: 2 }, completionPercent: 65 });

      expect(
        store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
          declaration: true,
        })
      ).toEqual({ ok: false, reason: "incomplete" });

      // Complete all 7 fields -> revision 3 (85%)
      const complete = store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 2,
        months: "2",
        reason: "lost-income",
        householdSize: "2",
        incomeBand: "under-2000",
        rentArrears: "1500",
        applicantPreset: "avery-morgan",
        landlordPreset: "cedar-commons",
      });
      expect(complete).toMatchObject({ ok: true, draft: { revision: 3 }, completionPercent: 85 });

      // Missing sample declaration blocks submit
      expect(
        store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 3,
          declaration: false,
        })
      ).toEqual({ ok: false, reason: "incomplete" });

      // Landlord, wrong applicant owner, wrong agency, and mismatched session are denied
      expect(
        store.submitApplicantAccountDraft(taylor.token, taylor.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 3,
          declaration: true,
        })
      ).toEqual({ ok: false, reason: "role" });
      expect(
        store.submitApplicantAccountDraft(jordan.token, jordan.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 3,
          declaration: true,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "harbor",
          expectedRevision: 3,
          declaration: true,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.submitApplicantAccountDraft(avery.token, jordan.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 3,
          declaration: true,
        })
      ).toEqual({ ok: false, reason: "conflict" });

      // Save newer edit (revision 4) then verify stale revision 3 submit fails & preserves revision 4
      const newer = store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 3,
        months: "3",
        reason: "lost-income",
        householdSize: "3",
        incomeBand: "2000-3500",
        rentArrears: "2400",
        applicantPreset: "avery-morgan",
        landlordPreset: "cedar-commons",
      });
      expect(newer).toMatchObject({ ok: true, draft: { revision: 4 }, completionPercent: 85 });

      expect(
        store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 3,
          declaration: true,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(store.getApplicantAccountDraft(avery.token)).toMatchObject({
        ok: true,
        draft: { revision: 4, status: "draft", months: 3, rentArrears: 2400, householdSize: 3 },
      });

      // Valid submission at revision 4 -> revision 5 (100%) with single confirmation reference
      currentTime += 30;
      const eligibleDraft = { expectedDraftId: draftId, expectedAgency: "cedar", expectedRevision: 4, declaration: "on" };
      expect(store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        ...eligibleDraft,
        proofbenchApprovedAccountId: avery.account.id,
      })).toEqual({ ok: false, reason: "verification-required" });
      expect(store.confirmEmail(avery.token, avery.session.sessionId).ok).toBe(true);
      expect(store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, eligibleDraft))
        .toEqual({ ok: false, reason: "verification-required" });
      expect(store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        ...eligibleDraft,
        proofbenchApprovedAccountId: jordan.account.id,
      })).toEqual({ ok: false, reason: "verification-required" });
      expect(store.getApplicantAccountDraft(avery.token)).toMatchObject({
        ok: true, draft: { revision: 4, status: "draft", declaration: false },
      });
      const submitted = store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        ...eligibleDraft,
        proofbenchApprovedAccountId: avery.account.id,
      });
      expect(submitted).toMatchObject({
        ok: true,
        alreadySubmitted: false,
        completionPercent: 100,
        draft: {
          id: draftId,
          agency: "cedar",
          revision: 5,
          months: 3,
          rentArrears: 2400,
          householdSize: 3,
          declaration: true,
          status: "submitted",
        },
      });
      if (!submitted.ok) throw new Error("Expected submission");
      const firstCode = submitted.draft.confirmationCode;
      const firstSubmittedAt = submitted.draft.submittedAt;
      expect(firstCode).toMatch(/^HB-SIM-[A-F0-9]{8}$/);
      expect(firstSubmittedAt).toBeTruthy();

      // Duplicate submission (both retry of revision 4 and replay of revision 5) keeps one reference
      currentTime += 60;
      const dupFromPreSubmit = store.submitApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 4,
          declaration: true,
        }
      );
      expect(dupFromPreSubmit).toMatchObject({
        ok: true,
        alreadySubmitted: true,
        completionPercent: 100,
        draft: {
          id: draftId,
          revision: 5,
          confirmationCode: firstCode,
          submittedAt: firstSubmittedAt,
          status: "submitted",
        },
      });

      const dupAtCurrent = store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 5,
        declaration: true,
      });
      expect(dupAtCurrent).toMatchObject({
        ok: true,
        alreadySubmitted: true,
        draft: {
          id: draftId,
          revision: 5,
          confirmationCode: firstCode,
          submittedAt: firstSubmittedAt,
        },
      });

      // Stale older pre-edit submit, save, and reset cannot mutate the submitted receipt
      expect(
        store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
          declaration: true,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 5,
          months: "1",
          reason: "lost-income",
          householdSize: "1",
          incomeBand: "under-2000",
          rentArrears: "500",
          applicantPreset: "avery-morgan",
          landlordPreset: "cedar-commons",
        })
      ).toEqual({ ok: false, reason: "already-submitted" });
      expect(
        store.resetApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 5,
        })
      ).toEqual({ ok: false, reason: "already-submitted" });

      // Receipt access: owner allowed; other applicant, landlord, bad ID, and signed-out denied
      expect(store.getApplicantAccountReceipt(avery.token, draftId)).toMatchObject({
        ok: true,
        completionPercent: 100,
        receipt: { id: draftId, confirmationCode: firstCode, submittedAt: firstSubmittedAt },
      });
      expect(store.getApplicantAccountReceipt(jordan.token, draftId)).toEqual({
        ok: false,
        reason: "forbidden",
      });
      expect(store.getApplicantAccountReceipt(jordan.token)).toMatchObject({
        ok: true,
        receipt: null,
        completionPercent: 0,
      });
      expect(store.getApplicantAccountReceipt(taylor.token, draftId)).toEqual({
        ok: false,
        reason: "role",
      });
      expect(store.getApplicantAccountReceipt(avery.token, "not-a-uuid")).toEqual({
        ok: false,
        reason: "forbidden",
      });

      // Sign out and return via return key -> receipt remains readable
      const keyRes = store.issueReturnKey(avery.token, avery.session.sessionId);
      if (!keyRes.ok) throw new Error("Expected return key");
      expect(store.signOut(avery.token, avery.session.sessionId)).toBe("signed-out");
      expect(store.getApplicantAccountReceipt(avery.token, draftId)).toEqual({
        ok: false,
        reason: "session",
      });

      const returned = store.consumeReturnKey(keyRes.returnKey);
      if (!returned.ok) throw new Error("Expected return login");
      expect(store.getApplicantAccountReceipt(returned.token, draftId)).toMatchObject({
        ok: true,
        receipt: {
          id: draftId,
          agency: "cedar",
          confirmationCode: firstCode,
          submittedAt: firstSubmittedAt,
          months: 3,
          rentArrears: 2400,
          status: "submitted",
        },
      });

      // Anonymous drafts remain completely separate
      const anonToken = anonDrafts.start("harbor");
      expect(anonDrafts.read(anonToken)).toBeUndefined();
      expect(store.getApplicantAccountReceipt(anonToken, draftId)).toEqual({
        ok: false,
        reason: "session",
      });
    } finally {
      anonDrafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("migrates legacy account_application_drafts tables without submission columns cleanly", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-draft-migrate-"));
    const dbPath = join(dir, "legacy-draft.sqlite");
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE sandbox_accounts (
        id TEXT PRIMARY KEY,
        preset_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        synthetic_email TEXT NOT NULL,
        synthetic_phone TEXT NOT NULL,
        role TEXT NOT NULL,
        provider TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0,
        email_verified_at TEXT,
        phone_verified INTEGER NOT NULL DEFAULT 0,
        phone_verified_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE account_application_drafts (
        account_id TEXT PRIMARY KEY,
        id TEXT NOT NULL UNIQUE,
        agency TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        months INTEGER,
        reason TEXT,
        household_size INTEGER,
        income_band TEXT,
        rent_arrears INTEGER,
        applicant_preset TEXT,
        landlord_preset TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    legacy.close();

    const store = openAccountStore(dbPath);
    try {
      const avery = store.enroll("avery-morgan", "google");
      const started = store.startApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        "harbor"
      );
      if (!started.ok || !started.draft) throw new Error("Expected started draft");
      expect(started.draft.status).toBe("draft");
      expect(started.draft.declaration).toBe(false);
      expect(started.draft.attachedDocuments).toEqual([]);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("attaches and removes built-in sample supporting documents with agency, session, revision, account isolation, and receipt immutability", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-docs-"));
    let currentTime = 1_700_000_000;
    const store = openAccountStore(join(dir, "accounts.sqlite"), {
      nowSeconds: () => currentTime,
    });
    const anonDrafts = openDraftStore(join(dir, "anon-drafts.sqlite"));

    try {
      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const taylor = store.enroll("taylor-chen", "email-password");

      const started = store.startApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        "cedar"
      );
      if (!started.ok || !started.draft) throw new Error("Expected started draft");
      expect(started.draft.attachedDocuments).toEqual([]);
      const cedarDraftId = started.draft.id;

      // Landlord, mismatched sessionId, wrong agency scope, cross-agency fixture ID, and wrong applicant are denied
      expect(
        store.attachApplicantAccountDocument(taylor.token, taylor.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "role" });
      expect(
        store.attachApplicantAccountDocument(avery.token, jordan.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "conflict" });
      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "harbor",
          expectedRevision: 1,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "harbor-sample-lease", // belongs to Harbor, not Cedar
        })
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "real-upload.pdf",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(
        store.attachApplicantAccountDocument(jordan.token, jordan.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      // Attach two Cedar sample documents -> bumps revision v1 -> v2 -> v3
      currentTime += 10;
      const attached1 = store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
        expectedDraftId: cedarDraftId,
        expectedAgency: "cedar",
        expectedRevision: 1,
        documentId: "cedar-sample-lease",
      });
      expect(attached1).toMatchObject({
        ok: true,
        completionPercent: 15,
        draft: { revision: 2, attachedDocuments: ["cedar-sample-lease"] },
      });

      currentTime += 10;
      const attached2 = store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
        expectedDraftId: cedarDraftId,
        expectedAgency: "cedar",
        expectedRevision: 2,
        documentId: "cedar-sample-notice",
      });
      expect(attached2).toMatchObject({
        ok: true,
        draft: { revision: 3, attachedDocuments: ["cedar-sample-lease", "cedar-sample-notice"] },
      });

      // Stale attach, stale remove, and stale field save at old revision are rejected & preserve v3 list
      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "cedar-sample-income",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.removeApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(store.getApplicantAccountDraft(avery.token)).toMatchObject({
        ok: true,
        draft: { revision: 3, attachedDocuments: ["cedar-sample-lease", "cedar-sample-notice"] },
      });

      // Remove one sample document at v3 -> v4
      currentTime += 10;
      const removed = store.removeApplicantAccountDocument(avery.token, avery.session.sessionId, {
        expectedDraftId: cedarDraftId,
        expectedAgency: "cedar",
        expectedRevision: 3,
        documentId: "cedar-sample-lease",
      });
      expect(removed).toMatchObject({
        ok: true,
        draft: { revision: 4, attachedDocuments: ["cedar-sample-notice"] },
      });

      // Second applicant (Jordan) attaches a Harbor fixture independently without affecting Avery
      const jordanStart = store.startApplicantAccountDraft(
        jordan.token,
        jordan.session.sessionId,
        "harbor"
      );
      if (!jordanStart.ok || !jordanStart.draft) throw new Error("Expected Jordan draft");
      expect(
        store.attachApplicantAccountDocument(jordan.token, jordan.session.sessionId, {
          expectedDraftId: jordanStart.draft.id,
          expectedAgency: "harbor",
          expectedRevision: 1,
          documentId: "harbor-sample-income",
        })
      ).toMatchObject({
        ok: true,
        draft: { revision: 2, agency: "harbor", attachedDocuments: ["harbor-sample-income"] },
      });
      expect(store.getApplicantAccountDraft(avery.token)).toMatchObject({
        ok: true,
        draft: { revision: 4, agency: "cedar", attachedDocuments: ["cedar-sample-notice"] },
      });

      // Save all 7 required fields at v4 -> v5 (preserving attached sample document) & submit -> v6
      const saved = store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: cedarDraftId,
        expectedAgency: "cedar",
        expectedRevision: 4,
        months: "3",
        reason: "lost-income",
        householdSize: "2",
        incomeBand: "under-2000",
        rentArrears: "2400",
        applicantPreset: "avery-morgan",
        landlordPreset: "cedar-commons",
      });
      expect(saved).toMatchObject({
        ok: true,
        completionPercent: 85,
        draft: { revision: 5, attachedDocuments: ["cedar-sample-notice"] },
      });

      store.confirmEmail(avery.token, avery.session.sessionId);
      const submitted = store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        proofbenchApprovedAccountId: avery.account.id,
        expectedDraftId: cedarDraftId,
        expectedAgency: "cedar",
        expectedRevision: 5,
        declaration: true,
      });
      expect(submitted).toMatchObject({
        ok: true,
        alreadySubmitted: false,
        completionPercent: 100,
        draft: {
          revision: 6,
          status: "submitted",
          attachedDocuments: ["cedar-sample-notice"],
        },
      });
      if (!submitted.ok) throw new Error("Expected submitted draft");

      // Receipt document list stays immutable after submission
      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 5,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 6,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "already-submitted" });
      expect(
        store.removeApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: cedarDraftId,
          expectedAgency: "cedar",
          expectedRevision: 6,
          documentId: "cedar-sample-notice",
        })
      ).toEqual({ ok: false, reason: "already-submitted" });

      expect(store.getApplicantAccountReceipt(avery.token, cedarDraftId)).toMatchObject({
        ok: true,
        receipt: {
          revision: 6,
          confirmationCode: submitted.draft.confirmationCode,
          attachedDocuments: ["cedar-sample-notice"],
        },
      });

      // Optional checklist allows Jordan to submit with zero documents attached
      expect(
        store.removeApplicantAccountDocument(jordan.token, jordan.session.sessionId, {
          expectedDraftId: jordanStart.draft.id,
          expectedAgency: "harbor",
          expectedRevision: 2,
          documentId: "harbor-sample-income",
        })
      ).toMatchObject({ ok: true, draft: { revision: 3, attachedDocuments: [] } });
      expect(
        store.saveApplicantAccountDraft(jordan.token, jordan.session.sessionId, {
          expectedDraftId: jordanStart.draft.id,
          expectedAgency: "harbor",
          expectedRevision: 3,
          months: "2",
          reason: "unexpected-expense",
          householdSize: "1",
          incomeBand: "2000-3500",
          rentArrears: "1200",
          applicantPreset: "jordan-lee",
          landlordPreset: "harbor-oak",
        })
      ).toMatchObject({ ok: true, draft: { revision: 4, attachedDocuments: [] } });
      store.confirmEmail(jordan.token, jordan.session.sessionId);
      expect(
        store.submitApplicantAccountDraft(jordan.token, jordan.session.sessionId, {
          proofbenchApprovedAccountId: jordan.account.id,
          expectedDraftId: jordanStart.draft.id,
          expectedAgency: "harbor",
          expectedRevision: 4,
          declaration: true,
        })
      ).toMatchObject({
        ok: true,
        draft: { revision: 5, status: "submitted", attachedDocuments: [] },
      });

      // Anonymous draft sessions stay unaffected
      const anonToken = anonDrafts.start("harbor");
      expect(anonDrafts.read(anonToken)).toBeUndefined();
    } finally {
      anonDrafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("migrates pre-Phase 5C account_application_drafts rows without sample_documents cleanly", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-docs-migrate-"));
    const dbPath = join(dir, "pre-5c.sqlite");
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE sandbox_accounts (
        id TEXT PRIMARY KEY,
        preset_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        synthetic_email TEXT NOT NULL,
        synthetic_phone TEXT NOT NULL,
        role TEXT NOT NULL,
        provider TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0,
        email_verified_at TEXT,
        phone_verified INTEGER NOT NULL DEFAULT 0,
        phone_verified_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE account_sessions (
        token_hash TEXT PRIMARY KEY,
        session_id TEXT NOT NULL UNIQUE,
        account_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        revoked_at TEXT
      );
      CREATE TABLE account_application_drafts (
        account_id TEXT PRIMARY KEY,
        id TEXT NOT NULL UNIQUE,
        agency TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        months INTEGER,
        reason TEXT,
        household_size INTEGER,
        income_band TEXT,
        rent_arrears INTEGER,
        applicant_preset TEXT,
        landlord_preset TEXT,
        declaration INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft',
        confirmation_code TEXT,
        submitted_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    const draftUuid = "11111111-1111-4111-8111-111111111111";
    legacy
      .prepare(
        `INSERT INTO sandbox_accounts (
          id, preset_id, display_name, synthetic_email, synthetic_phone, role, provider, created_at
        ) VALUES (?, 'avery-morgan', 'Avery J. Morgan', 'avery@example.test', '202-555-0100', 'applicant', 'google', '2026-12-06T00:00:00.000Z')`
      )
      .run("acct-legacy-1");
    legacy
      .prepare(
        `INSERT INTO account_application_drafts (
          account_id, id, agency, revision, months, reason, household_size, income_band,
          rent_arrears, applicant_preset, landlord_preset, declaration, status, confirmation_code,
          submitted_at, created_at, updated_at
        ) VALUES (
          'acct-legacy-1', ?, 'cedar', 5, 3, 'lost-income', 2, 'under-2000',
          2400, 'avery-morgan', 'cedar-commons', 1, 'submitted', 'HB-SIM-LEGACY01',
          '2026-12-06T01:00:00.000Z', '2026-12-06T00:00:00.000Z', '2026-12-06T01:00:00.000Z'
        )`
      )
      .run(draftUuid);
    legacy.close();

    const store = openAccountStore(dbPath);
    try {
      expect(store.getDocumentMigrationReport()).toEqual({
        migratedEmptyCount: 1,
        migratedWithSnapshotCount: 0,
        recoveredIdsCount: 0,
        unrecoverableEntries: [],
      });
      const sess = store.startSessionForAccount("acct-legacy-1");
      if (!sess) throw new Error("Expected legacy session");
      expect(store.getApplicantAccountReceipt(sess.token, draftUuid)).toMatchObject({
        ok: true,
        receipt: {
          id: draftUuid,
          confirmationCode: "HB-SIM-LEGACY01",
          attachedDocuments: [],
          submittedDocuments: [],
          status: "submitted",
        },
      });
      expect(
        store.attachApplicantAccountDocument(sess.token, sess.sessionId, {
          expectedDraftId: draftUuid,
          expectedAgency: "cedar",
          expectedRevision: 5,
          documentId: "cedar-sample-lease",
        })
      ).toEqual({ ok: false, reason: "already-submitted" });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("captures an ordered snapshot at submission so receipt titles, requirements, and order survive fixture catalogue changes while editable drafts reflect the new catalogue", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-snapshot-"));
    const dbPath = join(dir, "snapshot.sqlite");
    let activeCatalog: SampleDraftDocumentsCatalog = {
      harbor: sampleDraftDocumentCatalog.harbor.map((d) => ({ ...d })),
      cedar: sampleDraftDocumentCatalog.cedar.map((d) => ({ ...d })),
      oakridge: sampleDraftDocumentCatalog.oakridge.map((d) => ({ ...d })),
    };

    const store = openAccountStore(dbPath, {
      sampleDocumentsCatalog: () => activeCatalog,
    });
    try {
      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");

      const started = store.startApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        "cedar"
      );
      if (!started.ok || !started.draft) throw new Error("Expected started draft");

      // Attach in non-default order: Past-Due Notice FIRST, then Cedar Lease SECOND
      const step1 = store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
        expectedDraftId: started.draft.id,
        expectedAgency: "cedar",
        expectedRevision: 1,
        documentId: "cedar-sample-notice",
      });
      expect(step1).toMatchObject({
        ok: true,
        draft: { revision: 2, attachedDocuments: ["cedar-sample-notice"] },
      });

      const step2 = store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
        expectedDraftId: started.draft.id,
        expectedAgency: "cedar",
        expectedRevision: 2,
        documentId: "cedar-sample-lease",
      });
      expect(step2).toMatchObject({
        ok: true,
        draft: {
          revision: 3,
          attachedDocuments: ["cedar-sample-notice", "cedar-sample-lease"],
          submittedDocuments: null,
        },
      });

      // Verify editable draft uses current catalogue before submit
      if (!step2.ok || !step2.draft) throw new Error("Expected updated draft");
      expect(resolveDisplaySampleDocuments(step2.draft, activeCatalog)).toEqual([
        {
          id: "cedar-sample-notice",
          title: "Sample Written Past-Due Rent Notice — Cedar Commons",
          requirement: "Written past-due rent notice (demo)",
        },
        {
          id: "cedar-sample-lease",
          title: "Sample Lease Agreement — Cedar Commons Unit 2A",
          requirement: "Sample lease agreement within Cedar City limits",
        },
      ]);

      // Fill fields & submit cleanly inside SQLite transaction
      const saved = store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: started.draft.id,
        expectedAgency: "cedar",
        expectedRevision: 3,
        months: "3",
        reason: "lost-income",
        householdSize: "2",
        incomeBand: "under-2000",
        rentArrears: "2400",
        applicantPreset: "avery-morgan",
        landlordPreset: "cedar-commons",
      });
      expect(saved).toMatchObject({ ok: true, draft: { revision: 4 } });

      store.confirmEmail(avery.token, avery.session.sessionId);
      const submitted = store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        proofbenchApprovedAccountId: avery.account.id,
        expectedDraftId: started.draft.id,
        expectedAgency: "cedar",
        expectedRevision: 4,
        declaration: true,
      });
      expect(submitted).toMatchObject({
        ok: true,
        draft: {
          revision: 5,
          status: "submitted",
          submittedDocuments: [
            {
              id: "cedar-sample-notice",
              title: "Sample Written Past-Due Rent Notice — Cedar Commons",
              requirement: "Written past-due rent notice (demo)",
            },
            {
              id: "cedar-sample-lease",
              title: "Sample Lease Agreement — Cedar Commons Unit 2A",
              requirement: "Sample lease agreement within Cedar City limits",
            },
          ],
        },
      });

      // Change the fixture catalogue: reorder, rename titles & requirements, and remove cedar-sample-notice
      activeCatalog = {
        ...activeCatalog,
        cedar: [
          {
            id: "cedar-sample-income",
            agency: "cedar",
            title: "Updated Benefit Letter v2",
            shortLabel: "Updated Benefit",
            requirement: "Updated benefit requirement v2",
            fixtureNote: "Synthetic v2",
          },
          {
            id: "cedar-sample-lease",
            agency: "cedar",
            title: "Updated Lease Agreement v2 — Cedar City",
            shortLabel: "Updated Cedar Lease",
            requirement: "Updated Cedar lease requirement v2",
            fixtureNote: "Synthetic v2",
          },
        ],
      };

      // Submitted receipt & summary STILL show exact original titles, requirements, and [notice, lease] order
      const receiptRes = store.getApplicantAccountReceipt(avery.token, started.draft.id);
      expect(receiptRes).toMatchObject({
        ok: true,
        receipt: {
          submittedDocuments: [
            {
              id: "cedar-sample-notice",
              title: "Sample Written Past-Due Rent Notice — Cedar Commons",
              requirement: "Written past-due rent notice (demo)",
            },
            {
              id: "cedar-sample-lease",
              title: "Sample Lease Agreement — Cedar Commons Unit 2A",
              requirement: "Sample lease agreement within Cedar City limits",
            },
          ],
        },
      });
      if (!receiptRes.ok || !receiptRes.receipt) throw new Error("Expected receipt");
      expect(resolveDisplaySampleDocuments(receiptRes.receipt, activeCatalog)).toEqual([
        {
          id: "cedar-sample-notice",
          title: "Sample Written Past-Due Rent Notice — Cedar Commons",
          requirement: "Written past-due rent notice (demo)",
        },
        {
          id: "cedar-sample-lease",
          title: "Sample Lease Agreement — Cedar Commons Unit 2A",
          requirement: "Sample lease agreement within Cedar City limits",
        },
      ]);

      // Meanwhile an editable draft uses the new catalogue titles, requirements, and order
      const jordanStart = store.startApplicantAccountDraft(
        jordan.token,
        jordan.session.sessionId,
        "cedar"
      );
      if (!jordanStart.ok || !jordanStart.draft) throw new Error("Expected Jordan draft");
      const jordanAttach = store.attachApplicantAccountDocument(
        jordan.token,
        jordan.session.sessionId,
        {
          expectedDraftId: jordanStart.draft.id,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "cedar-sample-lease",
        }
      );
      expect(jordanAttach).toMatchObject({
        ok: true,
        draft: {
          status: "draft",
          attachedDocuments: ["cedar-sample-lease"],
          submittedDocuments: null,
        },
      });
      if (!jordanAttach.ok || !jordanAttach.draft) throw new Error("Expected Jordan updated draft");
      expect(resolveDisplaySampleDocuments(jordanAttach.draft, activeCatalog)).toEqual([
        {
          id: "cedar-sample-lease",
          title: "Updated Lease Agreement v2 — Cedar City",
          requirement: "Updated Cedar lease requirement v2",
        },
      ]);
      store.close();

      // Reopen DB from disk under the updated catalogue -> snapshot remains unchanged in SQLite
      const reopened = openAccountStore(dbPath, {
        sampleDocumentsCatalog: () => activeCatalog,
      });
      try {
        expect(reopened.getApplicantAccountReceipt(avery.token, started.draft.id)).toMatchObject({
          ok: true,
          receipt: {
            submittedDocuments: [
              {
                id: "cedar-sample-notice",
                title: "Sample Written Past-Due Rent Notice — Cedar Commons",
                requirement: "Written past-due rent notice (demo)",
              },
              {
                id: "cedar-sample-lease",
                title: "Sample Lease Agreement — Cedar Commons Unit 2A",
                requirement: "Sample lease agreement within Cedar City limits",
              },
            ],
          },
        });
      } finally {
        reopened.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("migrates Phase 5C submissions created without a snapshot, recovering available catalogue details and reporting unrecoverable entries", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-migrate-5c-"));
    const dbPath = join(dir, "pre-snapshot-5c.sqlite");
    const preSnapshot = new DatabaseSync(dbPath);
    preSnapshot.exec(`
      CREATE TABLE sandbox_accounts (
        id TEXT PRIMARY KEY,
        preset_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        synthetic_email TEXT NOT NULL,
        synthetic_phone TEXT NOT NULL,
        role TEXT NOT NULL,
        provider TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0,
        email_verified_at TEXT,
        phone_verified INTEGER NOT NULL DEFAULT 0,
        phone_verified_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE account_sessions (
        token_hash TEXT PRIMARY KEY,
        session_id TEXT NOT NULL UNIQUE,
        account_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        revoked_at TEXT
      );
      CREATE TABLE account_application_drafts (
        account_id TEXT PRIMARY KEY,
        id TEXT NOT NULL UNIQUE,
        agency TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        months INTEGER,
        reason TEXT,
        household_size INTEGER,
        income_band TEXT,
        rent_arrears INTEGER,
        applicant_preset TEXT,
        landlord_preset TEXT,
        declaration INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft',
        confirmation_code TEXT,
        submitted_at TEXT,
        sample_documents TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    const insertAccount = preSnapshot.prepare(
      `INSERT INTO sandbox_accounts (
        id, preset_id, display_name, synthetic_email, synthetic_phone, role, provider, created_at
      ) VALUES (?, ?, ?, ?, '202-555-0100', 'applicant', 'google', '2026-12-06T00:00:00.000Z')`
    );
    insertAccount.run("acct-pre5c", "avery-morgan", "Pre5C User", "pre5c@example.test");
    insertAccount.run("acct-phase5c-sub", "jordan-lee", "Phase5C User", "p5c@example.test");
    insertAccount.run("acct-phase5c-draft", "avery-morgan", "Phase5C Draft", "draft@example.test");

    const insertDraft = preSnapshot.prepare(
      `INSERT INTO account_application_drafts (
        account_id, id, agency, revision, months, reason, household_size, income_band,
        rent_arrears, applicant_preset, landlord_preset, declaration, status, confirmation_code,
        submitted_at, sample_documents, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 3, 'lost-income', 2, 'under-2000', 2400, 'avery-morgan', 'cedar-commons', ?, ?, ?, ?, ?, '2026-12-06T00:00:00.000Z', '2026-12-07T00:00:00.000Z')`
    );
    const idPre5c = "22222222-2222-4222-8222-222222222222";
    const idSub5c = "33333333-3333-4333-8333-333333333333";
    const idDraft5c = "44444444-4444-4444-8444-444444444444";

    // Pre-5C submitted receipt with empty sample_documents
    insertDraft.run(
      "acct-pre5c",
      idPre5c,
      "cedar",
      5,
      1,
      "submitted",
      "HB-SIM-PRE5C001",
      "2026-12-06T01:00:00.000Z",
      "[]"
    );
    // Pre-snapshot Phase 5C submission with one valid ID + one missing/removed ID
    insertDraft.run(
      "acct-phase5c-sub",
      idSub5c,
      "cedar",
      6,
      1,
      "submitted",
      "HB-SIM-P5CNOSNP",
      "2026-12-07T01:00:00.000Z",
      JSON.stringify(["cedar-sample-notice", "removed-historical-fixture"])
    );
    // Active unsubmitted draft remains editable against current catalogue
    insertDraft.run(
      "acct-phase5c-draft",
      idDraft5c,
      "harbor",
      2,
      0,
      "draft",
      null,
      null,
      JSON.stringify(["harbor-sample-lease"])
    );
    preSnapshot.close();

    const store = openAccountStore(dbPath);
    try {
      expect(store.getDocumentMigrationReport()).toEqual({
        migratedEmptyCount: 1,
        migratedWithSnapshotCount: 1,
        recoveredIdsCount: 1,
        unrecoverableEntries: [
          {
            accountId: "acct-phase5c-sub",
            draftId: idSub5c,
            agency: "cedar",
            documentId: "removed-historical-fixture",
            reason:
              "Fixture ID is absent from the current catalogue; original display title and requirement label could not be recovered.",
          },
        ],
      });

      const sessPre = store.startSessionForAccount("acct-pre5c")!;
      expect(store.getApplicantAccountReceipt(sessPre.token, idPre5c)).toMatchObject({
        ok: true,
        receipt: { id: idPre5c, submittedDocuments: [], attachedDocuments: [] },
      });

      const sessSub = store.startSessionForAccount("acct-phase5c-sub")!;
      expect(store.getApplicantAccountReceipt(sessSub.token, idSub5c)).toMatchObject({
        ok: true,
        receipt: {
          id: idSub5c,
          submittedDocuments: [
            {
              id: "cedar-sample-notice",
              title: "Sample Written Past-Due Rent Notice — Cedar Commons",
              requirement: "Written past-due rent notice (demo)",
            },
            {
              id: "removed-historical-fixture",
              title: "Unavailable sample fixture (removed-historical-fixture)",
              requirement:
                "Original requirement unavailable after fixture catalogue change prior to snapshot migration",
              unrecoverable: true,
            },
          ],
        },
      });

      const sessDraft = store.startSessionForAccount("acct-phase5c-draft")!;
      expect(store.getApplicantAccountDraft(sessDraft.token)).toMatchObject({
        ok: true,
        draft: {
          id: idDraft5c,
          status: "draft",
          attachedDocuments: ["harbor-sample-lease"],
          submittedDocuments: null,
        },
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("shares submitted applications with one linked landlord, enforces session/role/account/programme/revision bounds, prevents duplicate requests & stale decisions, and keeps receipts immutable", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-landlord-req-"));
    let currentTime = 1_700_000_000;
    const store = openAccountStore(join(dir, "accounts.sqlite"), {
      nowSeconds: () => currentTime,
    });
    const anonDrafts = openDraftStore(join(dir, "anon-drafts.sqlite"));

    try {
      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const landlord1 = store.enroll("taylor-chen", "email-password");
      const landlord2 = store.enroll("taylor-chen", "microsoft");

      // Start & save an unsubmitted draft first -> cannot share before submission
      const started = store.startApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        "cedar"
      );
      if (!started.ok || !started.draft) throw new Error("Expected started draft");
      const draftId = started.draft.id;

      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          documentId: "cedar-sample-lease",
        })
      ).toMatchObject({ ok: true, draft: { revision: 2 } });

      // Attach income notice too to verify it is NOT exposed in landlord verification requests
      expect(
        store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
          documentId: "cedar-sample-income",
        })
      ).toMatchObject({ ok: true, draft: { revision: 3 } });

      expect(
        store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 3,
          months: "3",
          reason: "lost-income",
          householdSize: "2",
          incomeBand: "under-2000",
          rentArrears: "2400",
          applicantPreset: "avery-morgan",
          landlordPreset: "cedar-commons",
        })
      ).toMatchObject({ ok: true, draft: { revision: 4 } });

      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "not-submitted" });

      // Submit draft cleanly (revision 5)
      currentTime += 20;
      store.confirmEmail(avery.token, avery.session.sessionId);
      const submitted = store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        proofbenchApprovedAccountId: avery.account.id,
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 4,
        declaration: true,
      });
      if (!submitted.ok) throw new Error("Expected submission");
      const confirmationCode = submitted.draft.confirmationCode;
      const submittedAt = submitted.draft.submittedAt;

      // Reject wrong role, stale sessionId, wrong programme scope, and non-landlord targets
      expect(
        store.shareDraftWithLandlord(landlord1.token, landlord1.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "role" });
      expect(
        store.shareDraftWithLandlord(avery.token, jordan.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "conflict" });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "harbor",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 1,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: jordan.account.id,
        })
      ).toEqual({ ok: false, reason: "invalid-landlord" });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: "nonexistent-landlord-id",
        })
      ).toEqual({ ok: false, reason: "invalid-landlord" });

      // Share cleanly with landlord1 -> lease & arrears only, income fields excluded
      currentTime += 20;
      const shared = store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedPreviousRequestId: "",
        expectedPreviousRevision: 0,
        landlordAccountId: landlord1.account.id,
      });
      expect(shared).toMatchObject({
        ok: true,
        request: {
          applicantAccountId: avery.account.id,
          landlordAccountId: landlord1.account.id,
          draftId,
          agency: "cedar",
          confirmationCode,
          propertyPreset: "cedar-commons",
          applicantPreset: "avery-morgan",
          months: 3,
          rentArrears: 2400,
          leaseDocumentTitle: "Sample Lease Agreement — Cedar Commons Unit 2A",
          status: "pending",
          revision: 1,
          landlordNotePreset: "none",
          respondedAt: null,
        },
      });
      if (!shared.ok) throw new Error("Expected created landlord request");
      const reqId = shared.request.id;
      expect("incomeBand" in shared.request).toBe(false);
      expect("householdSize" in shared.request).toBe(false);
      expect("reason" in shared.request).toBe(false);
      expect(JSON.stringify(shared.request)).not.toContain("cedar-sample-income");

      // Prevent duplicate requests (both same landlord and a second landlord)
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "duplicate-request" });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: landlord2.account.id,
        })
      ).toEqual({ ok: false, reason: "duplicate-request" });

      // Isolation: landlord1 sees it, landlord2 and applicants do not
      expect(store.listLandlordVerificationRequests(landlord1.token)).toMatchObject({
        ok: true,
        requests: [{ id: reqId, status: "pending", revision: 1 }],
      });
      expect(store.listLandlordVerificationRequests(landlord2.token)).toMatchObject({
        ok: true,
        requests: [],
      });
      expect(store.getLandlordVerificationRequest(landlord2.token, reqId)).toEqual({
        ok: false,
        reason: "forbidden",
      });
      expect(store.listLandlordVerificationRequests(avery.token)).toEqual({
        ok: false,
        reason: "role",
      });
      expect(store.getApplicantLandlordRequest(jordan.token, draftId)).toEqual({
        ok: false,
        reason: "forbidden",
      });
      expect(store.getApplicantLandlordRequest(jordan.token)).toMatchObject({
        ok: true,
        request: null,
      });

      // Enforce linked landlord, role, session, programme, and input checks on response
      expect(
        store.respondToLandlordRequest(landlord2.token, landlord2.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
          notePreset: "confirmed-ledger-match",
        })
      ).toEqual({ ok: false, reason: "forbidden" });
      expect(
        store.respondToLandlordRequest(avery.token, avery.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
        })
      ).toEqual({ ok: false, reason: "role" });
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord2.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
        })
      ).toEqual({ ok: false, reason: "conflict" });
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "harbor",
          expectedRevision: 1,
          decision: "confirmed",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "approved",
          notePreset: "confirmed-ledger-match",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });

      // Compatibility helpers & server transaction reject both mismatch directions while preserving pending v1
      expect(isCompatibleLandlordDecisionNote("confirmed", "none")).toBe(true);
      expect(isCompatibleLandlordDecisionNote("discrepancy", "none")).toBe(true);
      expect(isCompatibleLandlordDecisionNote("confirmed", "confirmed-ledger-match")).toBe(true);
      expect(isCompatibleLandlordDecisionNote("confirmed", "discrepancy-arrears")).toBe(false);
      expect(isCompatibleLandlordDecisionNote("discrepancy", "confirmed-ledger-match")).toBe(false);
      expect(listCompatibleLandlordNoteOptions("confirmed").map((o) => o.id)).toEqual([
        "none",
        "confirmed-ledger-match",
      ]);
      expect(listCompatibleLandlordNoteOptions("discrepancy").map((o) => o.id)).toEqual([
        "none",
        "discrepancy-arrears",
        "discrepancy-lease",
      ]);

      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
          notePreset: "discrepancy-arrears",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
          notePreset: "discrepancy-lease",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "discrepancy",
          notePreset: "confirmed-ledger-match",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(store.getLandlordVerificationRequest(landlord1.token, reqId)).toMatchObject({
        ok: true,
        request: { status: "pending", revision: 1, landlordNotePreset: "none", respondedAt: null },
      });

      // Landlord1 confirms details at revision 1 -> revision 2
      currentTime += 30;
      const confirmed = store.respondToLandlordRequest(
        landlord1.token,
        landlord1.session.sessionId,
        {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
          notePreset: "confirmed-ledger-match",
        }
      );
      expect(confirmed).toMatchObject({
        ok: true,
        request: {
          id: reqId,
          status: "confirmed",
          revision: 2,
          landlordNotePreset: "confirmed-ledger-match",
        },
      });

      // Mismatched discrepancy decision reusing old confirmed note is rejected & leaves v2 intact
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
          decision: "discrepancy",
          notePreset: "confirmed-ledger-match",
        })
      ).toEqual({ ok: false, reason: "invalid-input" });
      expect(store.getLandlordVerificationRequest(landlord1.token, reqId)).toMatchObject({
        ok: true,
        request: { status: "confirmed", revision: 2, landlordNotePreset: "confirmed-ledger-match" },
      });

      // Stale response with expectedRevision: 1 cannot overwrite newer confirmed decision
      currentTime += 10;
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "discrepancy",
          notePreset: "discrepancy-arrears",
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(store.getLandlordVerificationRequest(landlord1.token, reqId)).toMatchObject({
        ok: true,
        request: {
          status: "confirmed",
          revision: 2,
          landlordNotePreset: "confirmed-ledger-match",
        },
      });

      // Switching decision with "none" ("No additional synthetic note") works cleanly (v2 -> v3 -> v4)
      currentTime += 10;
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
          decision: "discrepancy",
          notePreset: "none",
        })
      ).toMatchObject({
        ok: true,
        request: { status: "discrepancy", revision: 3, landlordNotePreset: "none" },
      });
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 3,
          decision: "confirmed",
          notePreset: "none",
        })
      ).toMatchObject({
        ok: true,
        request: { status: "confirmed", revision: 4, landlordNotePreset: "none" },
      });

      // Updating with matching revision 4 -> discrepancy + compatible note at revision 5
      currentTime += 15;
      const flagged = store.respondToLandlordRequest(
        landlord1.token,
        landlord1.session.sessionId,
        {
          expectedRequestId: reqId,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 4,
          decision: "discrepancy",
          notePreset: "discrepancy-arrears",
        }
      );
      expect(flagged).toMatchObject({
        ok: true,
        request: {
          id: reqId,
          status: "discrepancy",
          revision: 5,
          landlordNotePreset: "discrepancy-arrears",
        },
      });

      // Applicant sees response status cleanly, while receipt remains immutable
      expect(store.getApplicantLandlordRequest(avery.token, draftId)).toMatchObject({
        ok: true,
        request: {
          id: reqId,
          landlordAccountId: landlord1.account.id,
          status: "discrepancy",
          revision: 5,
          landlordNotePreset: "discrepancy-arrears",
        },
      });
      expect(store.getApplicantAccountReceipt(avery.token, draftId)).toMatchObject({
        ok: true,
        receipt: {
          id: draftId,
          revision: 5,
          confirmationCode,
          submittedAt,
          months: 3,
          rentArrears: 2400,
          attachedDocuments: ["cedar-sample-lease", "cedar-sample-income"],
        },
      });

      // Signed-out sessions denied on both applicant and landlord request checks
      expect(store.signOut(landlord1.token, landlord1.session.sessionId)).toBe("signed-out");
      expect(store.listLandlordVerificationRequests(landlord1.token)).toEqual({
        ok: false,
        reason: "session",
      });
      expect(store.getLandlordVerificationRequest(landlord1.token, reqId)).toEqual({
        ok: false,
        reason: "session",
      });

      // Anonymous drafts stay separate
      const anonToken = anonDrafts.start("harbor");
      expect(anonDrafts.read(anonToken)).toBeUndefined();
      expect(store.listLandlordVerificationRequests(anonToken)).toEqual({
        ok: false,
        reason: "session",
      });
    } finally {
      anonDrafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("lets applicants withdraw pending requests, keeps withdrawn history, removes access from prior landlord, creates new IDs on resend, and enforces first-write-wins between withdrawal and response", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-withdraw-resend-"));
    let currentTime = 1_700_000_000;
    const store = openAccountStore(join(dir, "accounts.sqlite"), {
      nowSeconds: () => currentTime,
    });
    const anonDrafts = openDraftStore(join(dir, "anon-drafts.sqlite"));

    try {
      const avery = store.enroll("avery-morgan", "google");
      const jordan = store.enroll("jordan-lee", "login-gov");
      const landlord1 = store.enroll("taylor-chen", "email-password");
      const landlord2 = store.enroll("taylor-chen", "microsoft");

      const started = store.startApplicantAccountDraft(
        avery.token,
        avery.session.sessionId,
        "cedar"
      );
      if (!started.ok || !started.draft) throw new Error("Expected started draft");
      const draftId = started.draft.id;

      store.attachApplicantAccountDocument(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 1,
        documentId: "cedar-sample-lease",
      });
      store.saveApplicantAccountDraft(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 2,
        months: "3",
        reason: "lost-income",
        householdSize: "2",
        incomeBand: "under-2000",
        rentArrears: "2400",
        applicantPreset: "avery-morgan",
        landlordPreset: "cedar-commons",
      });
      store.confirmEmail(avery.token, avery.session.sessionId);
      const submitted = store.submitApplicantAccountDraft(avery.token, avery.session.sessionId, {
        proofbenchApprovedAccountId: avery.account.id,
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedRevision: 3,
        declaration: true,
      });
      if (!submitted.ok) throw new Error("Expected submission");
      const confirmationCode = submitted.draft.confirmationCode;
      const submittedAt = submitted.draft.submittedAt;

      // Initial share with Landlord 1 -> req1 (pending, v1)
      currentTime += 10;
      const shared1 = store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedPreviousRequestId: "",
        expectedPreviousRevision: 0,
        landlordAccountId: landlord1.account.id,
      });
      if (!shared1.ok) throw new Error("Expected initial share");
      expect(shared1.isResend).toBe(false);
      const req1 = shared1.request.id;

      // Ownership, role, session binding, programme scope, and revision checks on withdraw
      expect(
        store.withdrawApplicantLandlordRequest(jordan.token, jordan.session.sessionId, {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "forbidden" });
      expect(
        store.withdrawApplicantLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "role" });
      expect(
        store.withdrawApplicantLandlordRequest(avery.token, jordan.session.sessionId, {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "conflict" });
      expect(
        store.withdrawApplicantLandlordRequest(avery.token, avery.session.sessionId, {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "harbor",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.withdrawApplicantLandlordRequest(avery.token, avery.session.sessionId, {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });

      // Order 1: Applicant withdrawal wins first -> req1 becomes withdrawn at v2
      currentTime += 10;
      const withdrawn = store.withdrawApplicantLandlordRequest(
        avery.token,
        avery.session.sessionId,
        {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        }
      );
      expect(withdrawn).toMatchObject({
        ok: true,
        request: {
          id: req1,
          landlordAccountId: landlord1.account.id,
          status: "withdrawn",
          revision: 2,
        },
      });
      if (!withdrawn.ok) throw new Error("Expected withdrawal");
      expect(withdrawn.request.withdrawnAt).toBeTruthy();

      // Stale / duplicate withdraw rejected cleanly
      expect(
        store.withdrawApplicantLandlordRequest(avery.token, avery.session.sessionId, {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.withdrawApplicantLandlordRequest(avery.token, avery.session.sessionId, {
          expectedRequestId: req1,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
        })
      ).toEqual({ ok: false, reason: "not-pending" });

      // Previous landlord loses list, detail, and response access; concurrent late response fails cleanly
      expect(store.listLandlordVerificationRequests(landlord1.token)).toMatchObject({
        ok: true,
        requests: [],
      });
      expect(store.getLandlordVerificationRequest(landlord1.token, req1)).toEqual({
        ok: false,
        reason: "forbidden",
      });
      expect(
        store.respondToLandlordRequest(landlord1.token, landlord1.session.sessionId, {
          expectedRequestId: req1,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
          notePreset: "confirmed-ledger-match",
        })
      ).toEqual({ ok: false, reason: "forbidden" });

      // Applicant has no active request, yet keeps withdrawn req1 in history
      expect(store.getApplicantLandlordRequest(avery.token, draftId)).toMatchObject({
        ok: true,
        request: null,
        history: [
          {
            id: req1,
            landlordAccountId: landlord1.account.id,
            status: "withdrawn",
            revision: 2,
          },
        ],
      });

      // Submitting the stale original share form (empty history) after req1 withdrawal is rejected
      // and leaves history & landlord access unchanged
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: "",
          expectedPreviousRevision: 0,
          landlordAccountId: landlord2.account.id,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: req1,
          expectedPreviousRevision: 1,
          landlordAccountId: landlord2.account.id,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(store.listLandlordVerificationRequests(landlord2.token)).toMatchObject({
        ok: true,
        requests: [],
      });
      expect(store.getApplicantLandlordRequest(avery.token, draftId)).toMatchObject({
        ok: true,
        request: null,
        history: [{ id: req1, status: "withdrawn", revision: 2 }],
      });

      // Resend explicitly bound to withdrawn req1 (v2) to Landlord 2 -> creates req2 & enforces single active request
      currentTime += 10;
      const resent = store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedPreviousRequestId: req1,
        expectedPreviousRevision: 2,
        landlordAccountId: landlord2.account.id,
      });
      expect(resent).toMatchObject({
        ok: true,
        isResend: true,
        request: {
          landlordAccountId: landlord2.account.id,
          status: "pending",
          revision: 1,
          withdrawnAt: null,
        },
      });
      if (!resent.ok) throw new Error("Expected resend");
      const req2 = resent.request.id;
      expect(req2).not.toBe(req1);

      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: req1,
          expectedPreviousRevision: 2,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "duplicate-request" });

      // Withdraw req2 cleanly -> submitting an older resend bound to req1 (v2) must be rejected cleanly
      currentTime += 10;
      const withdrawn2 = store.withdrawApplicantLandlordRequest(
        avery.token,
        avery.session.sessionId,
        {
          expectedRequestId: req2,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        }
      );
      expect(withdrawn2).toMatchObject({
        ok: true,
        request: { id: req2, status: "withdrawn", revision: 2 },
      });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: req1,
          expectedPreviousRevision: 2,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedPreviousRequestId: req2,
          expectedPreviousRevision: 1,
          landlordAccountId: landlord1.account.id,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(store.listLandlordVerificationRequests(landlord1.token)).toMatchObject({
        ok: true,
        requests: [],
      });
      expect(store.listLandlordVerificationRequests(landlord2.token)).toMatchObject({
        ok: true,
        requests: [],
      });
      expect(store.getApplicantLandlordRequest(avery.token, draftId)).toMatchObject({
        ok: true,
        request: null,
        history: [
          { id: req2, status: "withdrawn", revision: 2, landlordAccountId: landlord2.account.id },
          { id: req1, status: "withdrawn", revision: 2, landlordAccountId: landlord1.account.id },
        ],
      });

      // Valid resend bound to latest withdrawn req2 (v2) -> req3
      currentTime += 10;
      const resent2 = store.shareDraftWithLandlord(avery.token, avery.session.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedPreviousRequestId: req2,
        expectedPreviousRevision: 2,
        landlordAccountId: landlord2.account.id,
      });
      expect(resent2).toMatchObject({
        ok: true,
        isResend: true,
        request: {
          landlordAccountId: landlord2.account.id,
          status: "pending",
          revision: 1,
          withdrawnAt: null,
        },
      });
      if (!resent2.ok) throw new Error("Expected second resend");
      const req3 = resent2.request.id;
      expect(req3).not.toBe(req2);
      expect(req3).not.toBe(req1);

      expect(store.listLandlordVerificationRequests(landlord1.token)).toMatchObject({
        ok: true,
        requests: [],
      });
      expect(store.listLandlordVerificationRequests(landlord2.token)).toMatchObject({
        ok: true,
        requests: [{ id: req3, status: "pending", revision: 1 }],
      });

      // Order 2: Landlord 2 responds FIRST on req3 -> stale applicant withdrawal loses & response stands
      currentTime += 10;
      const confirmed3 = store.respondToLandlordRequest(
        landlord2.token,
        landlord2.session.sessionId,
        {
          expectedRequestId: req3,
          expectedApplicantId: avery.account.id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
          decision: "confirmed",
          notePreset: "confirmed-ledger-match",
        }
      );
      expect(confirmed3).toMatchObject({
        ok: true,
        request: { id: req3, status: "confirmed", revision: 2 },
      });

      // Both stale v1 and current v2 withdrawal attempts fail cleanly after landlord responded
      expect(
        store.withdrawApplicantLandlordRequest(avery.token, avery.session.sessionId, {
          expectedRequestId: req3,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        })
      ).toEqual({ ok: false, reason: "revision-conflict" });
      expect(
        store.withdrawApplicantLandlordRequest(avery.token, avery.session.sessionId, {
          expectedRequestId: req3,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 2,
        })
      ).toEqual({ ok: false, reason: "not-pending" });

      // History preserves newest active confirmed req3 + withdrawn req2 + withdrawn req1; receipt untouched
      expect(store.getApplicantLandlordRequest(avery.token, draftId)).toMatchObject({
        ok: true,
        request: { id: req3, status: "confirmed", revision: 2 },
        history: [
          { id: req3, status: "confirmed", landlordAccountId: landlord2.account.id },
          { id: req2, status: "withdrawn", landlordAccountId: landlord2.account.id },
          { id: req1, status: "withdrawn", landlordAccountId: landlord1.account.id },
        ],
      });
      expect(store.getApplicantAccountReceipt(avery.token, draftId)).toMatchObject({
        ok: true,
        receipt: {
          id: draftId,
          revision: 4,
          confirmationCode,
          submittedAt,
          attachedDocuments: ["cedar-sample-lease"],
        },
      });
    } finally {
      anonDrafts.close();
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("migrates Phase 6A landlord_verification_requests tables safely so withdrawn history and resend work cleanly", () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-migrate-6a-"));
    const dbPath = join(dir, "phase6a.sqlite");
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE sandbox_accounts (
        id TEXT PRIMARY KEY,
        preset_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        synthetic_email TEXT NOT NULL,
        synthetic_phone TEXT NOT NULL,
        role TEXT NOT NULL,
        provider TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0,
        email_verified_at TEXT,
        phone_verified INTEGER NOT NULL DEFAULT 0,
        phone_verified_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE account_application_drafts (
        account_id TEXT PRIMARY KEY,
        id TEXT NOT NULL UNIQUE,
        agency TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        months INTEGER,
        reason TEXT,
        household_size INTEGER,
        income_band TEXT,
        rent_arrears INTEGER,
        applicant_preset TEXT,
        landlord_preset TEXT,
        declaration INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft',
        confirmation_code TEXT,
        submitted_at TEXT,
        sample_documents TEXT NOT NULL DEFAULT '[]',
        submitted_documents_snapshot TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE landlord_verification_requests (
        id TEXT PRIMARY KEY,
        applicant_account_id TEXT NOT NULL,
        landlord_account_id TEXT NOT NULL,
        draft_id TEXT NOT NULL,
        agency TEXT NOT NULL,
        confirmation_code TEXT NOT NULL,
        property_preset TEXT NOT NULL,
        applicant_preset TEXT,
        months INTEGER NOT NULL,
        rent_arrears INTEGER NOT NULL,
        lease_document_title TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        revision INTEGER NOT NULL DEFAULT 1,
        landlord_note TEXT NOT NULL DEFAULT 'none',
        requested_at TEXT NOT NULL,
        responded_at TEXT,
        updated_at TEXT NOT NULL,
        UNIQUE (applicant_account_id, draft_id)
      );
    `);

    const insAcct = legacy.prepare(
      `INSERT INTO sandbox_accounts (
        id, preset_id, display_name, synthetic_email, synthetic_phone, role, provider, created_at
      ) VALUES (?, ?, ?, 'x@example.test', '202-555-0100', ?, 'google', '2026-12-08T00:00:00.000Z')`
    );
    insAcct.run("acct-app", "avery-morgan", "Avery J. Morgan", "applicant");
    insAcct.run("acct-ll1", "taylor-chen", "Taylor 1", "landlord");
    insAcct.run("acct-ll2", "taylor-chen", "Taylor 2", "landlord");

    const draftId = "55555555-5555-4555-8555-555555555555";
    const req1Id = "66666666-6666-4666-8666-666666666666";
    legacy
      .prepare(
        `INSERT INTO account_application_drafts (
          account_id, id, agency, revision, months, reason, household_size, income_band,
          rent_arrears, applicant_preset, landlord_preset, declaration, status, confirmation_code,
          submitted_at, sample_documents, submitted_documents_snapshot, created_at, updated_at
        ) VALUES (
          'acct-app', ?, 'cedar', 4, 3, 'lost-income', 2, 'under-2000',
          2400, 'avery-morgan', 'cedar-commons', 1, 'submitted', 'HB-SIM-MIGR6A01',
          '2026-12-08T01:00:00.000Z', '[]', '[]', '2026-12-08T00:00:00.000Z', '2026-12-08T01:00:00.000Z'
        )`
      )
      .run(draftId);
    legacy
      .prepare(
        `INSERT INTO landlord_verification_requests (
          id, applicant_account_id, landlord_account_id, draft_id, agency, confirmation_code,
          property_preset, applicant_preset, months, rent_arrears, lease_document_title,
          status, revision, landlord_note, requested_at, responded_at, updated_at
        ) VALUES (
          ?, 'acct-app', 'acct-ll1', ?, 'cedar', 'HB-SIM-MIGR6A01',
          'cedar-commons', 'avery-morgan', 3, 2400, NULL,
          'pending', 1, 'none', '2026-12-08T02:00:00.000Z', NULL, '2026-12-08T02:00:00.000Z'
        )`
      )
      .run(req1Id, draftId);
    legacy.close();

    const store = openAccountStore(dbPath);
    try {
      const appSess = store.startSessionForAccount("acct-app")!;
      expect(
        store.withdrawApplicantLandlordRequest(appSess.token, appSess.sessionId, {
          expectedRequestId: req1Id,
          expectedDraftId: draftId,
          expectedAgency: "cedar",
          expectedRevision: 1,
        })
      ).toMatchObject({ ok: true, request: { id: req1Id, status: "withdrawn", revision: 2 } });

      const resent = store.shareDraftWithLandlord(appSess.token, appSess.sessionId, {
        expectedDraftId: draftId,
        expectedAgency: "cedar",
        expectedPreviousRequestId: req1Id,
        expectedPreviousRevision: 2,
        landlordAccountId: "acct-ll2",
      });
      expect(resent).toMatchObject({
        ok: true,
        isResend: true,
        request: { landlordAccountId: "acct-ll2", status: "pending", revision: 1 },
      });
      if (!resent.ok) throw new Error("Expected migrated resend");
      expect(resent.request.id).not.toBe(req1Id);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rechecks schema under the migration lock and preserves withdrawn_at across concurrent opens", async () => {
    const dir = mkdtempSync(join(tmpdir(), "hb-acct-concurrent-migrate-"));
    const dbPath = join(dir, "concurrent-phase6a.sqlite");
    const setup = new DatabaseSync(dbPath);
    setup.exec(`
      CREATE TABLE sandbox_accounts (
        id TEXT PRIMARY KEY,
        preset_id TEXT NOT NULL,
        display_name TEXT NOT NULL,
        synthetic_email TEXT NOT NULL,
        synthetic_phone TEXT NOT NULL,
        role TEXT NOT NULL,
        provider TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0,
        email_verified_at TEXT,
        phone_verified INTEGER NOT NULL DEFAULT 0,
        phone_verified_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE account_application_drafts (
        account_id TEXT PRIMARY KEY,
        id TEXT NOT NULL UNIQUE,
        agency TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        months INTEGER,
        reason TEXT,
        household_size INTEGER,
        income_band TEXT,
        rent_arrears INTEGER,
        applicant_preset TEXT,
        landlord_preset TEXT,
        declaration INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft',
        confirmation_code TEXT,
        submitted_at TEXT,
        sample_documents TEXT NOT NULL DEFAULT '[]',
        submitted_documents_snapshot TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE landlord_verification_requests (
        id TEXT PRIMARY KEY,
        applicant_account_id TEXT NOT NULL,
        landlord_account_id TEXT NOT NULL,
        draft_id TEXT NOT NULL,
        agency TEXT NOT NULL,
        confirmation_code TEXT NOT NULL,
        property_preset TEXT NOT NULL,
        applicant_preset TEXT,
        months INTEGER NOT NULL,
        rent_arrears INTEGER NOT NULL,
        lease_document_title TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        revision INTEGER NOT NULL DEFAULT 1,
        landlord_note TEXT NOT NULL DEFAULT 'none',
        requested_at TEXT NOT NULL,
        responded_at TEXT,
        updated_at TEXT NOT NULL,
        UNIQUE (applicant_account_id, draft_id)
      );
    `);

    const insAcct = setup.prepare(
      `INSERT INTO sandbox_accounts (
        id, preset_id, display_name, synthetic_email, synthetic_phone, role, provider, created_at
      ) VALUES (?, ?, ?, 'x@example.test', '202-555-0100', ?, 'google', '2026-12-08T00:00:00.000Z')`
    );
    insAcct.run("acct-app", "avery-morgan", "Avery J. Morgan", "applicant");
    insAcct.run("acct-ll1", "taylor-chen", "Taylor 1", "landlord");
    insAcct.run("acct-ll2", "taylor-chen", "Taylor 2", "landlord");

    const draftId = "77777777-7777-4777-8777-777777777777";
    const req1Id = "88888888-8888-4888-8888-888888888888";
    setup
      .prepare(
        `INSERT INTO account_application_drafts (
          account_id, id, agency, revision, months, reason, household_size, income_band,
          rent_arrears, applicant_preset, landlord_preset, declaration, status, confirmation_code,
          submitted_at, sample_documents, submitted_documents_snapshot, created_at, updated_at
        ) VALUES (
          'acct-app', ?, 'cedar', 4, 3, 'lost-income', 2, 'under-2000',
          2400, 'avery-morgan', 'cedar-commons', 1, 'submitted', 'HB-SIM-CONC6B01',
          '2026-12-08T01:00:00.000Z', '[]', '[]', '2026-12-08T00:00:00.000Z', '2026-12-08T01:00:00.000Z'
        )`
      )
      .run(draftId);
    setup
      .prepare(
        `INSERT INTO landlord_verification_requests (
          id, applicant_account_id, landlord_account_id, draft_id, agency, confirmation_code,
          property_preset, applicant_preset, months, rent_arrears, lease_document_title,
          status, revision, landlord_note, requested_at, responded_at, updated_at
        ) VALUES (
          ?, 'acct-app', 'acct-ll1', ?, 'cedar', 'HB-SIM-CONC6B01',
          'cedar-commons', 'avery-morgan', 3, 2400, NULL,
          'pending', 1, 'none', '2026-12-08T02:00:00.000Z', NULL, '2026-12-08T02:00:00.000Z'
        )`
      )
      .run(req1Id, draftId);
    setup.close();

    const preservedWithdrawnAt = "2026-12-09T12:34:56.000Z";
    const workerCode = `
      const { parentPort, workerData } = require("node:worker_threads");
      const { DatabaseSync } = require("node:sqlite");
      const db = new DatabaseSync(workerData.dbPath);
      db.exec("PRAGMA busy_timeout = 5000;");
      db.exec("PRAGMA foreign_keys = OFF;");
      db.exec("BEGIN IMMEDIATE;");
      parentPort.postMessage("locked");
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150);
      db.exec(\`
        CREATE TABLE landlord_verification_requests_next (
          id TEXT PRIMARY KEY,
          applicant_account_id TEXT NOT NULL,
          landlord_account_id TEXT NOT NULL,
          draft_id TEXT NOT NULL,
          agency TEXT NOT NULL,
          confirmation_code TEXT NOT NULL,
          property_preset TEXT NOT NULL,
          applicant_preset TEXT,
          months INTEGER NOT NULL,
          rent_arrears INTEGER NOT NULL,
          lease_document_title TEXT,
          status TEXT NOT NULL DEFAULT 'pending',
          revision INTEGER NOT NULL DEFAULT 1,
          landlord_note TEXT NOT NULL DEFAULT 'none',
          requested_at TEXT NOT NULL,
          responded_at TEXT,
          withdrawn_at TEXT,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (applicant_account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE,
          FOREIGN KEY (landlord_account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE,
          FOREIGN KEY (draft_id) REFERENCES account_application_drafts (id) ON DELETE CASCADE
        );
        INSERT INTO landlord_verification_requests_next (
          id, applicant_account_id, landlord_account_id, draft_id, agency,
          confirmation_code, property_preset, applicant_preset, months, rent_arrears,
          lease_document_title, status, revision, landlord_note,
          requested_at, responded_at, withdrawn_at, updated_at
        )
        SELECT
          id, applicant_account_id, landlord_account_id, draft_id, agency,
          confirmation_code, property_preset, applicant_preset, months, rent_arrears,
          lease_document_title, 'withdrawn', 2, landlord_note,
          requested_at, responded_at, '${preservedWithdrawnAt}', '${preservedWithdrawnAt}'
        FROM landlord_verification_requests;
        DROP TABLE landlord_verification_requests;
        ALTER TABLE landlord_verification_requests_next RENAME TO landlord_verification_requests;
        CREATE UNIQUE INDEX IF NOT EXISTS idx_active_landlord_request_per_draft
        ON landlord_verification_requests (applicant_account_id, draft_id)
        WHERE status != 'withdrawn';
      \`);
      db.exec("COMMIT");
      db.exec("PRAGMA foreign_keys = ON;");
      db.close();
      parentPort.postMessage("done");
    `;

    const worker = new Worker(workerCode, {
      eval: true,
      workerData: { dbPath },
    });

    const store = await new Promise<ReturnType<typeof openAccountStore>>((resolve, reject) => {
      let workerDone = false;
      let openedStore: ReturnType<typeof openAccountStore> | undefined;
      worker.on("error", reject);
      worker.on("message", (msg) => {
        if (msg === "locked") {
          try {
            openedStore = openAccountStore(dbPath);
            if (workerDone) resolve(openedStore);
          } catch (error) {
            reject(error);
          }
        } else if (msg === "done") {
          workerDone = true;
          if (openedStore) resolve(openedStore);
        }
      });
    });
    await worker.terminate();

    try {
      const appSess = store.startSessionForAccount("acct-app")!;
      expect(store.getApplicantLandlordRequest(appSess.token, draftId)).toMatchObject({
        ok: true,
        request: null,
        history: [
          {
            id: req1Id,
            status: "withdrawn",
            revision: 2,
            withdrawnAt: preservedWithdrawnAt,
          },
        ],
      });

      const inspect = new DatabaseSync(dbPath);
      const indexRow = inspect
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_active_landlord_request_per_draft'"
        )
        .get() as { name: string } | undefined;
      inspect.close();
      expect(indexRow?.name).toBe("idx_active_landlord_request_per_draft");
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
