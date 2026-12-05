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

export function accountOnboardingPercent(account: Pick<SandboxAccount, "emailVerified" | "phoneVerified">): number {
  let percent = 10; // Account creation (10%) per profile model
  if (account.emailVerified) percent += 10;
  if (account.phoneVerified) percent += 10;
  return percent;
}
