import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  accountOnboardingPercent,
  isAccountPreset,
  isAuthProvider,
} from "../../src/features/accounts/config";
import { openAccountStore } from "../../src/features/accounts/store";
import { openDraftStore } from "../../src/features/drafts/store";

describe("sandbox account onboarding, verification, and sessions", () => {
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
});
