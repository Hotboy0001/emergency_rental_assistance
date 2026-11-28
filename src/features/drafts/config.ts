export const agencies = {
  harbor: { name: "Harbor County", maxMonths: 6, reasons: ["lost-income", "unexpected-expense"] },
  cedar: { name: "Cedar City", maxMonths: 3, reasons: ["lost-income"] },
} as const;

export type Agency = keyof typeof agencies;
export type DraftInput = { months: number | null; reason: string | null };
export type Draft = DraftInput & { id: string; revision: number };

export function isAgency(value: unknown): value is Agency {
  return typeof value === "string" && Object.hasOwn(agencies, value);
}

export function parseDraft(agency: Agency, months: unknown, reason: unknown): DraftInput | null {
  const policy = agencies[agency];
  if (typeof months !== "string" || typeof reason !== "string") return null;
  if (months !== "" && (!/^[1-9]$/.test(months) || Number(months) > policy.maxMonths)) return null;
  if (reason !== "" && !policy.reasons.some(option => option === reason)) return null;
  return { months: months === "" ? null : Number(months), reason: reason || null };
}
