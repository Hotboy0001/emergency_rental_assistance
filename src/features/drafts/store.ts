import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Agency, Draft, DraftInput } from "./config";

type Session = { tenant: Agency; owner: string };
export const sessionLifetime = 60 * 60 * 24 * 7;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
type SaveResult = "saved" | "conflict" | "session";

export function openDraftStore(filename: string) {
  if (filename !== ":memory:") mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS draft_sessions (
      token_hash TEXT PRIMARY KEY,
      tenant TEXT NOT NULL,
      owner TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      UNIQUE (tenant, owner)
    );
    CREATE TABLE IF NOT EXISTS application_drafts (
      tenant TEXT NOT NULL,
      owner TEXT NOT NULL,
      id TEXT NOT NULL UNIQUE,
      revision INTEGER NOT NULL CHECK (revision > 0),
      months INTEGER,
      reason TEXT,
      PRIMARY KEY (tenant, owner),
      FOREIGN KEY (tenant, owner) REFERENCES draft_sessions (tenant, owner) ON DELETE CASCADE
    );
  `);

  function session(token: string) {
    if (!/^[a-f0-9]{64}$/.test(token)) return undefined;
    return db.prepare(
      "SELECT tenant, owner FROM draft_sessions WHERE token_hash = ? AND expires_at > unixepoch()"
    ).get(digest(token)) as Session | undefined;
  }

  return {
    close: () => db.close(),
    session,
    start(tenant: Agency) {
      const token = randomBytes(32).toString("hex");
      db.prepare("DELETE FROM draft_sessions WHERE expires_at <= unixepoch()").run();
      db.prepare("INSERT INTO draft_sessions VALUES (?, ?, ?, unixepoch() + ?)").run(
        digest(token), tenant, randomUUID(), sessionLifetime
      );
      return token;
    },
    read(token: string) {
      return db.prepare(`
        SELECT d.id, d.revision, d.months, d.reason
        FROM application_drafts d
        JOIN draft_sessions s USING (tenant, owner)
        WHERE s.token_hash = ? AND s.expires_at > unixepoch()
      `).get(digest(token)) as Draft | undefined;
    },
    save(token: string, expected: number, draft: DraftInput): SaveResult {
      const actor = session(token);
      if (!actor) return "session";
      const values = [draft.months, draft.reason, digest(token)] as const;
      const result = expected === 0
        ? db.prepare(`
            INSERT INTO application_drafts (tenant, owner, id, revision, months, reason)
            SELECT tenant, owner, ?, 1, ?, ? FROM draft_sessions
            WHERE token_hash = ? AND expires_at > unixepoch()
            ON CONFLICT (tenant, owner) DO NOTHING
          `).run(randomUUID(), ...values)
        : db.prepare(`
            UPDATE application_drafts SET months = ?, reason = ?, revision = revision + 1
            WHERE (tenant, owner) IN (
              SELECT tenant, owner FROM draft_sessions WHERE token_hash = ? AND expires_at > unixepoch()
            ) AND revision = ?
          `).run(...values, expected);
      return result.changes ? "saved" : "conflict";
    },
  };
}

let localStore: ReturnType<typeof openDraftStore> | undefined;
export function draftStore() {
  return localStore ??= openDraftStore(process.env.HB_DRAFT_DB_PATH || ".housingbridge/drafts.sqlite");
}
