import type { Agency } from "../drafts/config";

export const accountCookie = "hb_account_session";
export const accountSessionLifetime = 60 * 60 * 24; // 24 hours
export const accountReturnKeyLifetime = 60 * 60 * 24 * 7; // 7 days

export function accountCookieOptions(secure = process.env.NODE_ENV === "production") {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: accountSessionLifetime,
  };
}

export function normalizeReturnKey(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function isReturnKeyFormat(value: string): boolean {
  return /^HBRK(?:-[A-F0-9]{8}){4}$/.test(value);
}

export const accountPresets = {
  "avery-morgan": {
    id: "avery-morgan",
    label: "Avery J. Morgan (Sample Applicant)",
    displayName: "Avery J. Morgan",
    shortName: "Avery",
    syntheticEmail: "avery@example.test",
    syntheticPhone: "202-555-0100",
    role: "applicant",
    roleLabel: "Applicant",
  },
  "jordan-lee": {
    id: "jordan-lee",
    label: "Jordan K. Lee (Sample Applicant)",
    displayName: "Jordan K. Lee",
    shortName: "Jordan",
    syntheticEmail: "jordan@example.test",
    syntheticPhone: "202-555-0142",
    role: "applicant",
    roleLabel: "Applicant",
  },
  "taylor-chen": {
    id: "taylor-chen",
    label: "Taylor R. Chen (Sample Landlord)",
    displayName: "Taylor R. Chen",
    shortName: "Taylor",
    syntheticEmail: "taylor@example.test",
    syntheticPhone: "202-555-0188",
    role: "landlord",
    roleLabel: "Landlord",
  },
} as const;

export type AccountPresetId = keyof typeof accountPresets;
export type AccountRole = (typeof accountPresets)[AccountPresetId]["role"];

export const authProviders = {
  "login-gov": "Login.gov",
  google: "Google",
  microsoft: "Microsoft",
  facebook: "Facebook",
  x: "X",
  "email-password": "Email and password",
} as const;

export type AuthProviderId = keyof typeof authProviders;

export function isAccountPreset(value: unknown): value is AccountPresetId {
  return typeof value === "string" && Object.hasOwn(accountPresets, value);
}

export function isAuthProvider(value: unknown): value is AuthProviderId {
  return typeof value === "string" && Object.hasOwn(authProviders, value);
}

export type SandboxAccount = {
  id: string;
  presetId: AccountPresetId;
  displayName: string;
  syntheticEmail: string;
  syntheticPhone: string;
  role: AccountRole;
  provider: AuthProviderId;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  phoneVerified: boolean;
  phoneVerifiedAt: string | null;
  createdAt: string;
};

export type SandboxSessionInfo = {
  sessionId: string;
  createdAt: string;
  expiresAt: number;
  isCurrent: boolean;
};

export type SandboxWorkspaceState = {
  tourComplete: boolean;
  updatedAt: string | null;
};

export const applicantPersonalPresets = {
  "household-avery": {
    label: "Synthetic Profile A · Avery J. Morgan (Birth year 1988, 2-person household)",
  },
  "household-jordan": {
    label: "Synthetic Profile B · Jordan K. Lee (Birth year 1992, 1-person household)",
  },
  "household-sam": {
    label: "Synthetic Profile C · Sam R. Patel (Birth year 1984, 3-person household)",
  },
} as const;

export const applicantLocationPresets = {
  "wa-harbor": {
    label: "Aberdeen, Harbor County, WA 98520 (Sample Location A)",
  },
  "ut-cedar": {
    label: "Cedar City, Iron County, UT 84720 (Sample Location B)",
  },
  "oh-oakridge": {
    label: "Oakridge, Franklin County, OH 43081 (Sample Location C)",
  },
  "az-mesa": {
    label: "Mesa Valley, Maricopa County, AZ 85201 (Sample Location D)",
  },
} as const;

export const applicantSetupPresets = {
  "en-email": {
    label: "US English · Sample email notifications preset",
  },
  "es-phone": {
    label: "Español (US) · Sample SMS status updates preset",
  },
  "en-accessible": {
    label: "US English · Large-print and callback preset",
  },
} as const;

export type ApplicantPersonalPresetId = keyof typeof applicantPersonalPresets;
export type ApplicantLocationPresetId = keyof typeof applicantLocationPresets;
export type ApplicantSetupPresetId = keyof typeof applicantSetupPresets;

export function isApplicantPersonalPreset(value: unknown): value is ApplicantPersonalPresetId {
  return typeof value === "string" && Object.hasOwn(applicantPersonalPresets, value);
}

export function isApplicantLocationPreset(value: unknown): value is ApplicantLocationPresetId {
  return typeof value === "string" && Object.hasOwn(applicantLocationPresets, value);
}

export function isApplicantSetupPreset(value: unknown): value is ApplicantSetupPresetId {
  return typeof value === "string" && Object.hasOwn(applicantSetupPresets, value);
}

export type ApplicantProfileState = {
  revision: number;
  firstName: string | null;
  lastName: string | null;
  dateOfBirth: string | null;
  phoneNumber: string | null;
  residentialState: string | null;
  residentialAddress: string | null;
  personalPreset: ApplicantPersonalPresetId | null;
  locationPreset: ApplicantLocationPresetId | null;
  setupPreset: ApplicantSetupPresetId | null;
  updatedAt: string | null;
};

export const identityScenarioStatuses = {
  incomplete: {
    label: "Not started (Simulated)",
    shortLabel: "Incomplete",
    description: "No synthetic verification scenario applied yet (0%).",
  },
  verified: {
    label: "Verified (Synthetic pass scenario · +20%)",
    shortLabel: "Verified",
    description: "Simulated check passed; contributes 20% toward profile completion.",
  },
  pending: {
    label: "Pending (Synthetic in-progress scenario · 0%)",
    shortLabel: "Pending",
    description: "Simulated check is awaiting review and contributes 0% until verified.",
  },
  unsuccessful: {
    label: "Unsuccessful (Synthetic mismatch scenario · 0%)",
    shortLabel: "Unsuccessful",
    description: "Simulated check did not verify and contributes 0%.",
  },
  "manual-review": {
    label: "Manual review (Synthetic assisted-review scenario · 0%)",
    shortLabel: "Manual review",
    description: "Simulated check requires assisted review and contributes 0% until verified.",
  },
} as const;

export type ApplicantIdentityStatus = keyof typeof identityScenarioStatuses;

export function isApplicantIdentityStatus(value: unknown): value is ApplicantIdentityStatus {
  return typeof value === "string" && Object.hasOwn(identityScenarioStatuses, value);
}

export type ApplicantIdentityState = {
  revision: number;
  documentStatus: ApplicantIdentityStatus;
  ownershipStatus: ApplicantIdentityStatus;
  updatedAt: string | null;
};

export const applicantProfileWeights = {
  accountCreation: 10,
  emailVerification: 10,
  phoneVerification: 10,
  personalInformation: 15,
  residentialAddress: 10,
  profileSetup: 5,
  identityDocumentVerification: 20,
  identityOwnershipVerification: 20,
} as const;

export type ApplicantProfileStep = {
  key: string;
  label: string;
  weight: number;
  status: string;
  complete: boolean;
  identity: boolean;
};

export type ApplicantProfileProgress = {
  percent: number;
  maxReachablePercent: number;
  steps: ApplicantProfileStep[];
};

const defaultIdentityStatuses: Pick<ApplicantIdentityState, "documentStatus" | "ownershipStatus"> = {
  documentStatus: "incomplete",
  ownershipStatus: "incomplete",
};

export function calculateApplicantProfileProgress(
  account: Pick<SandboxAccount, "emailVerified" | "phoneVerified">,
  profile: Pick<ApplicantProfileState, "personalPreset" | "locationPreset" | "setupPreset"> &
    Partial<Pick<ApplicantProfileState, "firstName" | "lastName" | "dateOfBirth" | "phoneNumber" | "residentialState" | "residentialAddress">>,
  identity: Pick<ApplicantIdentityState, "documentStatus" | "ownershipStatus"> = defaultIdentityStatuses
): ApplicantProfileProgress {
  const documentComplete = identity.documentStatus === "verified";
  const ownershipComplete = identity.ownershipStatus === "verified";
  const personalFieldsComplete = [
    profile.firstName,
    profile.lastName,
    profile.dateOfBirth,
    profile.phoneNumber,
  ].every((value) => typeof value === "string" && value.trim() !== "");
  const addressFieldsComplete = [profile.residentialState, profile.residentialAddress].every(
    (value) => typeof value === "string" && value.trim() !== ""
  );

  const steps: ApplicantProfileStep[] = [
    {
      key: "accountCreation",
      label: "Account creation",
      weight: applicantProfileWeights.accountCreation,
      status: "Complete",
      complete: true,
      identity: false,
    },
    {
      key: "emailVerification",
      label: "Email verification",
      weight: applicantProfileWeights.emailVerification,
      status: account.emailVerified ? "Complete" : "Incomplete",
      complete: account.emailVerified,
      identity: false,
    },
    {
      key: "phoneVerification",
      label: "Phone verification",
      weight: applicantProfileWeights.phoneVerification,
      status: account.phoneVerified ? "Complete" : "Incomplete",
      complete: account.phoneVerified,
      identity: false,
    },
    {
      key: "personalInformation",
      label: "Personal information",
      weight: applicantProfileWeights.personalInformation,
      status: profile.personalPreset || personalFieldsComplete ? "Complete" : "Incomplete",
      complete: Boolean(profile.personalPreset) || personalFieldsComplete,
      identity: false,
    },
    {
      key: "residentialAddress",
      label: "Residential address",
      weight: applicantProfileWeights.residentialAddress,
      status: profile.locationPreset || addressFieldsComplete ? "Complete" : "Incomplete",
      complete: Boolean(profile.locationPreset) || addressFieldsComplete,
      identity: false,
    },
    {
      key: "profileSetup",
      label: "Profile setup",
      weight: applicantProfileWeights.profileSetup,
      status: profile.setupPreset ? "Complete" : "Incomplete",
      complete: Boolean(profile.setupPreset),
      identity: false,
    },
    {
      key: "identityDocumentVerification",
      label: "Identity document verification",
      weight: applicantProfileWeights.identityDocumentVerification,
      status: identityScenarioStatuses[identity.documentStatus].shortLabel,
      complete: documentComplete,
      identity: true,
    },
    {
      key: "identityOwnershipVerification",
      label: "Identity ownership verification",
      weight: applicantProfileWeights.identityOwnershipVerification,
      status: identityScenarioStatuses[identity.ownershipStatus].shortLabel,
      complete: ownershipComplete,
      identity: true,
    },
  ];

  const percent = steps.reduce((sum, step) => sum + (step.complete ? step.weight : 0), 0);

  return {
    percent,
    maxReachablePercent: 100,
    steps,
  };
}

export function accountOnboardingPercent(account: Pick<SandboxAccount, "emailVerified" | "phoneVerified">): number {
  let percent = 10; // Account creation (10%) per profile model
  if (account.emailVerified) percent += 10;
  if (account.phoneVerified) percent += 10;
  return percent;
}

export type SampleDraftDocument = {
  id: string;
  agency: Agency;
  title: string;
  shortLabel: string;
  requirement: string;
  fixtureNote: string;
};

export type SampleDraftDocumentsCatalog = Record<Agency, readonly SampleDraftDocument[]>;

export type SubmittedSampleDocumentSnapshot = {
  id: string;
  title: string;
  requirement: string;
  unrecoverable?: boolean;
};

export const sampleDraftDocumentCatalog = {
  harbor: [
    {
      id: "harbor-sample-lease",
      agency: "harbor",
      title: "Sample Lease Agreement — Harbor Commons Apt 4B",
      shortLabel: "Sample Lease Agreement",
      requirement: "Sample residential lease or tenancy confirmation",
      fixtureNote: "Synthetic fixture PDF · 2 sample pages · no real address",
    },
    {
      id: "harbor-sample-income",
      agency: "harbor",
      title: "Synthetic 30-Day Income Summary — Household A",
      shortLabel: "Synthetic Income Summary",
      requirement: "Synthetic household income summary for the prior 30 days",
      fixtureNote: "Synthetic fixture statement · no real wages or SSN",
    },
    {
      id: "harbor-sample-ledger",
      agency: "harbor",
      title: "Sample Past-Due Rent Ledger — Harbor Oak Properties",
      shortLabel: "Sample Rent Ledger",
      requirement: "Past-due rent ledger or landlord balance statement (demo)",
      fixtureNote: "Synthetic fixture ledger · demo arrears record",
    },
  ],
  cedar: [
    {
      id: "cedar-sample-lease",
      agency: "cedar",
      title: "Sample Lease Agreement — Cedar Commons Unit 2A",
      shortLabel: "Sample Cedar Lease",
      requirement: "Sample lease agreement within Cedar City limits",
      fixtureNote: "Synthetic fixture PDF · Cedar City demo unit",
    },
    {
      id: "cedar-sample-income",
      agency: "cedar",
      title: "Synthetic Income & Benefit Notice — Cedar City",
      shortLabel: "Synthetic Income Notice",
      requirement: "Synthetic income verification or benefit notice",
      fixtureNote: "Synthetic fixture notice · no real personal records",
    },
    {
      id: "cedar-sample-notice",
      agency: "cedar",
      title: "Sample Written Past-Due Rent Notice — Cedar Commons",
      shortLabel: "Sample Past-Due Notice",
      requirement: "Written past-due rent notice (demo)",
      fixtureNote: "Synthetic fixture notice · demo balance statement",
    },
  ],
  oakridge: [
    {
      id: "oakridge-sample-lease",
      agency: "oakridge",
      title: "Sample Signed Lease — Oakridge Metro Unit 7",
      shortLabel: "Sample Oakridge Lease",
      requirement: "Sample signed lease or residency confirmation",
      fixtureNote: "Synthetic fixture PDF · demo residency record",
    },
    {
      id: "oakridge-sample-income",
      agency: "oakridge",
      title: "Synthetic Pay Stubs & Income Declaration — Oakridge",
      shortLabel: "Synthetic Pay Stubs",
      requirement: "Synthetic pay stubs or household income declaration",
      fixtureNote: "Synthetic fixture summary · no real employer data",
    },
    {
      id: "oakridge-sample-ledger",
      agency: "oakridge",
      title: "Sample Landlord Contact & Arrears Breakdown — Oakridge",
      shortLabel: "Sample Arrears Breakdown",
      requirement: "Sample landlord contact and rent arrears breakdown",
      fixtureNote: "Synthetic fixture statement · demo contact only",
    },
  ],
} as const satisfies SampleDraftDocumentsCatalog;

export type SampleDraftDocumentId =
  (typeof sampleDraftDocumentCatalog)[Agency][number]["id"];

export function listSampleDraftDocuments(
  agency: Agency,
  catalog: SampleDraftDocumentsCatalog = sampleDraftDocumentCatalog
): readonly SampleDraftDocument[] {
  return catalog[agency];
}

export function getSampleDraftDocument(
  agency: Agency,
  id: unknown,
  catalog: SampleDraftDocumentsCatalog = sampleDraftDocumentCatalog
): SampleDraftDocument | undefined {
  if (typeof id !== "string") return undefined;
  return catalog[agency].find((item) => item.id === id);
}

export function isSampleDraftDocumentForAgency(
  agency: Agency,
  id: unknown,
  catalog: SampleDraftDocumentsCatalog = sampleDraftDocumentCatalog
): id is SampleDraftDocumentId {
  return Boolean(getSampleDraftDocument(agency, id, catalog));
}

export function normalizeSampleDraftDocuments(
  agency: Agency,
  ids: unknown,
  catalog: SampleDraftDocumentsCatalog = sampleDraftDocumentCatalog
): SampleDraftDocumentId[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const ordered: SampleDraftDocumentId[] = [];
  for (const item of ids) {
    if (
      typeof item === "string" &&
      !seen.has(item) &&
      isSampleDraftDocumentForAgency(agency, item, catalog)
    ) {
      seen.add(item);
      ordered.push(item);
    }
  }
  return ordered;
}

export function parseStoredSampleDraftDocuments(
  agency: Agency,
  raw: string | null | undefined,
  catalog: SampleDraftDocumentsCatalog = sampleDraftDocumentCatalog
): SampleDraftDocumentId[] {
  if (typeof raw !== "string" || raw.trim() === "") return [];
  try {
    return normalizeSampleDraftDocuments(agency, JSON.parse(raw), catalog);
  } catch {
    return [];
  }
}

export function buildSubmittedDocumentSnapshot(
  agency: Agency,
  ids: readonly string[],
  catalog: SampleDraftDocumentsCatalog = sampleDraftDocumentCatalog
): SubmittedSampleDocumentSnapshot[] {
  const seen = new Set<string>();
  const snapshot: SubmittedSampleDocumentSnapshot[] = [];
  for (const docId of ids) {
    if (seen.has(docId)) continue;
    seen.add(docId);
    const doc = getSampleDraftDocument(agency, docId, catalog);
    if (doc) {
      snapshot.push({
        id: doc.id,
        title: doc.title,
        requirement: doc.requirement,
      });
    }
  }
  return snapshot;
}

export function parseSubmittedDocumentSnapshot(
  raw: string | null | undefined
): SubmittedSampleDocumentSnapshot[] | null {
  if (raw === null || raw === undefined) return null;
  if (raw.trim() === "") return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const snapshot: SubmittedSampleDocumentSnapshot[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        item.id !== "" &&
        !seen.has(item.id) &&
        typeof item.title === "string" &&
        typeof item.requirement === "string"
      ) {
        seen.add(item.id);
        snapshot.push({
          id: item.id,
          title: item.title,
          requirement: item.requirement,
          ...(item.unrecoverable === true ? { unrecoverable: true } : {}),
        });
      }
    }
    return snapshot;
  } catch {
    return [];
  }
}

export function resolveDisplaySampleDocuments(
  draft: {
    agency: Agency;
    status: "draft" | "submitted";
    attachedDocuments: readonly string[];
    submittedDocuments?: readonly SubmittedSampleDocumentSnapshot[] | null;
  },
  catalog: SampleDraftDocumentsCatalog = sampleDraftDocumentCatalog
): SubmittedSampleDocumentSnapshot[] {
  if (draft.status === "submitted" && Array.isArray(draft.submittedDocuments)) {
    return [...draft.submittedDocuments];
  }
  return buildSubmittedDocumentSnapshot(draft.agency, draft.attachedDocuments, catalog);
}

export const landlordRequestStatuses = [
  "pending",
  "confirmed",
  "discrepancy",
  "withdrawn",
] as const;
export type LandlordRequestStatus = (typeof landlordRequestStatuses)[number];
export type LandlordRequestDecision = "confirmed" | "discrepancy";

export function isLandlordRequestDecision(value: unknown): value is LandlordRequestDecision {
  return value === "confirmed" || value === "discrepancy";
}

export const landlordResponseNotePresets = {
  none: {
    label: "No additional synthetic note",
    allowedDecisions: ["confirmed", "discrepancy"] as readonly LandlordRequestDecision[],
  },
  "confirmed-ledger-match": {
    label: "Past-due rent balance and unit lease details match landlord sample ledger",
    allowedDecisions: ["confirmed"] as readonly LandlordRequestDecision[],
  },
  "discrepancy-arrears": {
    label: "Flagged discrepancy: sample past-due rent balance differs from landlord ledger",
    allowedDecisions: ["discrepancy"] as readonly LandlordRequestDecision[],
  },
  "discrepancy-lease": {
    label: "Flagged discrepancy: sample lease duration or property preset needs clarification",
    allowedDecisions: ["discrepancy"] as readonly LandlordRequestDecision[],
  },
} as const;

export type LandlordResponseNotePresetId = keyof typeof landlordResponseNotePresets;

export function isLandlordResponseNotePreset(value: unknown): value is LandlordResponseNotePresetId {
  return typeof value === "string" && Object.hasOwn(landlordResponseNotePresets, value);
}

export function isCompatibleLandlordDecisionNote(
  decision: LandlordRequestDecision,
  notePreset: LandlordResponseNotePresetId
): boolean {
  return landlordResponseNotePresets[notePreset].allowedDecisions.includes(decision);
}

export function listCompatibleLandlordNoteOptions(decision: LandlordRequestDecision): Array<{
  id: LandlordResponseNotePresetId;
  label: string;
}> {
  return (Object.keys(landlordResponseNotePresets) as LandlordResponseNotePresetId[])
    .filter((id) => isCompatibleLandlordDecisionNote(decision, id))
    .map((id) => ({
      id,
      label: landlordResponseNotePresets[id].label,
    }));
}
