import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  draftCompletion,
  parseDraft,
  parseExtendedDraft,
} from "../../src/features/drafts/config";
import { openDraftStore } from "../../src/features/drafts/store";

describe("sandbox application drafts", () => {
  it("enforces the selected agency policy and accepts partial drafts", () => {
    expect(parseDraft("cedar", "4", "")).toBeNull();
    expect(parseDraft("cedar", "2", "unexpected-expense")).toBeNull();
    expect(parseDraft("cedar", "", "lost-income")).toEqual({ months: null, reason: "lost-income" });
  });

  it("validates extended synthetic draft fields and tracks completion", () => {
    expect(
      parseExtendedDraft("harbor", {
        months: "3",
        reason: "unexpected-expense",
        householdSize: "9",
        incomeBand: "2000-3500",
        rentArrears: "1500",
        applicantPreset: "avery-morgan",
        landlordPreset: "pine-crest",
        declaration: "on",
      })
    ).toBeNull();

    const parsed = parseExtendedDraft("oakridge", {
      months: "4",
      reason: "lost-income",
      householdSize: "3",
      incomeBand: "2000-3500",
      rentArrears: "3600",
      applicantPreset: "jordan-lee",
      landlordPreset: "harbor-oak",
      declaration: "on",
    });
    expect(parsed).toMatchObject({
      months: 4,
      reason: "lost-income",
      householdSize: 3,
      incomeBand: "2000-3500",
      rentArrears: 3600,
      applicantPreset: "jordan-lee",
      landlordPreset: "harbor-oak",
      declaration: true,
    });
    expect(draftCompletion(undefined).percent).toBe(15);
  });

  it("isolates owners and tenants, binds forms to session owner and draft ID, and protects concurrent edits", () => {
    const directory = mkdtempSync(join(tmpdir(), "housingbridge-"));
    const filename = join(directory, "drafts.sqlite");
    let store = openDraftStore(filename);
    try {
      const actor = store.start("harbor");
      const actorInfo = store.session(actor)!;
      const sameTenant = store.start("harbor");
      const otherTenant = store.start("cedar");
      const otherInfo = store.session(otherTenant)!;
      const input = { months: 4, reason: "unexpected-expense" };

      // Stale session owner binding cannot mutate a replacement session even at revision 0
      expect(store.save(otherTenant, 0, { months: 2, reason: "lost-income" }, { owner: actorInfo.owner, draftId: "" })).toBe("conflict");
      expect(store.read(otherTenant)).toBeUndefined();

      expect(store.save(actor, 0, input, { owner: actorInfo.owner, draftId: "" })).toBe("saved");
      expect(store.save(actor, 0, input, { owner: actorInfo.owner, draftId: "" })).toBe("conflict");
      expect(store.read(sameTenant)).toBeUndefined();
      expect(store.read(otherTenant)).toBeUndefined();
      expect(store.save(otherTenant, 1, input)).toBe("conflict");
      expect(store.save("fake", 0, input)).toBe("session");

      store.close();
      store = openDraftStore(filename);
      const savedDraft = store.read(actor)!;
      expect(savedDraft).toMatchObject({ ...input, revision: 1 });

      // Mismatched draftId on existing revision is rejected
      expect(store.save(actor, 1, { months: 5, reason: null }, { owner: actorInfo.owner, draftId: "wrong-id" })).toBe("conflict");
      expect(store.save(actor, 1, { months: 5, reason: null }, { owner: actorInfo.owner, draftId: savedDraft.id })).toBe("saved");
      expect(store.save(actor, 1, input, { owner: actorInfo.owner, draftId: savedDraft.id })).toBe("conflict");
      expect(store.read(actor)).toMatchObject({ months: 5, reason: null, revision: 2 });

      // Incomplete submission is rejected
      expect(store.submit(actor, 2, undefined, { owner: actorInfo.owner, draftId: savedDraft.id })).toBe("incomplete");

      // Complete submission checks revision, owner, and draftId
      const completeDraft = {
        months: 5,
        reason: "lost-income",
        householdSize: 2,
        incomeBand: "2000-3500" as const,
        rentArrears: 4200,
        applicantPreset: "avery-morgan" as const,
        landlordPreset: "pine-crest" as const,
        declaration: true,
      };
      expect(store.submit(actor, 2, completeDraft, { owner: otherInfo.owner, draftId: savedDraft.id })).toBe("conflict");
      expect(store.submit(actor, 1, completeDraft, { owner: actorInfo.owner, draftId: savedDraft.id })).toBe("conflict");
      expect(store.submit(actor, 2, completeDraft, { owner: actorInfo.owner, draftId: savedDraft.id })).toBe("submitted");
      const submitted = store.read(actor);
      expect(submitted?.status).toBe("submitted");
      expect(submitted?.confirmationCode).toMatch(/^HB-SIM-[A-F0-9]{8}$/);
      expect(draftCompletion(submitted).percent).toBe(100);
      expect(store.save(actor, 4, completeDraft)).toBe("conflict");

      // Binding checks on clearBound: reject missing, malformed, and mismatched owners without clearing
      expect(store.clearBound(actor, null)).toBe("invalid");
      expect(store.clearBound(actor, "not-a-uuid")).toBe("invalid");
      expect(store.clearBound(actor, otherInfo.owner)).toBe("conflict");
      expect(store.clearBound("fake", actorInfo.owner)).toBe("session");
      expect(store.session(actor)).toBeDefined();
      expect(store.read(actor)?.status).toBe("submitted");

      // Clearing with wrong expectedOwner leaves the session intact
      expect(store.clear(actor, otherInfo.owner)).toBe(false);
      expect(store.session(actor)).toBeDefined();
      expect(store.clearBound(actor, actorInfo.owner)).toBe("cleared");
      expect(store.session(actor)).toBeUndefined();
      expect(store.read(actor)).toBeUndefined();
    } finally {
      store.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
