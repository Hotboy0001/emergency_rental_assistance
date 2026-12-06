export const accountCookie = "hb_account_session";
export const accountSessionLifetime = 60 * 60 * 24; // 24 hours
export const accountReturnKeyLifetime = 60 * 60 * 24 * 7; // 7 days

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
  personalPreset: ApplicantPersonalPresetId | null;
  locationPreset: ApplicantLocationPresetId | null;
  setupPreset: ApplicantSetupPresetId | null;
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
  status: "Complete" | "Incomplete" | "Future step";
  future: boolean;
};

export type ApplicantProfileProgress = {
  percent: number;
  maxReachablePercent: number;
  steps: ApplicantProfileStep[];
};

export function calculateApplicantProfileProgress(
  account: Pick<SandboxAccount, "emailVerified" | "phoneVerified">,
  profile: Pick<ApplicantProfileState, "personalPreset" | "locationPreset" | "setupPreset">
): ApplicantProfileProgress {
  const steps: ApplicantProfileStep[] = [
    {
      key: "accountCreation",
      label: "Account creation",
      weight: applicantProfileWeights.accountCreation,
      status: "Complete",
      future: false,
    },
    {
      key: "emailVerification",
      label: "Email verification",
      weight: applicantProfileWeights.emailVerification,
      status: account.emailVerified ? "Complete" : "Incomplete",
      future: false,
    },
    {
      key: "phoneVerification",
      label: "Phone verification",
      weight: applicantProfileWeights.phoneVerification,
      status: account.phoneVerified ? "Complete" : "Incomplete",
      future: false,
    },
    {
      key: "personalInformation",
      label: "Personal information",
      weight: applicantProfileWeights.personalInformation,
      status: profile.personalPreset ? "Complete" : "Incomplete",
      future: false,
    },
    {
      key: "residentialAddress",
      label: "Residential address",
      weight: applicantProfileWeights.residentialAddress,
      status: profile.locationPreset ? "Complete" : "Incomplete",
      future: false,
    },
    {
      key: "profileSetup",
      label: "Profile setup",
      weight: applicantProfileWeights.profileSetup,
      status: profile.setupPreset ? "Complete" : "Incomplete",
      future: false,
    },
    {
      key: "identityDocumentVerification",
      label: "Identity document verification",
      weight: applicantProfileWeights.identityDocumentVerification,
      status: "Future step",
      future: true,
    },
    {
      key: "identityOwnershipVerification",
      label: "Identity ownership verification",
      weight: applicantProfileWeights.identityOwnershipVerification,
      status: "Future step",
      future: true,
    },
  ];

  const percent = steps.reduce(
    (sum, step) => sum + (!step.future && step.status === "Complete" ? step.weight : 0),
    0
  );

  return {
    percent,
    maxReachablePercent: 60,
    steps,
  };
}

export function accountOnboardingPercent(account: Pick<SandboxAccount, "emailVerified" | "phoneVerified">): number {
  let percent = 10; // Account creation (10%) per profile model
  if (account.emailVerified) percent += 10;
  if (account.phoneVerified) percent += 10;
  return percent;
}
