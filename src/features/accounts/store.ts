import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createDemoStore } from "../../lib/staging-demo-store";
import {
  agencies,
  draftCompletion,
  isAgency,
  isDraftComplete,
  isUuid,
  parseExtendedDraft,
  type Agency,
  type ApplicantPreset,
  type DraftStatus,
  type IncomeBand,
  type LandlordPreset,
} from "../drafts/config";
import { getProgramById } from "../../lib/programs";
import {
  accountPresets,
  accountReturnKeyLifetime,
  accountSessionLifetime,
  calculateApplicantProfileProgress,
  getSampleDraftDocument,
  isAccountPreset,
  isApplicantIdentityStatus,
  isApplicantLocationPreset,
  isApplicantPersonalPreset,
  isApplicantSetupPreset,
  isAuthProvider,
  isCompatibleLandlordDecisionNote,
  isLandlordRequestDecision,
  isLandlordResponseNotePreset,
  isReturnKeyFormat,
  isSampleDraftDocumentForAgency,
  normalizeReturnKey,
  normalizeSampleDraftDocuments,
  parseStoredSampleDraftDocuments,
  parseSubmittedDocumentSnapshot,
  sampleDraftDocumentCatalog,
  type AccountPresetId,
  type AccountRole,
  type ApplicantIdentityState,
  type ApplicantLocationPresetId,
  type ApplicantPersonalPresetId,
  type ApplicantProfileProgress,
  type ApplicantProfileState,
  type ApplicantSetupPresetId,
  type AuthProviderId,
  type LandlordRequestStatus,
  type LandlordResponseNotePresetId,
  type SampleDraftDocumentId,
  type SampleDraftDocumentsCatalog,
  type SandboxAccount,
  type SandboxSessionInfo,
  type SandboxWorkspaceState,
  type SubmittedSampleDocumentSnapshot,
} from "./config";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const isHexToken = (token: unknown): token is string =>
  typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
export const isSessionUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export type AccountStoreOptions = {
  nowSeconds?: () => number;
  sessionTtlSeconds?: number;
  returnKeyTtlSeconds?: number;
  sampleDocumentsCatalog?: () => SampleDraftDocumentsCatalog;
};

export type DocumentSnapshotMigrationReport = {
  migratedEmptyCount: number;
  migratedWithSnapshotCount: number;
  recoveredIdsCount: number;
  unrecoverableEntries: Array<{
    accountId: string;
    draftId: string;
    agency: string;
    documentId: string | null;
    reason: string;
  }>;
};

export type ResolvedAccountSession = {
  account: SandboxAccount;
  session: {
    sessionId: string;
    createdAt: string;
    expiresAt: number;
  };
};

export type VerificationOutcome =
  | { ok: true; alreadyVerified: boolean; account: SandboxAccount }
  | { ok: false; reason: "session" | "invalid" | "conflict" };

export type SignOutOutcome = "signed-out" | "session" | "invalid" | "conflict";

export type RevokeOutcome =
  | "revoked-current"
  | "revoked-other"
  | "not-found"
  | "session"
  | "invalid"
  | "conflict";

export type IssueReturnKeyOutcome =
  | { ok: true; returnKey: string; expiresAt: number }
  | { ok: false; reason: "session" | "invalid" | "conflict" };

export type ConsumeReturnKeyOutcome =
  | {
      ok: true;
      token: string;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
    }
  | { ok: false };

export type WorkspaceReadOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      state: SandboxWorkspaceState;
    }
  | { ok: false; reason: "session" | "role" };

export type WorkspaceToggleOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      state: SandboxWorkspaceState;
    }
  | { ok: false; reason: "session" | "role" | "invalid" | "conflict" };

export type ApplicantProfileOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      profile: ApplicantProfileState;
      identity: ApplicantIdentityState;
      progress: ApplicantProfileProgress;
    }
  | {
      ok: false;
      reason: "session" | "role" | "invalid-session" | "conflict" | "revision-conflict" | "invalid-input";
    };

export type ApplicantIdentityOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      identity: ApplicantIdentityState;
      progress: ApplicantProfileProgress;
    }
  | {
      ok: false;
      reason: "session" | "role" | "invalid-session" | "conflict" | "revision-conflict" | "invalid-input";
    };

export type AccountApplicationDraft = {
  id: string;
  agency: Agency;
  revision: number;
  months: number | null;
  reason: string | null;
  householdSize: number | null;
  incomeBand: IncomeBand | null;
  rentArrears: number | null;
  applicantPreset: ApplicantPreset | null;
  landlordPreset: LandlordPreset | null;
  attachedDocuments: SampleDraftDocumentId[];
  submittedDocuments: SubmittedSampleDocumentSnapshot[] | null;
  declaration: boolean;
  status: DraftStatus;
  confirmationCode: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AccountDraftOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      draft: AccountApplicationDraft | null;
      completionPercent: number;
    }
  | {
      ok: false;
      reason:
        | "session"
        | "role"
        | "invalid-session"
        | "conflict"
        | "revision-conflict"
        | "invalid-input"
        | "already-submitted";
    };

export type AccountDraftSubmitOutcome =
  | {
      ok: true;
      alreadySubmitted: boolean;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      draft: AccountApplicationDraft;
      completionPercent: number;
    }
  | {
      ok: false;
      reason:
        | "session"
        | "role"
        | "invalid-session"
        | "conflict"
        | "revision-conflict"
        | "invalid-input"
        | "incomplete"
        | "verification-required";
    };

export type AccountReceiptOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      receipt: AccountApplicationDraft | null;
      completionPercent: number;
    }
  | {
      ok: false;
      reason: "session" | "role" | "forbidden";
    };

export type LandlordVerificationRequest = {
  id: string;
  applicantAccountId: string;
  landlordAccountId: string;
  draftId: string;
  agency: Agency;
  confirmationCode: string;
  propertyPreset: LandlordPreset;
  applicantPreset: ApplicantPreset | null;
  months: number;
  rentArrears: number;
  leaseDocumentTitle: string | null;
  status: LandlordRequestStatus;
  revision: number;
  landlordNotePreset: LandlordResponseNotePresetId;
  requestedAt: string;
  respondedAt: string | null;
  withdrawnAt: string | null;
  updatedAt: string;
};

export type ShareLandlordRequestOutcome =
  | {
      ok: true;
      isResend: boolean;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      request: LandlordVerificationRequest;
    }
  | {
      ok: false;
      reason:
        | "session"
        | "role"
        | "invalid-session"
        | "conflict"
        | "revision-conflict"
        | "not-submitted"
        | "invalid-landlord"
        | "duplicate-request";
    };

export type WithdrawLandlordRequestOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      request: LandlordVerificationRequest;
    }
  | {
      ok: false;
      reason:
        | "session"
        | "role"
        | "invalid-session"
        | "conflict"
        | "forbidden"
        | "revision-conflict"
        | "not-pending";
    };

export type ApplicantLandlordRequestReadOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      request: LandlordVerificationRequest | null;
      history: LandlordVerificationRequest[];
    }
  | {
      ok: false;
      reason: "session" | "role" | "forbidden";
    };

export type LandlordRequestListOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      requests: LandlordVerificationRequest[];
    }
  | {
      ok: false;
      reason: "session" | "role";
    };

export type LandlordRequestDetailOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      request: LandlordVerificationRequest;
    }
  | {
      ok: false;
      reason: "session" | "role" | "forbidden";
    };

export type LandlordRequestResponseOutcome =
  | {
      ok: true;
      account: SandboxAccount;
      session: { sessionId: string; createdAt: string; expiresAt: number };
      request: LandlordVerificationRequest;
    }
  | {
      ok: false;
      reason:
        | "session"
        | "role"
        | "invalid-session"
        | "conflict"
        | "forbidden"
        | "revision-conflict"
        | "invalid-input";
    };

function isSupportedDraftAgency(value: unknown): value is Agency {
  return isAgency(value) && Boolean(getProgramById(value)?.draftSupported);
}

function parseProfileRevision(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 0 ? value : undefined;
  }
  if (typeof value === "string" && /^(0|[1-9]\d*)$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) ? parsed : undefined;
  }
  return undefined;
}

function parseOptionalPreset<T extends string>(
  raw: unknown,
  validator: (value: unknown) => value is T
): T | null | undefined {
  if (raw === "" || raw === null) return null;
  if (validator(raw)) return raw;
  return undefined;
}

function parseOptionalProfileText(raw: unknown, maxLength: number): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null || raw === "") return null;
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (value === "" || value.length > maxLength) return value === "" ? null : undefined;
  return value;
}

function parseOptionalProfileDate(raw: unknown): string | null | undefined {
  const value = parseOptionalProfileText(raw, 10);
  if (value === undefined || value === null) return value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value
    ? undefined
    : value;
}

function parseOptionalProfilePhone(raw: unknown): string | null | undefined {
  const value = parseOptionalProfileText(raw, 32);
  if (value === undefined || value === null) return value;
  return /^[+()\-\s\d]{7,32}$/.test(value) && (value.match(/\d/g)?.length ?? 0) >= 7
    ? value
    : undefined;
}

function generateReturnKey(): string {
  const hex = randomBytes(16).toString("hex").toUpperCase();
  return `HBRK-${hex.slice(0, 8)}-${hex.slice(8, 16)}-${hex.slice(16, 24)}-${hex.slice(24, 32)}`;
}

export function openAccountStore(filename: string, options: AccountStoreOptions = {}) {
  if (filename !== ":memory:") mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  const nowSeconds = options.nowSeconds ?? (() => Math.floor(Date.now() / 1000));
  const defaultTtl = options.sessionTtlSeconds ?? accountSessionLifetime;
  const defaultReturnKeyTtl = options.returnKeyTtlSeconds ?? accountReturnKeyLifetime;
  const getSampleCatalog =
    options.sampleDocumentsCatalog ?? (() => sampleDraftDocumentCatalog);

  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS sandbox_accounts (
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
    CREATE TABLE IF NOT EXISTS account_sessions (
      token_hash TEXT PRIMARY KEY,
      session_id TEXT NOT NULL UNIQUE,
      account_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked_at TEXT,
      FOREIGN KEY (account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS account_return_keys (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      key_hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      consumed_at TEXT,
      revoked_at TEXT,
      FOREIGN KEY (account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS account_workspace_state (
      account_id TEXT PRIMARY KEY,
      tour_complete INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS applicant_profiles (
      account_id TEXT PRIMARY KEY,
      first_name TEXT,
      last_name TEXT,
      date_of_birth TEXT,
      phone_number TEXT,
      residential_state TEXT,
      residential_address TEXT,
      personal_preset TEXT,
      location_preset TEXT,
      setup_preset TEXT,
      revision INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS applicant_identity_verifications (
      account_id TEXT PRIMARY KEY,
      document_status TEXT NOT NULL DEFAULT 'incomplete',
      ownership_status TEXT NOT NULL DEFAULT 'incomplete',
      revision INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS account_application_drafts (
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
      updated_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES sandbox_accounts (id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS landlord_verification_requests (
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
  `);

  const inspectLandlordRequestsSchema = () => {
    const columns = db
      .prepare("PRAGMA table_info(landlord_verification_requests)")
      .all() as Array<{ name: string }>;
    const tableSchema = db
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'landlord_verification_requests'"
      )
      .get() as { sql: string | null } | undefined;
    const activeIndex = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_active_landlord_request_per_draft'"
      )
      .get() as { name: string } | undefined;
    const hasWithdrawnAt = columns.some((column) => column.name === "withdrawn_at");
    const hasLegacyUnique = Boolean(
      tableSchema?.sql &&
        /UNIQUE\s*\(\s*applicant_account_id\s*,\s*draft_id\s*\)/i.test(tableSchema.sql)
    );
    return {
      hasWithdrawnAt,
      needsRebuild: !hasWithdrawnAt || hasLegacyUnique,
      hasActiveIndex: Boolean(activeIndex),
    };
  };

  const initialLandlordSchema = inspectLandlordRequestsSchema();
  if (initialLandlordSchema.needsRebuild || !initialLandlordSchema.hasActiveIndex) {
    db.exec("PRAGMA foreign_keys = OFF");
    try {
      db.exec("BEGIN IMMEDIATE");
      try {
        const lockedLandlordSchema = inspectLandlordRequestsSchema();
        if (lockedLandlordSchema.needsRebuild) {
          db.exec(`
            DROP TABLE IF EXISTS landlord_verification_requests_next;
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
              lease_document_title, status, revision, landlord_note,
              requested_at, responded_at, ${lockedLandlordSchema.hasWithdrawnAt ? "withdrawn_at" : "NULL"}, updated_at
            FROM landlord_verification_requests;
            DROP TABLE landlord_verification_requests;
            ALTER TABLE landlord_verification_requests_next RENAME TO landlord_verification_requests;
          `);
        }

        db.exec(`
          CREATE UNIQUE INDEX IF NOT EXISTS idx_active_landlord_request_per_draft
          ON landlord_verification_requests (applicant_account_id, draft_id)
          WHERE status != 'withdrawn';
        `);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    } finally {
      db.exec("PRAGMA foreign_keys = ON");
    }
  }

  const profileColumns = db
    .prepare("PRAGMA table_info(applicant_profiles)")
    .all() as Array<{ name: string }>;
  if (!profileColumns.some((column) => column.name === "revision")) {
    db.exec("ALTER TABLE applicant_profiles ADD COLUMN revision INTEGER NOT NULL DEFAULT 1");
  }
  for (const column of [
    "first_name",
    "last_name",
    "date_of_birth",
    "phone_number",
    "residential_state",
    "residential_address",
  ]) {
    if (!profileColumns.some((entry) => entry.name === column)) {
      db.exec(`ALTER TABLE applicant_profiles ADD COLUMN ${column} TEXT`);
    }
  }

  const accountDraftColumns = db
    .prepare("PRAGMA table_info(account_application_drafts)")
    .all() as Array<{ name: string }>;
  if (!accountDraftColumns.some((column) => column.name === "declaration")) {
    db.exec("ALTER TABLE account_application_drafts ADD COLUMN declaration INTEGER NOT NULL DEFAULT 0");
  }
  if (!accountDraftColumns.some((column) => column.name === "status")) {
    db.exec("ALTER TABLE account_application_drafts ADD COLUMN status TEXT NOT NULL DEFAULT 'draft'");
  }
  if (!accountDraftColumns.some((column) => column.name === "confirmation_code")) {
    db.exec("ALTER TABLE account_application_drafts ADD COLUMN confirmation_code TEXT");
  }
  if (!accountDraftColumns.some((column) => column.name === "submitted_at")) {
    db.exec("ALTER TABLE account_application_drafts ADD COLUMN submitted_at TEXT");
  }
  if (!accountDraftColumns.some((column) => column.name === "sample_documents")) {
    db.exec("ALTER TABLE account_application_drafts ADD COLUMN sample_documents TEXT NOT NULL DEFAULT '[]'");
  }
  if (!accountDraftColumns.some((column) => column.name === "submitted_documents_snapshot")) {
    db.exec("ALTER TABLE account_application_drafts ADD COLUMN submitted_documents_snapshot TEXT");
  }

  const documentMigrationReport: DocumentSnapshotMigrationReport = {
    migratedEmptyCount: 0,
    migratedWithSnapshotCount: 0,
    recoveredIdsCount: 0,
    unrecoverableEntries: [],
  };

  function migrateSubmittedDocumentSnapshots() {
    const legacySubmitted = db
      .prepare(
        `
        SELECT account_id, id, agency, sample_documents
        FROM account_application_drafts
        WHERE status = 'submitted' AND submitted_documents_snapshot IS NULL
      `
      )
      .all() as Array<{
      account_id: string;
      id: string;
      agency: string;
      sample_documents: string | null;
    }>;

    if (legacySubmitted.length === 0) return;

    const catalog = getSampleCatalog();
    const updateSnapshotStmt = db.prepare(
      `
      UPDATE account_application_drafts
      SET submitted_documents_snapshot = ?
      WHERE account_id = ? AND id = ? AND status = 'submitted' AND submitted_documents_snapshot IS NULL
    `
    );

    db.exec("BEGIN IMMEDIATE");
    try {
      for (const row of legacySubmitted) {
        const rawDocs = row.sample_documents;
        if (rawDocs === null || rawDocs.trim() === "" || rawDocs.trim() === "[]") {
          updateSnapshotStmt.run("[]", row.account_id, row.id);
          documentMigrationReport.migratedEmptyCount += 1;
          continue;
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(rawDocs);
        } catch {
          parsed = null;
        }

        if (!Array.isArray(parsed)) {
          updateSnapshotStmt.run("[]", row.account_id, row.id);
          documentMigrationReport.unrecoverableEntries.push({
            accountId: row.account_id,
            draftId: row.id,
            agency: row.agency,
            documentId: null,
            reason:
              "Historical sample_documents JSON could not be parsed; document selection snapshot is empty.",
          });
          documentMigrationReport.migratedWithSnapshotCount += 1;
          continue;
        }

        const snapshot: SubmittedSampleDocumentSnapshot[] = [];
        const seen = new Set<string>();
        const validAgency = isSupportedDraftAgency(row.agency) ? row.agency : null;

        for (const item of parsed) {
          if (typeof item !== "string" || item.trim() === "") {
            documentMigrationReport.unrecoverableEntries.push({
              accountId: row.account_id,
              draftId: row.id,
              agency: row.agency,
              documentId: null,
              reason: "Malformed sample document entry inside historical submission could not be recovered.",
            });
            continue;
          }
          if (seen.has(item)) continue;
          seen.add(item);

          const matched = validAgency
            ? getSampleDraftDocument(validAgency, item, catalog)
            : undefined;
          if (matched) {
            snapshot.push({
              id: matched.id,
              title: matched.title,
              requirement: matched.requirement,
            });
            documentMigrationReport.recoveredIdsCount += 1;
          } else {
            snapshot.push({
              id: item,
              title: `Unavailable sample fixture (${item})`,
              requirement:
                "Original requirement unavailable after fixture catalogue change prior to snapshot migration",
              unrecoverable: true,
            });
            documentMigrationReport.unrecoverableEntries.push({
              accountId: row.account_id,
              draftId: row.id,
              agency: row.agency,
              documentId: item,
              reason:
                "Fixture ID is absent from the current catalogue; original display title and requirement label could not be recovered.",
            });
          }
        }

        updateSnapshotStmt.run(JSON.stringify(snapshot), row.account_id, row.id);
        documentMigrationReport.migratedWithSnapshotCount += 1;
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  migrateSubmittedDocumentSnapshots();

  function mapAccountRow(row: {
    id: string;
    preset_id: string;
    display_name: string;
    synthetic_email: string;
    synthetic_phone: string;
    role: string;
    provider: string;
    email_verified: number;
    email_verified_at: string | null;
    phone_verified: number;
    phone_verified_at: string | null;
    created_at: string;
  }): SandboxAccount {
    return {
      id: row.id,
      presetId: isAccountPreset(row.preset_id) ? row.preset_id : "avery-morgan",
      displayName: row.display_name,
      syntheticEmail: row.synthetic_email,
      syntheticPhone: row.synthetic_phone,
      role: row.role === "landlord" ? "landlord" : "applicant",
      provider: isAuthProvider(row.provider) ? row.provider : "email-password",
      emailVerified: Boolean(row.email_verified),
      emailVerifiedAt: row.email_verified_at ?? null,
      phoneVerified: Boolean(row.phone_verified),
      phoneVerifiedAt: row.phone_verified_at ?? null,
      createdAt: row.created_at,
    };
  }

  function resolveSession(token: unknown, atSeconds = nowSeconds()): ResolvedAccountSession | undefined {
    if (!isHexToken(token)) return undefined;
    const row = db
      .prepare(
        `
        SELECT
          a.id, a.preset_id, a.display_name, a.synthetic_email, a.synthetic_phone,
          a.role, a.provider, a.email_verified, a.email_verified_at,
          a.phone_verified, a.phone_verified_at, a.created_at,
          s.session_id, s.created_at AS session_created_at, s.expires_at
        FROM account_sessions s
        JOIN sandbox_accounts a ON a.id = s.account_id
        WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?
      `
      )
      .get(digest(token), atSeconds) as
      | {
          id: string;
          preset_id: string;
          display_name: string;
          synthetic_email: string;
          synthetic_phone: string;
          role: string;
          provider: string;
          email_verified: number;
          email_verified_at: string | null;
          phone_verified: number;
          phone_verified_at: string | null;
          created_at: string;
          session_id: string;
          session_created_at: string;
          expires_at: number;
        }
      | undefined;

    if (!row) return undefined;
    return {
      account: mapAccountRow(row),
      session: {
        sessionId: row.session_id,
        createdAt: row.session_created_at,
        expiresAt: row.expires_at,
      },
    };
  }

  function enroll(presetId: AccountPresetId, provider: AuthProviderId, ttlSeconds = defaultTtl) {
    const preset = accountPresets[presetId];
    const now = nowSeconds();
    const nowIso = new Date(now * 1000).toISOString();
    const accountId = `acct-${randomUUID()}`;
    const token = randomBytes(32).toString("hex");
    const sessionId = randomUUID();
    const expiresAt = now + ttlSeconds;

    db.prepare("DELETE FROM account_sessions WHERE expires_at <= ?").run(now);
    db.prepare("DELETE FROM account_return_keys WHERE expires_at <= ?").run(now);

    db.prepare(
      `
      INSERT INTO sandbox_accounts (
        id, preset_id, display_name, synthetic_email, synthetic_phone,
        role, provider, email_verified, email_verified_at,
        phone_verified, phone_verified_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, 0, NULL, ?)
    `
    ).run(
      accountId,
      preset.id,
      preset.displayName,
      preset.syntheticEmail,
      preset.syntheticPhone,
      preset.role,
      provider,
      nowIso
    );

    db.prepare(
      `
      INSERT INTO account_sessions (
        token_hash, session_id, account_id, created_at, expires_at, revoked_at
      ) VALUES (?, ?, ?, ?, ?, NULL)
    `
    ).run(digest(token), sessionId, accountId, nowIso, expiresAt);

    const resolved = resolveSession(token)!;
    return {
      token,
      account: resolved.account,
      session: resolved.session,
    };
  }

  function startSessionForAccount(accountId: string, ttlSeconds = defaultTtl) {
    const exists = db
      .prepare("SELECT id FROM sandbox_accounts WHERE id = ?")
      .get(accountId) as { id: string } | undefined;
    if (!exists) return undefined;

    const now = nowSeconds();
    const nowIso = new Date(now * 1000).toISOString();
    const token = randomBytes(32).toString("hex");
    const sessionId = randomUUID();
    const expiresAt = now + ttlSeconds;

    db.prepare(
      `
      INSERT INTO account_sessions (
        token_hash, session_id, account_id, created_at, expires_at, revoked_at
      ) VALUES (?, ?, ?, ?, ?, NULL)
    `
    ).run(digest(token), sessionId, accountId, nowIso, expiresAt);

    return { token, sessionId, expiresAt };
  }

  function issueReturnKey(
    token: unknown,
    expectedSessionId: unknown,
    ttlSeconds = defaultReturnKeyTtl
  ): IssueReturnKeyOutcome {
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
      return { ok: false, reason: "invalid" };
    }

    let rawKey = "";
    let expiresAt = 0;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const resolved = resolveSession(token, now);
      if (!resolved) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "session" };
      }
      if (!isSessionUuid(expectedSessionId)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid" };
      }
      if (expectedSessionId !== resolved.session.sessionId) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "conflict" };
      }

      const nowIso = new Date(now * 1000).toISOString();
      rawKey = generateReturnKey();
      expiresAt = now + ttlSeconds;

      db.prepare(
        `
        UPDATE account_return_keys
        SET revoked_at = ?
        WHERE account_id = ? AND consumed_at IS NULL AND revoked_at IS NULL
      `
      ).run(nowIso, resolved.account.id);

      db.prepare(
        `
        INSERT INTO account_return_keys (
          id, account_id, key_hash, created_at, expires_at, consumed_at, revoked_at
        ) VALUES (?, ?, ?, ?, ?, NULL, NULL)
      `
      ).run(randomUUID(), resolved.account.id, digest(rawKey), nowIso, expiresAt);

      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return { ok: true, returnKey: rawKey, expiresAt };
  }

  function hasActiveReturnKey(accountId: string): boolean {
    const now = nowSeconds();
    const row = db
      .prepare(
        `
        SELECT 1 AS active
        FROM account_return_keys
        WHERE account_id = ? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at > ?
        LIMIT 1
      `
      )
      .get(accountId, now) as { active: number } | undefined;
    return Boolean(row?.active);
  }

  function consumeReturnKey(
    rawKey: unknown,
    ttlSeconds = defaultTtl
  ): ConsumeReturnKeyOutcome {
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) return { ok: false };
    const normalized = normalizeReturnKey(rawKey);
    if (!isReturnKeyFormat(normalized)) return { ok: false };

    const keyHash = digest(normalized);

    db.exec("BEGIN IMMEDIATE");
    let token = "";
    let resolved: ResolvedAccountSession | undefined;
    try {
      const now = nowSeconds();
      const nowIso = new Date(now * 1000).toISOString();
      const keyRow = db
        .prepare(
          `
          SELECT id, account_id
          FROM account_return_keys
          WHERE key_hash = ? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at > ?
        `
        )
        .get(keyHash, now) as { id: string; account_id: string } | undefined;

      if (!keyRow) {
        db.exec("ROLLBACK");
        return { ok: false };
      }

      const consumed = db
        .prepare(
          `
          UPDATE account_return_keys
          SET consumed_at = ?
          WHERE id = ? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at > ?
        `
        )
        .run(nowIso, keyRow.id, now);

      if (consumed.changes !== 1) {
        db.exec("ROLLBACK");
        return { ok: false };
      }

      token = randomBytes(32).toString("hex");
      const sessionId = randomUUID();
      const expiresAt = now + ttlSeconds;
      db.prepare(
        `
        INSERT INTO account_sessions (
          token_hash, session_id, account_id, created_at, expires_at, revoked_at
        ) VALUES (?, ?, ?, ?, ?, NULL)
      `
      ).run(digest(token), sessionId, keyRow.account_id, nowIso, expiresAt);

      resolved = resolveSession(token, now);
      if (!resolved) {
        db.exec("ROLLBACK");
        return { ok: false };
      }

      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      token,
      account: resolved.account,
      session: resolved.session,
    };
  }

  function confirmEmail(token: unknown, expectedSessionId: unknown): VerificationOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (!isSessionUuid(expectedSessionId)) return { ok: false, reason: "invalid" };
    if (expectedSessionId !== resolved.session.sessionId) return { ok: false, reason: "conflict" };

    const alreadyVerified = resolved.account.emailVerified;
    if (!alreadyVerified) {
      const nowIso = new Date(nowSeconds() * 1000).toISOString();
      db.prepare(
        `
        UPDATE sandbox_accounts
        SET email_verified = 1, email_verified_at = COALESCE(email_verified_at, ?)
        WHERE id = ?
      `
      ).run(nowIso, resolved.account.id);
    }
    const updated = resolveSession(token);
    if (!updated) return { ok: false, reason: "session" };
    return { ok: true, alreadyVerified, account: updated.account };
  }

  function confirmPhone(token: unknown, expectedSessionId: unknown): VerificationOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (!isSessionUuid(expectedSessionId)) return { ok: false, reason: "invalid" };
    if (expectedSessionId !== resolved.session.sessionId) return { ok: false, reason: "conflict" };

    const alreadyVerified = resolved.account.phoneVerified;
    if (!alreadyVerified) {
      const nowIso = new Date(nowSeconds() * 1000).toISOString();
      db.prepare(
        `
        UPDATE sandbox_accounts
        SET phone_verified = 1, phone_verified_at = COALESCE(phone_verified_at, ?)
        WHERE id = ?
      `
      ).run(nowIso, resolved.account.id);
    }
    const updated = resolveSession(token);
    if (!updated) return { ok: false, reason: "session" };
    return { ok: true, alreadyVerified, account: updated.account };
  }

  function listSessions(token: unknown): SandboxSessionInfo[] | undefined {
    const resolved = resolveSession(token);
    if (!resolved) return undefined;
    const now = nowSeconds();
    const rows = db
      .prepare(
        `
        SELECT session_id, created_at, expires_at
        FROM account_sessions
        WHERE account_id = ? AND revoked_at IS NULL AND expires_at > ?
        ORDER BY created_at DESC
      `
      )
      .all(resolved.account.id, now) as Array<{
      session_id: string;
      created_at: string;
      expires_at: number;
    }>;

    return rows.map((r) => ({
      sessionId: r.session_id,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      isCurrent: r.session_id === resolved.session.sessionId,
    }));
  }

  function revokeSession(
    token: unknown,
    targetSessionId: unknown,
    expectedRenderingSessionId: unknown
  ): RevokeOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return "session";
    if (!isSessionUuid(expectedRenderingSessionId) || !isSessionUuid(targetSessionId)) {
      return "invalid";
    }
    if (expectedRenderingSessionId !== resolved.session.sessionId) {
      return "conflict";
    }
    const nowIso = new Date(nowSeconds() * 1000).toISOString();
    const res = db
      .prepare(
        `
        UPDATE account_sessions
        SET revoked_at = ?
        WHERE session_id = ? AND account_id = ? AND revoked_at IS NULL
      `
      )
      .run(nowIso, targetSessionId, resolved.account.id);
    if (!res.changes) return "not-found";
    return targetSessionId === resolved.session.sessionId ? "revoked-current" : "revoked-other";
  }

  function signOut(token: unknown, expectedSessionId: unknown): SignOutOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return "session";
    if (!isSessionUuid(expectedSessionId)) return "invalid";
    if (expectedSessionId !== resolved.session.sessionId) return "conflict";

    const nowIso = new Date(nowSeconds() * 1000).toISOString();
    const res = db
      .prepare(
        `
        UPDATE account_sessions
        SET revoked_at = ?
        WHERE token_hash = ? AND session_id = ? AND revoked_at IS NULL
      `
      )
      .run(nowIso, digest(token as string), expectedSessionId);
    return res.changes > 0 ? "signed-out" : "session";
  }

  function readWorkspaceRow(accountId: string): SandboxWorkspaceState {
    const row = db
      .prepare(
        `
        SELECT tour_complete, updated_at
        FROM account_workspace_state
        WHERE account_id = ?
      `
      )
      .get(accountId) as { tour_complete: number; updated_at: string } | undefined;

    return {
      tourComplete: Boolean(row?.tour_complete),
      updatedAt: row?.updated_at ?? null,
    };
  }

  function getWorkspaceState(token: unknown, expectedRole: AccountRole): WorkspaceReadOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== expectedRole) return { ok: false, reason: "role" };

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      state: readWorkspaceRow(resolved.account.id),
    };
  }

  function setWorkspaceTour(
    token: unknown,
    expectedRole: AccountRole,
    expectedSessionId: unknown,
    completed: unknown
  ): WorkspaceToggleOutcome {
    let nextState: SandboxWorkspaceState = { tourComplete: false, updatedAt: null };
    let resolved: ResolvedAccountSession | undefined;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      resolved = resolveSession(token, now);
      if (!resolved) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "session" };
      }
      if (resolved.account.role !== expectedRole) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "role" };
      }
      if (!isSessionUuid(expectedSessionId) || typeof completed !== "boolean") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid" };
      }
      if (expectedSessionId !== resolved.session.sessionId) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "conflict" };
      }

      const current = readWorkspaceRow(resolved.account.id);
      if (current.tourComplete === completed && current.updatedAt !== null) {
        db.exec("COMMIT");
        nextState = current;
      } else {
        const nowIso = new Date(now * 1000).toISOString();

        db.prepare(
          `
          INSERT INTO account_workspace_state (account_id, tour_complete, updated_at)
          VALUES (?, ?, ?)
          ON CONFLICT(account_id) DO UPDATE SET
            tour_complete = excluded.tour_complete,
            updated_at = excluded.updated_at
        `
        ).run(resolved.account.id, completed ? 1 : 0, nowIso);

        db.exec("COMMIT");
        nextState = { tourComplete: completed, updatedAt: nowIso };
      }
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      state: nextState,
    };
  }

  function readApplicantProfileRow(accountId: string): ApplicantProfileState {
    const row = db
      .prepare(
        `
        SELECT first_name, last_name, date_of_birth, phone_number, residential_state,
          residential_address, personal_preset, location_preset, setup_preset, revision, updated_at
        FROM applicant_profiles
        WHERE account_id = ?
      `
      )
      .get(accountId) as
      | {
          first_name: string | null;
          last_name: string | null;
          date_of_birth: string | null;
          phone_number: string | null;
          residential_state: string | null;
          residential_address: string | null;
          personal_preset: string | null;
          location_preset: string | null;
          setup_preset: string | null;
          revision: number;
          updated_at: string;
        }
      | undefined;

    return {
      revision: typeof row?.revision === "number" ? row.revision : 0,
      firstName: row?.first_name ?? null,
      lastName: row?.last_name ?? null,
      dateOfBirth: row?.date_of_birth ?? null,
      phoneNumber: row?.phone_number ?? null,
      residentialState: row?.residential_state ?? null,
      residentialAddress: row?.residential_address ?? null,
      personalPreset: isApplicantPersonalPreset(row?.personal_preset) ? row.personal_preset : null,
      locationPreset: isApplicantLocationPreset(row?.location_preset) ? row.location_preset : null,
      setupPreset: isApplicantSetupPreset(row?.setup_preset) ? row.setup_preset : null,
      updatedAt: row?.updated_at ?? null,
    };
  }

  function readApplicantIdentityRow(accountId: string): ApplicantIdentityState {
    const row = db
      .prepare(
        `
        SELECT document_status, ownership_status, revision, updated_at
        FROM applicant_identity_verifications
        WHERE account_id = ?
      `
      )
      .get(accountId) as
      | {
          document_status: string;
          ownership_status: string;
          revision: number;
          updated_at: string;
        }
      | undefined;

    return {
      revision: typeof row?.revision === "number" ? row.revision : 0,
      documentStatus: isApplicantIdentityStatus(row?.document_status)
        ? row.document_status
        : "incomplete",
      ownershipStatus: isApplicantIdentityStatus(row?.ownership_status)
        ? row.ownership_status
        : "incomplete",
      updatedAt: row?.updated_at ?? null,
    };
  }

  function getApplicantProfile(token: unknown): ApplicantProfileOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "applicant") return { ok: false, reason: "role" };

    const profile = readApplicantProfileRow(resolved.account.id);
    const identity = readApplicantIdentityRow(resolved.account.id);
    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      profile,
      identity,
      progress: calculateApplicantProfileProgress(resolved.account, profile, identity),
    };
  }

  function saveApplicantProfile(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedRevision: unknown;
      firstName?: unknown;
      lastName?: unknown;
      dateOfBirth?: unknown;
      phoneNumber?: unknown;
      residentialState?: unknown;
      residentialAddress?: unknown;
      personalPreset: unknown;
      locationPreset: unknown;
      setupPreset: unknown;
    }
  ): ApplicantProfileOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    const personalPreset = parseOptionalPreset<ApplicantPersonalPresetId>(
      input.personalPreset,
      isApplicantPersonalPreset
    );
    const locationPreset = parseOptionalPreset<ApplicantLocationPresetId>(
      input.locationPreset,
      isApplicantLocationPreset
    );
    const setupPreset = parseOptionalPreset<ApplicantSetupPresetId>(
      input.setupPreset,
      isApplicantSetupPreset
    );
    const firstName = parseOptionalProfileText(input.firstName, 80);
    const lastName = parseOptionalProfileText(input.lastName, 80);
    const dateOfBirth = parseOptionalProfileDate(input.dateOfBirth);
    const phoneNumber = parseOptionalProfilePhone(input.phoneNumber);
    const residentialState = parseOptionalProfileText(input.residentialState, 2);
    const residentialAddress = parseOptionalProfileText(input.residentialAddress, 240);

    let resolved: ResolvedAccountSession | undefined;
    let savedProfile: ApplicantProfileState = {
      revision: 0,
      firstName: null,
      lastName: null,
      dateOfBirth: null,
      phoneNumber: null,
      residentialState: null,
      residentialAddress: null,
      personalPreset: null,
      locationPreset: null,
      setupPreset: null,
      updatedAt: null,
    };
    let identity: ApplicantIdentityState = {
      revision: 0,
      documentStatus: "incomplete",
      ownershipStatus: "incomplete",
      updatedAt: null,
    };

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      resolved = resolveSession(token, now);
      if (!resolved) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "session" };
      }
      if (resolved.account.role !== "applicant") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "role" };
      }
      if (!isSessionUuid(expectedSessionId)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-session" };
      }
      if (expectedSessionId !== resolved.session.sessionId) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "conflict" };
      }

      const current = readApplicantProfileRow(resolved.account.id);
      if (expectedRevision === undefined || expectedRevision !== current.revision) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      if (
        personalPreset === undefined ||
        locationPreset === undefined ||
        setupPreset === undefined
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-input" };
      }

      if (
        (input.firstName !== undefined && firstName === undefined) ||
        (input.lastName !== undefined && lastName === undefined) ||
        (input.dateOfBirth !== undefined && dateOfBirth === undefined) ||
        (input.phoneNumber !== undefined && phoneNumber === undefined) ||
        (input.residentialState !== undefined && residentialState === undefined) ||
        (input.residentialAddress !== undefined && residentialAddress === undefined) ||
        (residentialState !== undefined &&
          residentialState !== null &&
          !/^[A-Za-z]{2}$/.test(residentialState))
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-input" };
      }

      const nextFirstName = firstName === undefined ? current.firstName : firstName;
      const nextLastName = lastName === undefined ? current.lastName : lastName;
      const nextDateOfBirth = dateOfBirth === undefined ? current.dateOfBirth : dateOfBirth;
      const nextPhoneNumber = phoneNumber === undefined ? current.phoneNumber : phoneNumber;
      const nextResidentialState =
        residentialState === undefined ? current.residentialState : residentialState;
      const nextResidentialAddress =
        residentialAddress === undefined ? current.residentialAddress : residentialAddress;

      const nextRevision = current.revision + 1;
      const nowIso = new Date(now * 1000).toISOString();
      db.prepare(
        `
        INSERT INTO applicant_profiles (
          account_id, first_name, last_name, date_of_birth, phone_number, residential_state,
          residential_address, personal_preset, location_preset, setup_preset, revision, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(account_id) DO UPDATE SET
          first_name = excluded.first_name,
          last_name = excluded.last_name,
          date_of_birth = excluded.date_of_birth,
          phone_number = excluded.phone_number,
          residential_state = excluded.residential_state,
          residential_address = excluded.residential_address,
          personal_preset = excluded.personal_preset,
          location_preset = excluded.location_preset,
          setup_preset = excluded.setup_preset,
          revision = excluded.revision,
          updated_at = excluded.updated_at
      `
      ).run(
        resolved.account.id,
        nextFirstName,
        nextLastName,
        nextDateOfBirth,
        nextPhoneNumber,
        nextResidentialState?.toUpperCase() ?? null,
        nextResidentialAddress,
        personalPreset,
        locationPreset,
        setupPreset,
        nextRevision,
        nowIso
      );

      identity = readApplicantIdentityRow(resolved.account.id);
      db.exec("COMMIT");
      savedProfile = {
        revision: nextRevision,
      firstName: nextFirstName,
      lastName: nextLastName,
      dateOfBirth: nextDateOfBirth,
      phoneNumber: nextPhoneNumber,
      residentialState: nextResidentialState?.toUpperCase() ?? null,
      residentialAddress: nextResidentialAddress,
        personalPreset,
        locationPreset,
        setupPreset,
        updatedAt: nowIso,
      };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      profile: savedProfile,
      identity,
      progress: calculateApplicantProfileProgress(resolved.account, savedProfile, identity),
    };
  }

  function getApplicantIdentityVerification(token: unknown): ApplicantIdentityOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "applicant") return { ok: false, reason: "role" };

    const profile = readApplicantProfileRow(resolved.account.id);
    const identity = readApplicantIdentityRow(resolved.account.id);
    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      identity,
      progress: calculateApplicantProfileProgress(resolved.account, profile, identity),
    };
  }

  function saveApplicantIdentityVerification(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedRevision: unknown;
      documentStatus: unknown;
      ownershipStatus: unknown;
    }
  ): ApplicantIdentityOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    const documentStatus = isApplicantIdentityStatus(input.documentStatus)
      ? input.documentStatus
      : undefined;
    const ownershipStatus = isApplicantIdentityStatus(input.ownershipStatus)
      ? input.ownershipStatus
      : undefined;

    let resolved: ResolvedAccountSession | undefined;
    let savedIdentity: ApplicantIdentityState = {
      revision: 0,
      documentStatus: "incomplete",
      ownershipStatus: "incomplete",
      updatedAt: null,
    };
    let profile: ApplicantProfileState = {
      revision: 0,
      firstName: null,
      lastName: null,
      dateOfBirth: null,
      phoneNumber: null,
      residentialState: null,
      residentialAddress: null,
      personalPreset: null,
      locationPreset: null,
      setupPreset: null,
      updatedAt: null,
    };

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      resolved = resolveSession(token, now);
      if (!resolved) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "session" };
      }
      if (resolved.account.role !== "applicant") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "role" };
      }
      if (!isSessionUuid(expectedSessionId)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-session" };
      }
      if (expectedSessionId !== resolved.session.sessionId) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "conflict" };
      }

      const current = readApplicantIdentityRow(resolved.account.id);
      if (expectedRevision === undefined || expectedRevision !== current.revision) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }
      if (!documentStatus || !ownershipStatus) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-input" };
      }

      const nextRevision = current.revision + 1;
      const nowIso = new Date(now * 1000).toISOString();
      db.prepare(
        `
        INSERT INTO applicant_identity_verifications (
          account_id, document_status, ownership_status, revision, updated_at
        ) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(account_id) DO UPDATE SET
          document_status = excluded.document_status,
          ownership_status = excluded.ownership_status,
          revision = excluded.revision,
          updated_at = excluded.updated_at
      `
      ).run(resolved.account.id, documentStatus, ownershipStatus, nextRevision, nowIso);

      profile = readApplicantProfileRow(resolved.account.id);
      db.exec("COMMIT");
      savedIdentity = {
        revision: nextRevision,
        documentStatus,
        ownershipStatus,
        updatedAt: nowIso,
      };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      identity: savedIdentity,
      progress: calculateApplicantProfileProgress(resolved.account, profile, savedIdentity),
    };
  }

  function draftCompletionPercent(draft: AccountApplicationDraft | null): number {
    if (!draft) return 0;
    return draftCompletion({
      ...draft,
    }).percent;
  }

  function readAccountDraftRow(accountId: string): AccountApplicationDraft | null {
    const row = db
      .prepare(
        `
        SELECT
          id, agency, revision, months, reason, household_size, income_band,
          rent_arrears, applicant_preset, landlord_preset,
          declaration, status, confirmation_code, submitted_at,
          sample_documents, submitted_documents_snapshot,
          created_at, updated_at
        FROM account_application_drafts
        WHERE account_id = ?
      `
      )
      .get(accountId) as
      | {
          id: string;
          agency: string;
          revision: number;
          months: number | null;
          reason: string | null;
          household_size: number | null;
          income_band: string | null;
          rent_arrears: number | null;
          applicant_preset: string | null;
          landlord_preset: string | null;
          declaration: number;
          status: string;
          confirmation_code: string | null;
          submitted_at: string | null;
          sample_documents: string | null;
          submitted_documents_snapshot: string | null;
          created_at: string;
          updated_at: string;
        }
      | undefined;

    if (!row || !isSupportedDraftAgency(row.agency)) return null;
    const status = row.status === "submitted" ? "submitted" : "draft";
    const snapshot =
      status === "submitted"
        ? (parseSubmittedDocumentSnapshot(row.submitted_documents_snapshot) ?? [])
        : null;
    const attachedDocuments =
      status === "submitted" && snapshot
        ? (snapshot.map((entry) => entry.id) as SampleDraftDocumentId[])
        : parseStoredSampleDraftDocuments(
            row.agency,
            row.sample_documents,
            getSampleCatalog()
          );

    return {
      id: row.id,
      agency: row.agency,
      revision: row.revision,
      months: row.months ?? null,
      reason: row.reason ?? null,
      householdSize: row.household_size ?? null,
      incomeBand: (row.income_band as IncomeBand | null) ?? null,
      rentArrears: row.rent_arrears ?? null,
      applicantPreset: (row.applicant_preset as ApplicantPreset | null) ?? null,
      landlordPreset: (row.landlord_preset as LandlordPreset | null) ?? null,
      attachedDocuments,
      submittedDocuments: snapshot,
      declaration: Boolean(row.declaration),
      status,
      confirmationCode: row.confirmation_code ?? null,
      submittedAt: row.submitted_at ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  function checkApplicantDraftGuard(
    token: unknown,
    expectedSessionId: unknown,
    now: number
  ):
    | { ok: true; resolved: ResolvedAccountSession }
    | { ok: false; reason: "session" | "role" | "invalid-session" | "conflict" } {
    const resolved = resolveSession(token, now);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "applicant") return { ok: false, reason: "role" };
    if (!isSessionUuid(expectedSessionId)) return { ok: false, reason: "invalid-session" };
    if (expectedSessionId !== resolved.session.sessionId) return { ok: false, reason: "conflict" };
    return { ok: true, resolved };
  }

  function getApplicantAccountDraft(token: unknown): AccountDraftOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "applicant") return { ok: false, reason: "role" };

    const draft = readAccountDraftRow(resolved.account.id);
    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      draft,
      completionPercent: draftCompletionPercent(draft),
    };
  }

  function startApplicantAccountDraft(
    token: unknown,
    expectedSessionId: unknown,
    agency: unknown
  ): AccountDraftOutcome {
    let resolved: ResolvedAccountSession | undefined;
    let draft: AccountApplicationDraft | null = null;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const guard = checkApplicantDraftGuard(token, expectedSessionId, now);
      if (!guard.ok) {
        db.exec("ROLLBACK");
        return guard;
      }
      resolved = guard.resolved;

      const existing = readAccountDraftRow(resolved.account.id);
      if (existing) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }
      if (!isSupportedDraftAgency(agency)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-input" };
      }

      const id = randomUUID();
      const nowIso = new Date(now * 1000).toISOString();
      db.prepare(
        `
        INSERT INTO account_application_drafts (
          account_id, id, agency, revision, months, reason,
          household_size, income_band, rent_arrears, applicant_preset, landlord_preset,
          declaration, status, confirmation_code, submitted_at, sample_documents,
          created_at, updated_at
        ) VALUES (?, ?, ?, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'draft', NULL, NULL, '[]', ?, ?)
      `
      ).run(resolved.account.id, id, agency, nowIso, nowIso);

      db.exec("COMMIT");
      draft = {
        id,
        agency,
        revision: 1,
        months: null,
        reason: null,
        householdSize: null,
        incomeBand: null,
        rentArrears: null,
        applicantPreset: null,
        landlordPreset: null,
        attachedDocuments: [],
        submittedDocuments: null,
        declaration: false,
        status: "draft",
        confirmationCode: null,
        submittedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      draft,
      completionPercent: draftCompletionPercent(draft),
    };
  }

  function saveApplicantAccountDraft(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
      months: unknown;
      reason: unknown;
      householdSize: unknown;
      incomeBand: unknown;
      rentArrears: unknown;
      applicantPreset: unknown;
      landlordPreset: unknown;
    }
  ): AccountDraftOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    let resolved: ResolvedAccountSession | undefined;
    let draft: AccountApplicationDraft | null = null;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const guard = checkApplicantDraftGuard(token, expectedSessionId, now);
      if (!guard.ok) {
        db.exec("ROLLBACK");
        return guard;
      }
      resolved = guard.resolved;

      const current = readAccountDraftRow(resolved.account.id);
      if (
        !current ||
        !isUuid(input.expectedDraftId) ||
        !isSupportedDraftAgency(input.expectedAgency) ||
        expectedRevision === undefined ||
        expectedRevision < 1 ||
        current.id !== input.expectedDraftId ||
        current.agency !== input.expectedAgency ||
        current.revision !== expectedRevision
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }
      if (current.status === "submitted") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "already-submitted" };
      }

      const parsed = parseExtendedDraft(current.agency, {
        months: input.months,
        reason: input.reason,
        householdSize: input.householdSize,
        incomeBand: input.incomeBand,
        rentArrears: input.rentArrears,
        applicantPreset: input.applicantPreset,
        landlordPreset: input.landlordPreset,
        declaration: false,
      });
      if (!parsed) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-input" };
      }

      const nextRevision = current.revision + 1;
      const nowIso = new Date(now * 1000).toISOString();
      const updated = db
        .prepare(
          `
          UPDATE account_application_drafts
          SET
            revision = ?,
            months = ?,
            reason = ?,
            household_size = ?,
            income_band = ?,
            rent_arrears = ?,
            applicant_preset = ?,
            landlord_preset = ?,
            declaration = 0,
            updated_at = ?
          WHERE account_id = ? AND id = ? AND agency = ? AND revision = ? AND status = 'draft'
        `
        )
        .run(
          nextRevision,
          parsed.months,
          parsed.reason,
          parsed.householdSize ?? null,
          parsed.incomeBand ?? null,
          parsed.rentArrears ?? null,
          parsed.applicantPreset ?? null,
          parsed.landlordPreset ?? null,
          nowIso,
          resolved.account.id,
          current.id,
          current.agency,
          current.revision
        );

      if (updated.changes !== 1) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      db.exec("COMMIT");
      draft = {
        ...current,
        revision: nextRevision,
        months: parsed.months,
        reason: parsed.reason,
        householdSize: parsed.householdSize ?? null,
        incomeBand: parsed.incomeBand ?? null,
        rentArrears: parsed.rentArrears ?? null,
        applicantPreset: parsed.applicantPreset ?? null,
        landlordPreset: parsed.landlordPreset ?? null,
        declaration: false,
        updatedAt: nowIso,
      };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      draft,
      completionPercent: draftCompletionPercent(draft),
    };
  }

  function resetApplicantAccountDraft(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
    }
  ): AccountDraftOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    let resolved: ResolvedAccountSession | undefined;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const guard = checkApplicantDraftGuard(token, expectedSessionId, now);
      if (!guard.ok) {
        db.exec("ROLLBACK");
        return guard;
      }
      resolved = guard.resolved;

      const current = readAccountDraftRow(resolved.account.id);
      if (
        !current ||
        !isUuid(input.expectedDraftId) ||
        !isSupportedDraftAgency(input.expectedAgency) ||
        expectedRevision === undefined ||
        expectedRevision < 1 ||
        current.id !== input.expectedDraftId ||
        current.agency !== input.expectedAgency ||
        current.revision !== expectedRevision
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }
      if (current.status === "submitted") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "already-submitted" };
      }

      const deleted = db
        .prepare(
          `
          DELETE FROM account_application_drafts
          WHERE account_id = ? AND id = ? AND agency = ? AND revision = ? AND status = 'draft'
        `
        )
        .run(resolved.account.id, current.id, current.agency, current.revision);

      if (deleted.changes !== 1) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      draft: null,
      completionPercent: 0,
    };
  }

  function updateAccountDraftDocument(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
      documentId: unknown;
    },
    mode: "attach" | "remove"
  ): AccountDraftOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    let resolved: ResolvedAccountSession | undefined;
    let draft: AccountApplicationDraft | null = null;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const guard = checkApplicantDraftGuard(token, expectedSessionId, now);
      if (!guard.ok) {
        db.exec("ROLLBACK");
        return guard;
      }
      resolved = guard.resolved;

      const current = readAccountDraftRow(resolved.account.id);
      if (
        !current ||
        !isUuid(input.expectedDraftId) ||
        !isSupportedDraftAgency(input.expectedAgency) ||
        expectedRevision === undefined ||
        expectedRevision < 1 ||
        current.id !== input.expectedDraftId ||
        current.agency !== input.expectedAgency ||
        current.revision !== expectedRevision
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }
      if (current.status === "submitted") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "already-submitted" };
      }
      const catalog = getSampleCatalog();
      if (!isSampleDraftDocumentForAgency(current.agency, input.documentId, catalog)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-input" };
      }

      const rawNext =
        mode === "attach"
          ? [...current.attachedDocuments, input.documentId]
          : current.attachedDocuments.filter((id) => id !== input.documentId);
      const nextDocuments = normalizeSampleDraftDocuments(current.agency, rawNext, catalog);
      const changed =
        nextDocuments.length !== current.attachedDocuments.length ||
        nextDocuments.some((id, index) => id !== current.attachedDocuments[index]);

      if (!changed) {
        db.exec("COMMIT");
        draft = current;
      } else {
        const nextRevision = current.revision + 1;
        const nowIso = new Date(now * 1000).toISOString();
        const updated = db
          .prepare(
            `
            UPDATE account_application_drafts
            SET
              revision = ?,
              sample_documents = ?,
              updated_at = ?
            WHERE account_id = ? AND id = ? AND agency = ? AND revision = ? AND status = 'draft'
          `
          )
          .run(
            nextRevision,
            JSON.stringify(nextDocuments),
            nowIso,
            resolved.account.id,
            current.id,
            current.agency,
            current.revision
          );

        if (updated.changes !== 1) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "revision-conflict" };
        }

        db.exec("COMMIT");
        draft = {
          ...current,
          revision: nextRevision,
          attachedDocuments: nextDocuments,
          updatedAt: nowIso,
        };
      }
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      draft,
      completionPercent: draftCompletionPercent(draft),
    };
  }

  function attachApplicantAccountDocument(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
      documentId: unknown;
    }
  ): AccountDraftOutcome {
    return updateAccountDraftDocument(token, expectedSessionId, input, "attach");
  }

  function removeApplicantAccountDocument(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
      documentId: unknown;
    }
  ): AccountDraftOutcome {
    return updateAccountDraftDocument(token, expectedSessionId, input, "remove");
  }

  function submitApplicantAccountDraft(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
      declaration: unknown;
      proofbenchApprovedAccountId?: string;
    }
  ): AccountDraftSubmitOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    const declared =
      input.declaration === "on" || input.declaration === "true" || input.declaration === true;
    let resolved: ResolvedAccountSession | undefined;
    let submittedDraft: AccountApplicationDraft | undefined;
    let alreadySubmitted = false;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const guard = checkApplicantDraftGuard(token, expectedSessionId, now);
      if (!guard.ok) {
        db.exec("ROLLBACK");
        return guard;
      }
      resolved = guard.resolved;

      const current = readAccountDraftRow(resolved.account.id);
      if (
        !current ||
        !isUuid(input.expectedDraftId) ||
        !isSupportedDraftAgency(input.expectedAgency) ||
        expectedRevision === undefined ||
        expectedRevision < 1 ||
        current.id !== input.expectedDraftId ||
        current.agency !== input.expectedAgency
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      if (current.status === "submitted") {
        if (expectedRevision !== current.revision && expectedRevision !== current.revision - 1) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "revision-conflict" };
        }
        if (!declared) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "incomplete" };
        }
        db.exec("COMMIT");
        submittedDraft = current;
        alreadySubmitted = true;
      } else {
        if (current.revision !== expectedRevision) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "revision-conflict" };
        }

        const parsed = parseExtendedDraft(current.agency, {
          months: current.months === null ? "" : String(current.months),
          reason: current.reason ?? "",
          householdSize: current.householdSize === null ? "" : String(current.householdSize),
          incomeBand: current.incomeBand ?? "",
          rentArrears: current.rentArrears === null ? "" : String(current.rentArrears),
          applicantPreset: current.applicantPreset ?? "",
          landlordPreset: current.landlordPreset ?? "",
          declaration: declared,
        });
        if (!parsed) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "invalid-input" };
        }
        if (!isDraftComplete(parsed)) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "incomplete" };
        }

        if (!resolved.account.emailVerified ||
            (agencies[current.agency].requiresVerifiedPhone && !resolved.account.phoneVerified) ||
            input.proofbenchApprovedAccountId !== resolved.account.id) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "verification-required" };
        }

        const nowIso = new Date(now * 1000).toISOString();
        const confirmationCode = `HB-SIM-${randomBytes(4).toString("hex").toUpperCase()}`;
        const nextRevision = current.revision + 1;
        const catalog = getSampleCatalog();
        const snapshot: SubmittedSampleDocumentSnapshot[] = [];
        const seenSnapshotIds = new Set<string>();
        for (const docId of current.attachedDocuments) {
          if (seenSnapshotIds.has(docId)) continue;
          seenSnapshotIds.add(docId);
          const matched = getSampleDraftDocument(current.agency, docId, catalog);
          if (matched) {
            snapshot.push({
              id: matched.id,
              title: matched.title,
              requirement: matched.requirement,
            });
          } else {
            snapshot.push({
              id: docId,
              title: `Unavailable sample fixture (${docId})`,
              requirement:
                "Original requirement unavailable after fixture catalogue change prior to submission",
              unrecoverable: true,
            });
          }
        }
        const updated = db
          .prepare(
            `
            UPDATE account_application_drafts
            SET
              declaration = 1,
              status = 'submitted',
              confirmation_code = ?,
              submitted_at = ?,
              submitted_documents_snapshot = ?,
              revision = ?,
              updated_at = ?
            WHERE account_id = ? AND id = ? AND agency = ? AND revision = ? AND status = 'draft'
          `
          )
          .run(
            confirmationCode,
            nowIso,
            JSON.stringify(snapshot),
            nextRevision,
            nowIso,
            resolved.account.id,
            current.id,
            current.agency,
            current.revision
          );

        if (updated.changes !== 1) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "revision-conflict" };
        }

        db.exec("COMMIT");
        submittedDraft = {
          ...current,
          attachedDocuments: snapshot.map((entry) => entry.id) as SampleDraftDocumentId[],
          submittedDocuments: snapshot,
          declaration: true,
          status: "submitted",
          confirmationCode,
          submittedAt: nowIso,
          revision: nextRevision,
          updatedAt: nowIso,
        };
      }
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      alreadySubmitted,
      account: resolved.account,
      session: resolved.session,
      draft: submittedDraft,
      completionPercent: draftCompletionPercent(submittedDraft),
    };
  }

  function getApplicantAccountReceipt(
    token: unknown,
    requestedDraftId?: unknown
  ): AccountReceiptOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "applicant") return { ok: false, reason: "role" };

    const current = readAccountDraftRow(resolved.account.id);
    if (requestedDraftId !== undefined) {
      if (
        !isUuid(requestedDraftId) ||
        !current ||
        current.id !== requestedDraftId ||
        current.status !== "submitted"
      ) {
        return { ok: false, reason: "forbidden" };
      }
      return {
        ok: true,
        account: resolved.account,
        session: resolved.session,
        receipt: current,
        completionPercent: draftCompletionPercent(current),
      };
    }

    const receipt = current?.status === "submitted" ? current : null;
    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      receipt,
      completionPercent: draftCompletionPercent(receipt),
    };
  }

  type LandlordRequestDbRow = {
    id: string;
    applicant_account_id: string;
    landlord_account_id: string;
    draft_id: string;
    agency: string;
    confirmation_code: string;
    property_preset: string;
    applicant_preset: string | null;
    months: number;
    rent_arrears: number;
    lease_document_title: string | null;
    status: string;
    revision: number;
    landlord_note: string;
    requested_at: string;
    responded_at: string | null;
    withdrawn_at: string | null;
    updated_at: string;
  };

  function mapLandlordRequestRow(row: LandlordRequestDbRow): LandlordVerificationRequest | null {
    if (!isSupportedDraftAgency(row.agency)) return null;
    const status: LandlordRequestStatus =
      row.status === "confirmed" ||
      row.status === "discrepancy" ||
      row.status === "withdrawn"
        ? row.status
        : "pending";
    const landlordNotePreset = isLandlordResponseNotePreset(row.landlord_note)
      ? row.landlord_note
      : "none";
    return {
      id: row.id,
      applicantAccountId: row.applicant_account_id,
      landlordAccountId: row.landlord_account_id,
      draftId: row.draft_id,
      agency: row.agency,
      confirmationCode: row.confirmation_code,
      propertyPreset: row.property_preset as LandlordPreset,
      applicantPreset: (row.applicant_preset as ApplicantPreset | null) ?? null,
      months: row.months,
      rentArrears: row.rent_arrears,
      leaseDocumentTitle: row.lease_document_title ?? null,
      status,
      revision: row.revision,
      landlordNotePreset,
      requestedAt: row.requested_at,
      respondedAt: row.responded_at ?? null,
      withdrawnAt: row.withdrawn_at ?? null,
      updatedAt: row.updated_at,
    };
  }

  const landlordRequestSelectColumns = `
    id, applicant_account_id, landlord_account_id, draft_id, agency,
    confirmation_code, property_preset, applicant_preset, months, rent_arrears,
    lease_document_title, status, revision, landlord_note,
    requested_at, responded_at, withdrawn_at, updated_at
  `;

  function shareDraftWithLandlord(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedPreviousRequestId: unknown;
      expectedPreviousRevision: unknown;
      landlordAccountId: unknown;
    }
  ): ShareLandlordRequestOutcome {
    const trimmedLandlordId =
      typeof input.landlordAccountId === "string" ? input.landlordAccountId.trim() : "";
    const parsedPreviousRevision = parseProfileRevision(input.expectedPreviousRevision);
    const expectedPreviousRequestId =
      input.expectedPreviousRequestId === "" || input.expectedPreviousRequestId === null
        ? null
        : isUuid(input.expectedPreviousRequestId)
          ? input.expectedPreviousRequestId
          : undefined;
    let resolved: ResolvedAccountSession | undefined;
    let createdRequest: LandlordVerificationRequest | undefined;
    let isResend = false;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const guard = checkApplicantDraftGuard(token, expectedSessionId, now);
      if (!guard.ok) {
        db.exec("ROLLBACK");
        return guard;
      }
      resolved = guard.resolved;

      const current = readAccountDraftRow(resolved.account.id);
      if (
        !current ||
        !isUuid(input.expectedDraftId) ||
        !isSupportedDraftAgency(input.expectedAgency) ||
        current.id !== input.expectedDraftId ||
        current.agency !== input.expectedAgency
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      const policy = agencies[current.agency];
      if (
        current.status !== "submitted" ||
        !current.confirmationCode ||
        current.months === null ||
        current.months < 1 ||
        current.months > policy.maxMonths ||
        current.rentArrears === null ||
        current.rentArrears <= 0 ||
        !current.landlordPreset
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "not-submitted" };
      }

      const existingActive = db
        .prepare(
          `
          SELECT id
          FROM landlord_verification_requests
          WHERE applicant_account_id = ? AND draft_id = ? AND status != 'withdrawn'
        `
        )
        .get(resolved.account.id, current.id) as { id: string } | undefined;
      if (existingActive) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "duplicate-request" };
      }

      const latestPriorRow = db
        .prepare(
          `
          SELECT ${landlordRequestSelectColumns}
          FROM landlord_verification_requests
          WHERE applicant_account_id = ? AND draft_id = ?
          ORDER BY requested_at DESC, rowid DESC
          LIMIT 1
        `
        )
        .get(resolved.account.id, current.id) as LandlordRequestDbRow | undefined;
      const latestPrior = latestPriorRow ? mapLandlordRequestRow(latestPriorRow) : null;

      if (!latestPrior) {
        if (expectedPreviousRequestId !== null || parsedPreviousRevision !== 0) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "revision-conflict" };
        }
        isResend = false;
      } else {
        if (
          latestPrior.status !== "withdrawn" ||
          expectedPreviousRequestId === undefined ||
          expectedPreviousRequestId === null ||
          parsedPreviousRevision === undefined ||
          parsedPreviousRevision < 1 ||
          latestPrior.id !== expectedPreviousRequestId ||
          latestPrior.revision !== parsedPreviousRevision
        ) {
          db.exec("ROLLBACK");
          return { ok: false, reason: "revision-conflict" };
        }
        isResend = true;
      }

      if (!trimmedLandlordId || trimmedLandlordId === resolved.account.id) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-landlord" };
      }

      const targetLandlord = db
        .prepare("SELECT id, role FROM sandbox_accounts WHERE id = ?")
        .get(trimmedLandlordId) as { id: string; role: string } | undefined;
      if (!targetLandlord || targetLandlord.role !== "landlord") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-landlord" };
      }

      const leaseSnapshot = (current.submittedDocuments ?? []).find((entry) =>
        entry.id.endsWith("-sample-lease")
      );
      const leaseDocumentTitle = leaseSnapshot && !leaseSnapshot.unrecoverable ? leaseSnapshot.title : null;

      const requestId = randomUUID();
      const nowIso = new Date(now * 1000).toISOString();
      db.prepare(
        `
        INSERT INTO landlord_verification_requests (
          id, applicant_account_id, landlord_account_id, draft_id, agency,
          confirmation_code, property_preset, applicant_preset, months, rent_arrears,
          lease_document_title, status, revision, landlord_note,
          requested_at, responded_at, withdrawn_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 1, 'none', ?, NULL, NULL, ?)
      `
      ).run(
        requestId,
        resolved.account.id,
        targetLandlord.id,
        current.id,
        current.agency,
        current.confirmationCode,
        current.landlordPreset,
        current.applicantPreset,
        current.months,
        current.rentArrears,
        leaseDocumentTitle,
        nowIso,
        nowIso
      );

      db.exec("COMMIT");
      createdRequest = {
        id: requestId,
        applicantAccountId: resolved.account.id,
        landlordAccountId: targetLandlord.id,
        draftId: current.id,
        agency: current.agency,
        confirmationCode: current.confirmationCode,
        propertyPreset: current.landlordPreset,
        applicantPreset: current.applicantPreset,
        months: current.months,
        rentArrears: current.rentArrears,
        leaseDocumentTitle,
        status: "pending",
        revision: 1,
        landlordNotePreset: "none",
        requestedAt: nowIso,
        respondedAt: null,
        withdrawnAt: null,
        updatedAt: nowIso,
      };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      isResend,
      account: resolved.account,
      session: resolved.session,
      request: createdRequest,
    };
  }

  function withdrawApplicantLandlordRequest(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedRequestId: unknown;
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
    }
  ): WithdrawLandlordRequestOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    let resolved: ResolvedAccountSession | undefined;
    let withdrawnRequest: LandlordVerificationRequest | undefined;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      const guard = checkApplicantDraftGuard(token, expectedSessionId, now);
      if (!guard.ok) {
        db.exec("ROLLBACK");
        return guard;
      }
      resolved = guard.resolved;

      if (!isUuid(input.expectedRequestId)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "forbidden" };
      }

      const raw = db
        .prepare(
          `
          SELECT ${landlordRequestSelectColumns}
          FROM landlord_verification_requests
          WHERE id = ? AND applicant_account_id = ?
        `
        )
        .get(input.expectedRequestId, resolved.account.id) as LandlordRequestDbRow | undefined;

      const current = raw ? mapLandlordRequestRow(raw) : null;
      if (!current) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "forbidden" };
      }

      if (
        !isUuid(input.expectedDraftId) ||
        !isSupportedDraftAgency(input.expectedAgency) ||
        current.draftId !== input.expectedDraftId ||
        current.agency !== input.expectedAgency
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      const linkedDraft = readAccountDraftRow(resolved.account.id);
      if (
        !linkedDraft ||
        linkedDraft.id !== current.draftId ||
        linkedDraft.agency !== current.agency ||
        linkedDraft.status !== "submitted"
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      if (
        expectedRevision === undefined ||
        expectedRevision < 1 ||
        current.revision !== expectedRevision
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      if (current.status !== "pending") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "not-pending" };
      }

      const nextRevision = current.revision + 1;
      const nowIso = new Date(now * 1000).toISOString();
      const updated = db
        .prepare(
          `
          UPDATE landlord_verification_requests
          SET
            status = 'withdrawn',
            revision = ?,
            withdrawn_at = ?,
            updated_at = ?
          WHERE id = ?
            AND applicant_account_id = ?
            AND draft_id = ?
            AND agency = ?
            AND status = 'pending'
            AND revision = ?
        `
        )
        .run(
          nextRevision,
          nowIso,
          nowIso,
          current.id,
          resolved.account.id,
          current.draftId,
          current.agency,
          current.revision
        );

      if (updated.changes !== 1) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      db.exec("COMMIT");
      withdrawnRequest = {
        ...current,
        status: "withdrawn",
        revision: nextRevision,
        withdrawnAt: nowIso,
        updatedAt: nowIso,
      };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      request: withdrawnRequest,
    };
  }

  function getApplicantLandlordRequest(
    token: unknown,
    requestedDraftId?: unknown
  ): ApplicantLandlordRequestReadOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "applicant") return { ok: false, reason: "role" };

    const currentDraft = readAccountDraftRow(resolved.account.id);
    if (requestedDraftId !== undefined) {
      if (!isUuid(requestedDraftId) || !currentDraft || currentDraft.id !== requestedDraftId) {
        return { ok: false, reason: "forbidden" };
      }
    }

    const rows = currentDraft
      ? (db
          .prepare(
            `
            SELECT ${landlordRequestSelectColumns}
            FROM landlord_verification_requests
            WHERE applicant_account_id = ? AND draft_id = ?
            ORDER BY requested_at DESC, rowid DESC
          `
          )
          .all(resolved.account.id, currentDraft.id) as LandlordRequestDbRow[])
      : [];

    const history = rows
      .map((row) => mapLandlordRequestRow(row))
      .filter((item): item is LandlordVerificationRequest => Boolean(item));
    const active = history.find((item) => item.status !== "withdrawn") ?? null;

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      request: active,
      history,
    };
  }

  function listLandlordVerificationRequests(token: unknown): LandlordRequestListOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "landlord") return { ok: false, reason: "role" };

    const rows = db
      .prepare(
        `
        SELECT ${landlordRequestSelectColumns}
        FROM landlord_verification_requests
        WHERE landlord_account_id = ? AND status != 'withdrawn'
        ORDER BY requested_at DESC, rowid DESC
      `
      )
      .all(resolved.account.id) as LandlordRequestDbRow[];

    const requests = rows
      .map((row) => mapLandlordRequestRow(row))
      .filter((item): item is LandlordVerificationRequest => Boolean(item));

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      requests,
    };
  }

  function getLandlordVerificationRequest(
    token: unknown,
    requestId: unknown
  ): LandlordRequestDetailOutcome {
    const resolved = resolveSession(token);
    if (!resolved) return { ok: false, reason: "session" };
    if (resolved.account.role !== "landlord") return { ok: false, reason: "role" };
    if (!isUuid(requestId)) return { ok: false, reason: "forbidden" };

    const row = db
      .prepare(
        `
        SELECT ${landlordRequestSelectColumns}
        FROM landlord_verification_requests
        WHERE id = ? AND landlord_account_id = ? AND status != 'withdrawn'
      `
      )
      .get(requestId, resolved.account.id) as LandlordRequestDbRow | undefined;

    const mapped = row ? mapLandlordRequestRow(row) : null;
    if (!mapped) return { ok: false, reason: "forbidden" };

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      request: mapped,
    };
  }

  function respondToLandlordRequest(
    token: unknown,
    expectedSessionId: unknown,
    input: {
      expectedRequestId: unknown;
      expectedApplicantId: unknown;
      expectedDraftId: unknown;
      expectedAgency: unknown;
      expectedRevision: unknown;
      decision: unknown;
      notePreset?: unknown;
    }
  ): LandlordRequestResponseOutcome {
    const expectedRevision = parseProfileRevision(input.expectedRevision);
    const decision = isLandlordRequestDecision(input.decision) ? input.decision : undefined;
    const rawNote = input.notePreset === undefined || input.notePreset === "" ? "none" : input.notePreset;
    const notePreset = isLandlordResponseNotePreset(rawNote) ? rawNote : undefined;

    let resolved: ResolvedAccountSession | undefined;
    let updatedRequest: LandlordVerificationRequest | undefined;

    db.exec("BEGIN IMMEDIATE");
    try {
      const now = nowSeconds();
      resolved = resolveSession(token, now);
      if (!resolved) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "session" };
      }
      if (resolved.account.role !== "landlord") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "role" };
      }
      if (!isSessionUuid(expectedSessionId)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-session" };
      }
      if (expectedSessionId !== resolved.session.sessionId) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "conflict" };
      }

      if (!isUuid(input.expectedRequestId)) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "forbidden" };
      }

      const raw = db
        .prepare(
          `
          SELECT ${landlordRequestSelectColumns}
          FROM landlord_verification_requests
          WHERE id = ? AND landlord_account_id = ?
        `
        )
        .get(input.expectedRequestId, resolved.account.id) as LandlordRequestDbRow | undefined;

      const current = raw ? mapLandlordRequestRow(raw) : null;
      if (!current || current.status === "withdrawn") {
        db.exec("ROLLBACK");
        return { ok: false, reason: "forbidden" };
      }

      if (
        !isSupportedDraftAgency(input.expectedAgency) ||
        !isUuid(input.expectedDraftId) ||
        typeof input.expectedApplicantId !== "string" ||
        current.applicantAccountId !== input.expectedApplicantId ||
        current.draftId !== input.expectedDraftId ||
        current.agency !== input.expectedAgency
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      const linkedDraft = db
        .prepare(
          `
          SELECT status
          FROM account_application_drafts
          WHERE account_id = ? AND id = ? AND agency = ? AND status = 'submitted'
        `
        )
        .get(current.applicantAccountId, current.draftId, current.agency) as
        | { status: string }
        | undefined;
      if (!linkedDraft) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      if (expectedRevision === undefined || expectedRevision < 1 || current.revision !== expectedRevision) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      if (
        !decision ||
        !notePreset ||
        !isCompatibleLandlordDecisionNote(decision, notePreset)
      ) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "invalid-input" };
      }

      const nextRevision = current.revision + 1;
      const nowIso = new Date(now * 1000).toISOString();
      const updated = db
        .prepare(
          `
          UPDATE landlord_verification_requests
          SET
            status = ?,
            revision = ?,
            landlord_note = ?,
            responded_at = ?,
            updated_at = ?
          WHERE id = ?
            AND landlord_account_id = ?
            AND applicant_account_id = ?
            AND draft_id = ?
            AND agency = ?
            AND status != 'withdrawn'
            AND revision = ?
        `
        )
        .run(
          decision,
          nextRevision,
          notePreset,
          nowIso,
          nowIso,
          current.id,
          resolved.account.id,
          current.applicantAccountId,
          current.draftId,
          current.agency,
          current.revision
        );

      if (updated.changes !== 1) {
        db.exec("ROLLBACK");
        return { ok: false, reason: "revision-conflict" };
      }

      db.exec("COMMIT");
      updatedRequest = {
        ...current,
        status: decision,
        revision: nextRevision,
        landlordNotePreset: notePreset,
        respondedAt: nowIso,
        updatedAt: nowIso,
      };
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return {
      ok: true,
      account: resolved.account,
      session: resolved.session,
      request: updatedRequest,
    };
  }

  return {
    close: () => db.close(),
    enroll,
    startSessionForAccount,
    resolveSession,
    issueReturnKey,
    hasActiveReturnKey,
    consumeReturnKey,
    confirmEmail,
    confirmPhone,
    listSessions,
    revokeSession,
    signOut,
    getWorkspaceState,
    setWorkspaceTour,
    getApplicantProfile,
    saveApplicantProfile,
    getApplicantIdentityVerification,
    saveApplicantIdentityVerification,
    getApplicantAccountDraft,
    startApplicantAccountDraft,
    saveApplicantAccountDraft,
    resetApplicantAccountDraft,
    attachApplicantAccountDocument,
    removeApplicantAccountDocument,
    submitApplicantAccountDraft,
    getApplicantAccountReceipt,
    shareDraftWithLandlord,
    withdrawApplicantLandlordRequest,
    getApplicantLandlordRequest,
    listLandlordVerificationRequests,
    getLandlordVerificationRequest,
    respondToLandlordRequest,
    getDocumentMigrationReport: (): DocumentSnapshotMigrationReport => ({
      ...documentMigrationReport,
      unrecoverableEntries: [...documentMigrationReport.unrecoverableEntries],
    }),
  };
}

let localAccountStore: ReturnType<typeof openAccountStore> | undefined;
function getLocalAccountStore() {
  return (localAccountStore ??= openAccountStore(
    process.env.HB_ACCOUNT_DB_PATH || process.env.HB_DRAFT_DB_PATH || ".housingbridge/drafts.sqlite"
  ));
}

const demoStore = createDemoStore("accounts", openAccountStore, getLocalAccountStore, [
  "resolveSession", "hasActiveReturnKey", "listSessions", "getWorkspaceState", "getApplicantProfile",
  "getApplicantIdentityVerification", "getApplicantAccountDraft", "getApplicantAccountReceipt",
  "getApplicantLandlordRequest", "listLandlordVerificationRequests", "getLandlordVerificationRequest",
]);

export function accountStore() {
  return demoStore;
}
