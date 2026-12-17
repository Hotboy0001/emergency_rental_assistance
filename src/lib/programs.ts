export type HardshipReason = "lost-income" | "unexpected-expense";
export type ScreeningHardship = HardshipReason | "housing-cost-increase" | "none";
export type AvailabilityStatus = "open" | "limited" | "waitlist" | "closed";

export type FictionalProgram = {
  id: "harbor" | "cedar" | "oakridge" | "mesa" | "bayview";
  name: string;
  agencyName: string;
  stateCode: string;
  stateName: string;
  county: string;
  zipCodes: readonly string[];
  status: AvailabilityStatus;
  availabilityLabel: string;
  maxMonths: number;
  reasons: readonly HardshipReason[];
  baseMonthlyIncomeLimit: number;
  perMemberIncomeIncrement: number;
  maxAwardCap: number | null;
  maxAwardSummary: string;
  deadlineSummary: string;
  draftSupported: boolean;
  summary: string;
  eligibilitySummary: string;
  requiredDocuments: readonly string[];
};

export const hardshipLabels: Record<ScreeningHardship, string> = {
  "lost-income": "Loss of household income or reduced work hours",
  "unexpected-expense": "Unexpected essential household expense",
  "housing-cost-increase": "Housing or utility cost increase (not covered by all agencies)",
  none: "No qualifying rental hardship reported",
};

export const fictionalPrograms: readonly FictionalProgram[] = [
  {
    id: "harbor",
    name: "Harbor County Rental Stability Program",
    agencyName: "Harbor County Housing Office (Fictional)",
    stateCode: "WA",
    stateName: "Washington",
    county: "Harbor County",
    zipCodes: ["98520", "98532", "98541"],
    status: "open",
    availabilityLabel: "Open — Accepting sample drafts",
    maxMonths: 6,
    reasons: ["lost-income", "unexpected-expense"],
    baseMonthlyIncomeLimit: 4600,
    perMemberIncomeIncrement: 650,
    maxAwardCap: 9000,
    maxAwardSummary: "Up to 6 months of past-due rent (demo cap $9,000)",
    deadlineSummary: "Rolling synthetic intake (demo)",
    draftSupported: true,
    summary:
      "Fictional countywide rental assistance programme illustrating multi-month arrears coverage and broad hardship eligibility.",
    eligibilitySummary:
      "Renter households in Harbor County (WA) at or below fictional 80% area median income experiencing lost income or unexpected expenses.",
    requiredDocuments: [
      "Sample residential lease or tenancy confirmation",
      "Synthetic household income summary for the prior 30 days",
      "Past-due rent ledger or landlord balance statement (demo)",
    ],
  },
  {
    id: "cedar",
    name: "Cedar City Housing Relief Fund",
    agencyName: "Cedar City Community Development (Fictional)",
    stateCode: "UT",
    stateName: "Utah",
    county: "Cedar County",
    zipCodes: ["84720", "84721"],
    status: "limited",
    availabilityLabel: "Limited funding — Priority review",
    maxMonths: 3,
    reasons: ["lost-income"],
    baseMonthlyIncomeLimit: 3100,
    perMemberIncomeIncrement: 450,
    maxAwardCap: 4500,
    maxAwardSummary: "Up to 3 months of past-due rent (demo cap $4,500)",
    deadlineSummary: "Priority window closes end of month (demo)",
    draftSupported: true,
    summary:
      "Fictional municipal relief fund with stricter income limits, a 3-month cap, and income-loss-only hardship criteria.",
    eligibilitySummary:
      "Renter households in Cedar County (UT) at or below fictional 50% area median income with documented loss of income.",
    requiredDocuments: [
      "Sample lease agreement within Cedar City limits",
      "Synthetic income verification or benefit notice",
      "Written past-due rent notice (demo)",
    ],
  },
  {
    id: "oakridge",
    name: "Oakridge Metro Tenant Assistance",
    agencyName: "Oakridge County Human Services (Fictional)",
    stateCode: "OH",
    stateName: "Ohio",
    county: "Oakridge County",
    zipCodes: ["43017", "43081", "43215"],
    status: "open",
    availabilityLabel: "Open — Accepting sample drafts",
    maxMonths: 4,
    reasons: ["lost-income", "unexpected-expense"],
    baseMonthlyIncomeLimit: 3800,
    perMemberIncomeIncrement: 550,
    maxAwardCap: 6000,
    maxAwardSummary: "Up to 4 months of past-due rent (demo cap $6,000)",
    deadlineSummary: "Rolling synthetic intake (demo)",
    draftSupported: true,
    summary:
      "Fictional metropolitan county programme demonstrating mid-tier income limits and landlord coordination workflows.",
    eligibilitySummary:
      "Renter households in Oakridge County (OH) at or below fictional 65% area median income with past-due rent due to lost income or unexpected expenses.",
    requiredDocuments: [
      "Sample signed lease or residency confirmation",
      "Synthetic pay stubs or household income declaration",
      "Sample landlord contact and rent arrears breakdown",
    ],
  },
  {
    id: "mesa",
    name: "Mesa Verde Regional Rent Bridge",
    agencyName: "Mesa Verde Housing Authority (Fictional)",
    stateCode: "AZ",
    stateName: "Arizona",
    county: "Mesa Verde County",
    zipCodes: ["85001", "85004"],
    status: "waitlist",
    availabilityLabel: "Waitlist — Sample intake paused",
    maxMonths: 3,
    reasons: ["lost-income"],
    baseMonthlyIncomeLimit: 3500,
    perMemberIncomeIncrement: 500,
    maxAwardCap: null,
    maxAwardSummary: "Up to 3 months of past-due rent (demo waitlist)",
    deadlineSummary: "Waitlist reopening schedule unannounced (demo)",
    draftSupported: false,
    summary:
      "Fictional regional programme showing how HousingBridge displays waitlist status when new sample intake is paused.",
    eligibilitySummary:
      "Renter households in Mesa Verde County (AZ) at or below fictional 60% area median income experiencing income loss.",
    requiredDocuments: [
      "Sample lease and occupancy confirmation",
      "Synthetic 30-day income summary",
    ],
  },
  {
    id: "bayview",
    name: "Bayview Municipal Eviction Prevention",
    agencyName: "Bayview City Housing Dept. (Fictional)",
    stateCode: "WA",
    stateName: "Washington",
    county: "Bayview County",
    zipCodes: ["98101", "98104"],
    status: "closed",
    availabilityLabel: "Closed — Funding cycle complete (demo)",
    maxMonths: 2,
    reasons: ["lost-income"],
    baseMonthlyIncomeLimit: 3200,
    perMemberIncomeIncrement: 450,
    maxAwardCap: null,
    maxAwardSummary: "Up to 2 months (demo cycle closed)",
    deadlineSummary: "Closed for current demonstration cycle",
    draftSupported: false,
    summary:
      "Fictional municipal programme demonstrating closed-cycle status alongside an active neighbouring county programme in the same state.",
    eligibilitySummary:
      "Previously served Bayview County (WA) renter households at or below fictional 50% area median income.",
    requiredDocuments: [
      "Sample eviction notice or rent demand",
      "Synthetic household income summary",
    ],
  },
] as const;

export type ProgramId = FictionalProgram["id"];
export type SupportedDraftProgramId = "harbor" | "cedar" | "oakridge";

export const shortProgramSelectLabels: Record<ProgramId, string> = {
  harbor: "Harbor Stability Program (WA)",
  cedar: "Cedar City Relief Fund (UT)",
  oakridge: "Oakridge Tenant Assist. (OH)",
  mesa: "Mesa Verde Rent Bridge (AZ)",
  bayview: "Bayview Eviction Prev. (WA)",
};

export function getProgramById(id: string | null | undefined): FictionalProgram | undefined {
  if (!id) return undefined;
  return fictionalPrograms.find((program) => program.id === id);
}

/** Validates an allowlisted query or form programme slug that supports protected drafts. */
export function getSupportedDraftProgramId(
  value: unknown
): SupportedDraftProgramId | undefined {
  if (typeof value !== "string") return undefined;
  const program = getProgramById(value);
  if (
    !program ||
    !program.draftSupported ||
    (program.id !== "harbor" && program.id !== "cedar" && program.id !== "oakridge")
  ) {
    return undefined;
  }
  return program.id;
}

export function getStates(): { code: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const program of fictionalPrograms) {
    if (!seen.has(program.stateCode)) {
      seen.set(program.stateCode, program.stateName);
    }
  }
  return Array.from(seen.entries())
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getCounties(stateCode?: string): string[] {
  const set = new Set<string>();
  for (const program of fictionalPrograms) {
    if (!stateCode || program.stateCode === stateCode) {
      set.add(program.county);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function validateZipInput(rawZip: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = rawZip.trim();
  if (normalized === "") {
    return { valid: true, normalized: "" };
  }
  if (!/^\d{5}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Enter a valid 5-digit U.S. ZIP code (for example, 98520) or leave it blank.",
    };
  }
  return { valid: true, normalized };
}

export type ProgramFilterCriteria = {
  state?: string;
  county?: string;
  zip?: string;
};

export function filterPrograms(criteria: ProgramFilterCriteria): {
  programs: FictionalProgram[];
  zipError?: string;
} {
  const state = (criteria.state ?? "").trim().toUpperCase();
  const county = (criteria.county ?? "").trim();
  const zipCheck = validateZipInput(criteria.zip ?? "");

  if (!zipCheck.valid) {
    return { programs: [], zipError: zipCheck.error };
  }

  const programs = fictionalPrograms.filter((program) => {
    if (state && program.stateCode !== state) return false;
    if (county && program.county !== county) return false;
    if (zipCheck.normalized && !program.zipCodes.includes(zipCheck.normalized)) return false;
    return true;
  });

  return { programs };
}

export function incomeLimitForHousehold(program: FictionalProgram, householdSize: number): number {
  const boundedSize = Math.max(1, Math.min(12, Math.trunc(householdSize)));
  return program.baseMonthlyIncomeLimit + (boundedSize - 1) * program.perMemberIncomeIncrement;
}

export type ScreeningInput = {
  jurisdiction: ProgramId | "other";
  householdSize: number;
  monthlyIncome: number;
  hardship: ScreeningHardship;
  monthsOwed: number;
  arrearsAmount: number;
};

export type ScreeningCheck = {
  id: "jurisdiction" | "income" | "hardship" | "expenses";
  label: string;
  passed: boolean;
  detail: string;
};

export type ScreeningOutcome = "likely-match" | "partial-match" | "ineligible";

export type ScreeningResult = {
  outcome: ScreeningOutcome;
  headline: string;
  summary: string;
  incomeLimit: number | null;
  capNotice: string | null;
  program?: FictionalProgram;
  checks: ScreeningCheck[];
  canStartDraft: boolean;
};

export function parseScreeningFormValues(raw: {
  householdSize: string;
  monthlyIncome: string;
  monthsOwed: string;
  arrearsAmount: string;
}):
  | {
      ok: true;
      householdSize: number;
      monthlyIncome: number;
      monthsOwed: number;
      arrearsAmount: number;
    }
  | { ok: false; error: string } {
  const sizeTrimmed = raw.householdSize.trim();
  const incomeTrimmed = raw.monthlyIncome.trim();
  const monthsTrimmed = raw.monthsOwed.trim();
  const arrearsTrimmed = raw.arrearsAmount.trim();

  const parsedSize = Number(sizeTrimmed);
  if (sizeTrimmed === "" || !Number.isInteger(parsedSize) || parsedSize < 1 || parsedSize > 12) {
    return { ok: false, error: "Enter a household size between 1 and 12." };
  }

  const parsedIncome = Number(incomeTrimmed);
  if (
    incomeTrimmed === "" ||
    !Number.isFinite(parsedIncome) ||
    parsedIncome < 0 ||
    parsedIncome > 50000
  ) {
    return {
      ok: false,
      error: "Enter a synthetic monthly household income between $0 and $50,000.",
    };
  }

  const parsedMonths = Number(monthsTrimmed);
  if (
    monthsTrimmed === "" ||
    !Number.isInteger(parsedMonths) ||
    parsedMonths < 0 ||
    parsedMonths > 12
  ) {
    return { ok: false, error: "Enter months of past-due rent between 0 and 12." };
  }

  const parsedArrears = Number(arrearsTrimmed);
  if (
    arrearsTrimmed === "" ||
    !Number.isFinite(parsedArrears) ||
    parsedArrears < 0 ||
    parsedArrears > 50000
  ) {
    return {
      ok: false,
      error: "Enter an estimated past-due rent balance between $0 and $50,000.",
    };
  }

  return {
    ok: true,
    householdSize: parsedSize,
    monthlyIncome: parsedIncome,
    monthsOwed: parsedMonths,
    arrearsAmount: parsedArrears,
  };
}

export function evaluateEligibility(input: ScreeningInput): ScreeningResult {
  const program = input.jurisdiction === "other" ? undefined : getProgramById(input.jurisdiction);
  if (!program) {
    return {
      outcome: "ineligible",
      headline: "No matching fictional programme in selected jurisdiction (Demo)",
      summary:
        "This prototype only models a small set of fictional agencies. Real local programmes are operated independently by state, county, tribal, or municipal agencies.",
      incomeLimit: null,
      capNotice: null,
      checks: [
        {
          id: "jurisdiction",
          label: "Residential jurisdiction",
          passed: false,
          detail: "The selected location is outside the fictional service areas configured in this prototype.",
        },
      ],
      canStartDraft: false,
    };
  }

  const incomeLimit = incomeLimitForHousehold(program, input.householdSize);
  const jurisdictionOpen = program.status === "open" || program.status === "limited";
  const incomePassed = input.monthlyIncome <= incomeLimit;
  const hardshipPassed = program.reasons.some((reason) => reason === input.hardship);
  const hasArrears = input.monthsOwed >= 1 && input.arrearsAmount > 0;
  const withinMonthCap = hasArrears && input.monthsOwed <= program.maxMonths;
  const exceedsAwardCap =
    program.maxAwardCap !== null && input.arrearsAmount > program.maxAwardCap;
  const capNotice =
    exceedsAwardCap && program.maxAwardCap !== null
      ? `Your $${input.arrearsAmount.toLocaleString("en-US")} sample balance exceeds ${program.name}'s advertised $${program.maxAwardCap.toLocaleString("en-US")} demo award cap. Sample assistance under this fictional policy would be capped at $${program.maxAwardCap.toLocaleString("en-US")}.`
      : null;

  const expenseBaseDetail = !hasArrears
    ? "This demonstration requires at least 1 month and a positive past-due rent balance."
    : withinMonthCap
      ? `${input.monthsOwed} month(s) and $${input.arrearsAmount.toLocaleString("en-US")} arrears fall within the ${program.maxMonths}-month fictional cap.`
      : `${input.monthsOwed} month(s) exceeds the ${program.maxMonths}-month fictional cap; only up to ${program.maxMonths} months could be considered in a sample draft.`;

  const checks: ScreeningCheck[] = [
    {
      id: "jurisdiction",
      label: "Residential jurisdiction and intake status",
      passed: jurisdictionOpen,
      detail: jurisdictionOpen
        ? `${program.county}, ${program.stateCode} is active in this demo (${program.availabilityLabel}).`
        : `${program.name} currently lists status "${program.availabilityLabel}" and is not accepting new sample drafts.`,
    },
    {
      id: "income",
      label: "Household size and monthly income",
      passed: incomePassed,
      detail: incomePassed
        ? `$${input.monthlyIncome.toLocaleString("en-US")}/mo is within the fictional $${incomeLimit.toLocaleString("en-US")}/mo limit for a household of ${input.householdSize}.`
        : `$${input.monthlyIncome.toLocaleString("en-US")}/mo exceeds the fictional $${incomeLimit.toLocaleString("en-US")}/mo limit for a household of ${input.householdSize}.`,
    },
    {
      id: "hardship",
      label: "Rental hardship policy",
      passed: hardshipPassed,
      detail: hardshipPassed
        ? `"${hardshipLabels[input.hardship]}" is accepted by ${program.name}.`
        : `${program.name} only accepts: ${program.reasons.map((r) => hardshipLabels[r]).join(" or ")}.`,
    },
    {
      id: "expenses",
      label: "Outstanding rental expenses",
      passed: withinMonthCap,
      detail: capNotice ? `${expenseBaseDetail} ${capNotice}` : expenseBaseDetail,
    },
  ];

  const allCorePassed = jurisdictionOpen && incomePassed && hardshipPassed && withinMonthCap;
  const partialCapOnly = jurisdictionOpen && incomePassed && hardshipPassed && hasArrears && !withinMonthCap;

  if (allCorePassed) {
    return {
      outcome: "likely-match",
      headline: `Preliminary demonstration match: ${program.name}`,
      summary:
        "Your sample inputs align with this fictional agency's prototype policy. This is a demonstration result only and not an official government eligibility determination.",
      incomeLimit,
      capNotice,
      program,
      checks,
      canStartDraft: program.draftSupported,
    };
  }

  if (partialCapOnly) {
    return {
      outcome: "partial-match",
      headline: `Partial demonstration match (cap applies): ${program.name}`,
      summary:
        `Your sample household meets the fictional jurisdiction, income, and hardship rules, though ${input.monthsOwed} months exceeds the ${program.maxMonths}-month sample cap.`,
      incomeLimit,
      capNotice,
      program,
      checks,
      canStartDraft: program.draftSupported,
    };
  }

  return {
    outcome: "ineligible",
    headline: `Does not meet sample policy criteria for ${program.name} (Demo)`,
    summary:
      "Based on the fictional policy rules below, this sample scenario would not qualify under this demonstration programme. Review other fictional programmes or adjust sample inputs to explore different policy thresholds.",
    incomeLimit,
    capNotice,
    program,
    checks,
    canStartDraft: false,
  };
}
