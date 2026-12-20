export const agencies = {
  harbor: { name: "Harbor County", maxMonths: 6, reasons: ["lost-income", "unexpected-expense"], requiresVerifiedPhone: false },
  cedar: { name: "Cedar City", maxMonths: 3, reasons: ["lost-income"], requiresVerifiedPhone: false },
  oakridge: { name: "Oakridge County", maxMonths: 4, reasons: ["lost-income", "unexpected-expense"], requiresVerifiedPhone: true },
} as const;

export type Agency = keyof typeof agencies;

export const incomeBands = ["under-2000", "2000-3500", "3501-5000", "over-5000"] as const;
export type IncomeBand = (typeof incomeBands)[number];

export const applicantPresets = ["avery-morgan", "jordan-lee", "taylor-chen"] as const;
export type ApplicantPreset = (typeof applicantPresets)[number];

export const landlordPresets = ["pine-crest", "harbor-oak", "cedar-commons"] as const;
export type LandlordPreset = (typeof landlordPresets)[number];

export type DraftStatus = "draft" | "submitted";

export type DraftInput = {
  months: number | null;
  reason: string | null;
  householdSize?: number | null;
  incomeBand?: IncomeBand | null;
  rentArrears?: number | null;
  applicantPreset?: ApplicantPreset | null;
  landlordPreset?: LandlordPreset | null;
  declaration?: boolean;
};

export type Draft = {
  id: string;
  revision: number;
  months: number | null;
  reason: string | null;
  householdSize: number | null;
  incomeBand: IncomeBand | null;
  rentArrears: number | null;
  applicantPreset: ApplicantPreset | null;
  landlordPreset: LandlordPreset | null;
  declaration: boolean;
  status: DraftStatus;
  confirmationCode: string | null;
  submittedAt: string | null;
};

export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && uuidPattern.test(value);
}

export function isAgency(value: unknown): value is Agency {
  return typeof value === "string" && Object.hasOwn(agencies, value);
}

function isEnumValue<T extends readonly string[]>(list: T, value: unknown): value is T[number] {
  return typeof value === "string" && list.some((item) => item === value);
}

export function parseDraft(agency: Agency, months: unknown, reason: unknown): DraftInput | null {
  const policy = agencies[agency];
  if (typeof months !== "string" || typeof reason !== "string") return null;
  if (months !== "" && (!/^[1-9]$/.test(months) || Number(months) > policy.maxMonths)) return null;
  if (reason !== "" && !policy.reasons.some((option) => option === reason)) return null;
  return { months: months === "" ? null : Number(months), reason: reason || null };
}

export function parseExtendedDraft(
  agency: Agency,
  fields: {
    months: unknown;
    reason: unknown;
    householdSize: unknown;
    incomeBand: unknown;
    rentArrears: unknown;
    applicantPreset: unknown;
    landlordPreset: unknown;
    declaration: unknown;
  }
): DraftInput | null {
  const base = parseDraft(agency, fields.months, fields.reason);
  if (!base) return null;

  const { householdSize, incomeBand, rentArrears, applicantPreset, landlordPreset, declaration } = fields;

  if (typeof householdSize !== "string") return null;
  if (householdSize !== "" && !/^[1-8]$/.test(householdSize)) return null;

  if (typeof incomeBand !== "string") return null;
  if (incomeBand !== "" && !isEnumValue(incomeBands, incomeBand)) return null;

  if (typeof rentArrears !== "string") return null;
  const trimmedArrears = rentArrears.trim();
  if (trimmedArrears !== "") {
    if (!/^\d{1,5}$/.test(trimmedArrears)) return null;
    const numericArrears = Number(trimmedArrears);
    if (numericArrears < 0 || numericArrears > 25000) return null;
  }

  if (typeof applicantPreset !== "string") return null;
  if (applicantPreset !== "" && !isEnumValue(applicantPresets, applicantPreset)) return null;

  if (typeof landlordPreset !== "string") return null;
  if (landlordPreset !== "" && !isEnumValue(landlordPresets, landlordPreset)) return null;

  const declared = declaration === "on" || declaration === "true" || declaration === true;

  return {
    ...base,
    householdSize: householdSize === "" ? null : Number(householdSize),
    incomeBand: incomeBand === "" ? null : incomeBand,
    rentArrears: trimmedArrears === "" ? null : Number(trimmedArrears),
    applicantPreset: applicantPreset === "" ? null : applicantPreset,
    landlordPreset: landlordPreset === "" ? null : landlordPreset,
    declaration: declared,
  };
}

export function isDraftComplete(draft: DraftInput): boolean {
  return (
    draft.months !== null &&
    draft.reason !== null &&
    draft.householdSize !== null &&
    draft.householdSize !== undefined &&
    draft.incomeBand !== null &&
    draft.incomeBand !== undefined &&
    draft.rentArrears !== null &&
    draft.rentArrears !== undefined &&
    draft.rentArrears > 0 &&
    draft.applicantPreset !== null &&
    draft.applicantPreset !== undefined &&
    draft.landlordPreset !== null &&
    draft.landlordPreset !== undefined &&
    draft.declaration === true
  );
}

export type DraftStepStatus = {
  id: "programme" | "household" | "rental" | "presets" | "review";
  done: boolean;
};

export function draftCompletion(draft: Draft | undefined): {
  percent: number;
  steps: DraftStepStatus[];
} {
  const programmeDone = true;
  const householdDone = Boolean(draft?.householdSize && draft?.incomeBand);
  const rentalDone = Boolean(draft?.months && draft?.reason && draft?.rentArrears && draft.rentArrears > 0);
  const presetsDone = Boolean(draft?.applicantPreset && draft?.landlordPreset);
  const reviewDone = Boolean(draft?.declaration && draft?.status === "submitted");

  let percent = 15; // programme selected via active sandbox session
  if (draft?.householdSize) percent += 10;
  if (draft?.incomeBand) percent += 10;
  if (draft?.months) percent += 10;
  if (draft?.rentArrears && draft.rentArrears > 0) percent += 10;
  if (draft?.reason) percent += 10;
  if (draft?.applicantPreset) percent += 10;
  if (draft?.landlordPreset) percent += 10;
  if (draft?.declaration) percent += 5;
  if (draft?.status === "submitted") percent = 100;

  return {
    percent,
    steps: [
      { id: "programme", done: programmeDone },
      { id: "household", done: householdDone },
      { id: "rental", done: rentalDone },
      { id: "presets", done: presetsDone },
      { id: "review", done: reviewDone },
    ],
  };
}
