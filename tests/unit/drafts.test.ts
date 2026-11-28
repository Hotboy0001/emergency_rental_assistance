import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseDraft } from "../../src/features/drafts/config";
import { openDraftStore } from "../../src/features/drafts/store";

describe("sandbox application drafts", () => {
  it("enforces the selected agency policy and accepts partial drafts", () => {
    expect(parseDraft("cedar", "4", "")).toBeNull();
    expect(parseDraft("cedar", "2", "unexpected-expense")).toBeNull();
    expect(parseDraft("cedar", "", "lost-income")).toEqual({months:null, reason:"lost-income"});
  });

  it("isolates owners and tenants, persists drafts and protects concurrent edits", () => {
    const directory = mkdtempSync(join(tmpdir(), "housingbridge-"));
    const filename = join(directory, "drafts.sqlite");
    let store = openDraftStore(filename);
    try {
      const actor = store.start("harbor");
      const sameTenant = store.start("harbor");
      const otherTenant = store.start("cedar");
      const input = {months:4, reason:"unexpected-expense"};
      expect(store.save(actor, 0, input)).toBe("saved");
      expect(store.save(actor, 0, input)).toBe("conflict");
      expect(store.read(sameTenant)).toBeUndefined();
      expect(store.read(otherTenant)).toBeUndefined();
      expect(store.save(otherTenant, 1, input)).toBe("conflict");
      expect(store.save("fake", 0, input)).toBe("session");

      store.close();
      store = openDraftStore(filename);
      expect(store.read(actor)).toMatchObject({...input, revision:1});
      expect(store.save(actor, 1, {months:5, reason:null})).toBe("saved");
      expect(store.save(actor, 1, input)).toBe("conflict");
      expect(store.read(actor)).toMatchObject({months:5, reason:null, revision:2});
    } finally {
      store.close();
      rmSync(directory, {recursive:true, force:true});
    }
  });
});