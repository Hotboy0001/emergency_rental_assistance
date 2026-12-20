import { afterEach, expect, it, vi } from "vitest";
import { openDraftStore } from "../../src/features/drafts/store";
import { createDemoStore } from "../../src/lib/staging-demo-store";

const database = vi.hoisted(() => ({
  snapshot: { revision: 0, contents: null as Buffer | null },
  conflicts: 0,
}));

vi.mock("postgres", () => ({
  default: () => ({
    async unsafe(query: string, args: unknown[]) {
      if (query.startsWith("select ")) return [{ ...database.snapshot }];
      const [contents, , expectedRevision] = args;
      if (expectedRevision !== database.snapshot.revision) {
        database.conflicts++;
        return [];
      }
      database.snapshot = {
        revision: database.snapshot.revision + 1,
        contents: contents as Buffer,
      };
      return [{ revision: database.snapshot.revision }];
    },
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

it("persists independent synthetic drafts across simultaneous writes and store instances", async () => {
  vi.stubEnv("HB_STAGING_DATABASE_URL", "postgresql://test.invalid/staging");
  const local = () => { throw new Error("Staging cannot use the local database"); };
  const first = createDemoStore("drafts", openDraftStore, local, ["read", "session"]);
  const second = createDemoStore("drafts", openDraftStore, local, ["read", "session"]);

  const [harbor, cedar] = await Promise.all([first.start("harbor"), second.start("cedar")]);
  const [harborSession, cedarSession] = await Promise.all([second.session(harbor), first.session(cedar)]);

  expect(harborSession?.tenant).toBe("harbor");
  expect(cedarSession?.tenant).toBe("cedar");
  expect(harborSession?.owner).not.toBe(cedarSession?.owner);
  expect(database.snapshot.revision).toBe(2);
  expect(database.conflicts).toBeGreaterThan(0);
});

it("fails closed without a staging database on Vercel", async () => {
  vi.stubEnv("HB_STAGING_DATABASE_URL", "");
  vi.stubEnv("VERCEL", "1");
  const local = vi.fn(() => openDraftStore(":memory:"));
  const store = createDemoStore("drafts", openDraftStore, local, ["read", "session"]);

  await expect(store.start("harbor")).rejects.toThrow("staging database is not configured");
  expect(local).not.toHaveBeenCalled();
});
