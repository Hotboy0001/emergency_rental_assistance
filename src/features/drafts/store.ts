import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createDemoStore } from "../../lib/staging-demo-store";
import { isDraftComplete, isUuid, type Agency, type Draft, type DraftInput } from "./config";

type Session = { tenant: Agency; owner: string };
export const sessionLifetime = 60 * 60 * 24 * 7;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
type SaveResult = "saved" | "conflict" | "session";
type SubmitResult = "submitted" | "incomplete" | "conflict" | "session";
type ClearResult = "cleared" | "invalid" | "conflict" | "session";
export type DraftScope = { owner?: string; draftId?: string };

const requiredColumns: ReadonlyArray<readonly [string, string]> = [
  ["household_size", "INTEGER"],
  ["income_band", "TEXT"],
  ["rent_arrears", "INTEGER"],
  ["applicant_preset", "TEXT"],
  ["landlord_preset", "TEXT"],
  ["declaration", "INTEGER NOT NULL DEFAULT 0"],
  ["status", "TEXT NOT NULL DEFAULT 'draft'"],
  ["confirmation_code", "TEXT"],
  ["submitted_at", "TEXT"],
];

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
      household_size INTEGER,
      income_band TEXT,
      rent_arrears INTEGER,
      applicant_preset TEXT,
      landlord_preset TEXT,
      declaration INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft',
      confirmation_code TEXT,
      submitted_at TEXT,
      PRIMARY KEY (tenant, owner),
      FOREIGN KEY (tenant, owner) REFERENCES draft_sessions (tenant, owner) ON DELETE CASCADE
    );
  `);

  const existingCols = new Set(
    (db.prepare("PRAGMA table_info(application_drafts)").all() as Array<{ name: string }>).map(
      (col) => col.name
    )
  );
  for (const [col, definition] of requiredColumns) {
    if (!existingCols.has(col)) {
      db.exec(`ALTER TABLE application_drafts ADD COLUMN ${col} ${definition}`);
    }
  }

  function session(token: string) {
    if (!/^[a-f0-9]{64}$/.test(token)) return undefined;
    return db
      .prepare("SELECT tenant, owner FROM draft_sessions WHERE token_hash = ? AND expires_at > unixepoch()")
      .get(digest(token)) as Session | undefined;
  }

  function read(token: string): Draft | undefined {
    if (!/^[a-f0-9]{64}$/.test(token)) return undefined;
    const row = db
      .prepare(
        `
        SELECT
          d.id, d.revision, d.months, d.reason,
          d.household_size, d.income_band, d.rent_arrears,
          d.applicant_preset, d.landlord_preset, d.declaration,
          d.status, d.confirmation_code, d.submitted_at
        FROM application_drafts d
        JOIN draft_sessions s USING (tenant, owner)
        WHERE s.token_hash = ? AND s.expires_at > unixepoch()
      `
      )
      .get(digest(token)) as
      | {
          id: string;
          revision: number;
          months: number | null;
          reason: string | null;
          household_size: number | null;
          income_band: Draft["incomeBand"];
          rent_arrears: number | null;
          applicant_preset: Draft["applicantPreset"];
          landlord_preset: Draft["landlordPreset"];
          declaration: number;
          status: Draft["status"];
          confirmation_code: string | null;
          submitted_at: string | null;
        }
      | undefined;

    if (!row) return undefined;
    return {
      id: row.id,
      revision: row.revision,
      months: row.months,
      reason: row.reason,
      householdSize: row.household_size ?? null,
      incomeBand: row.income_band ?? null,
      rentArrears: row.rent_arrears ?? null,
      applicantPreset: row.applicant_preset ?? null,
      landlordPreset: row.landlord_preset ?? null,
      declaration: Boolean(row.declaration),
      status: row.status === "submitted" ? "submitted" : "draft",
      confirmationCode: row.confirmation_code ?? null,
      submittedAt: row.submitted_at ?? null,
    };
  }

  function save(token: string, expected: number, draft: DraftInput, scope?: DraftScope): SaveResult {
    const actor = session(token);
    if (!actor) return "session";
    if (scope?.owner !== undefined && scope.owner !== actor.owner) return "conflict";
    if (expected === 0 && scope?.draftId !== undefined && scope.draftId !== "") return "conflict";
    if (expected > 0 && scope?.draftId !== undefined && scope.draftId === "") return "conflict";

    const values = [
      draft.months,
      draft.reason,
      draft.householdSize ?? null,
      draft.incomeBand ?? null,
      draft.rentArrears ?? null,
      draft.applicantPreset ?? null,
      draft.landlordPreset ?? null,
      draft.declaration ? 1 : 0,
      digest(token),
    ] as const;

    const result =
      expected === 0
        ? db
            .prepare(
              `
            INSERT INTO application_drafts (
              tenant, owner, id, revision, months, reason,
              household_size, income_band, rent_arrears,
              applicant_preset, landlord_preset, declaration, status
            )
            SELECT tenant, owner, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, 'draft'
            FROM draft_sessions
            WHERE token_hash = ? AND expires_at > unixepoch()
            ON CONFLICT (tenant, owner) DO NOTHING
          `
            )
            .run(randomUUID(), ...values)
        : scope?.draftId !== undefined
          ? db
              .prepare(
                `
              UPDATE application_drafts
              SET months = ?, reason = ?, household_size = ?, income_band = ?,
                  rent_arrears = ?, applicant_preset = ?, landlord_preset = ?,
                  declaration = ?, revision = revision + 1
              WHERE (tenant, owner) IN (
                SELECT tenant, owner FROM draft_sessions WHERE token_hash = ? AND expires_at > unixepoch()
              ) AND id = ? AND revision = ? AND status = 'draft'
            `
              )
              .run(...values, scope.draftId, expected)
          : db
              .prepare(
                `
              UPDATE application_drafts
              SET months = ?, reason = ?, household_size = ?, income_band = ?,
                  rent_arrears = ?, applicant_preset = ?, landlord_preset = ?,
                  declaration = ?, revision = revision + 1
              WHERE (tenant, owner) IN (
                SELECT tenant, owner FROM draft_sessions WHERE token_hash = ? AND expires_at > unixepoch()
              ) AND revision = ? AND status = 'draft'
            `
              )
              .run(...values, expected);

    return result.changes ? "saved" : "conflict";
  }

  function submit(
    token: string,
    expected: number,
    draft?: DraftInput,
    scope?: DraftScope
  ): SubmitResult {
    const actor = session(token);
    if (!actor) return "session";
    if (scope?.owner !== undefined && scope.owner !== actor.owner) return "conflict";

    if (draft) {
      if (expected === 0 && scope?.draftId !== undefined && scope.draftId !== "") return "conflict";
      if (expected > 0 && scope?.draftId !== undefined && scope.draftId === "") return "conflict";
      if (!isDraftComplete(draft)) return "incomplete";
      const saveOutcome = save(token, expected, draft, scope);
      if (saveOutcome === "session") return "session";
      if (saveOutcome === "conflict") return "conflict";
      const nextRevision = expected === 0 ? 1 : expected + 1;
      const code = `HB-SIM-${randomBytes(4).toString("hex").toUpperCase()}`;
      const submittedAt = new Date().toISOString();
      const result = db
        .prepare(
          `
          UPDATE application_drafts
          SET status = 'submitted', confirmation_code = ?, submitted_at = ?, revision = revision + 1
          WHERE (tenant, owner) IN (
            SELECT tenant, owner FROM draft_sessions WHERE token_hash = ? AND expires_at > unixepoch()
          ) AND revision = ? AND status = 'draft'
        `
        )
        .run(code, submittedAt, digest(token), nextRevision);
      return result.changes ? "submitted" : "conflict";
    }

    const existing = read(token);
    if (!existing) return "conflict";
    if (scope?.draftId !== undefined && existing.id !== scope.draftId) return "conflict";
    if (!isDraftComplete(existing)) return "incomplete";
    const code = `HB-SIM-${randomBytes(4).toString("hex").toUpperCase()}`;
    const submittedAt = new Date().toISOString();
    const result = db
      .prepare(
        `
        UPDATE application_drafts
        SET status = 'submitted', confirmation_code = ?, submitted_at = ?, revision = revision + 1
        WHERE (tenant, owner) IN (
          SELECT tenant, owner FROM draft_sessions WHERE token_hash = ? AND expires_at > unixepoch()
        ) AND id = ? AND revision = ? AND status = 'draft'
      `
      )
      .run(code, submittedAt, digest(token), existing.id, expected);
    return result.changes ? "submitted" : "conflict";
  }

  return {
    close: () => db.close(),
    session,
    start(tenant: Agency) {
      const token = randomBytes(32).toString("hex");
      db.prepare("DELETE FROM draft_sessions WHERE expires_at <= unixepoch()").run();
      db.prepare("INSERT INTO draft_sessions VALUES (?, ?, ?, unixepoch() + ?)").run(
        digest(token),
        tenant,
        randomUUID(),
        sessionLifetime
      );
      return token;
    },
    clear(token: string, expectedOwner?: string) {
      if (!/^[a-f0-9]{64}$/.test(token)) return false;
      const res =
        expectedOwner !== undefined
          ? db
              .prepare("DELETE FROM draft_sessions WHERE token_hash = ? AND owner = ?")
              .run(digest(token), expectedOwner)
          : db.prepare("DELETE FROM draft_sessions WHERE token_hash = ?").run(digest(token));
      return res.changes > 0;
    },
    clearBound(token: string, expectedOwner: unknown): ClearResult {
      const actor = session(token);
      if (!actor) return "session";
      if (!isUuid(expectedOwner)) return "invalid";
      if (expectedOwner !== actor.owner) return "conflict";
      const res = db
        .prepare("DELETE FROM draft_sessions WHERE token_hash = ? AND owner = ?")
        .run(digest(token), expectedOwner);
      return res.changes > 0 ? "cleared" : "conflict";
    },
    read,
    save,
    submit,
  };
}

let localStore: ReturnType<typeof openDraftStore> | undefined;
function getLocalDraftStore() {
  return (localStore ??= openDraftStore(process.env.HB_DRAFT_DB_PATH || ".housingbridge/drafts.sqlite"));
}

const demoStore = createDemoStore("drafts", openDraftStore, getLocalDraftStore, ["session", "read"]);

export function draftStore() {
  return demoStore;
}
