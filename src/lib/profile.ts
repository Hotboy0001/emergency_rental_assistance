export const profileTasks = [
  ["Account creation",10],["Email verification",10],["Phone verification",10],
  ["Personal information",15],["Residential address",10],["Profile setup",5],
  ["Identity document verification",20],["Identity ownership verification",20],
] as const;
export type VerificationState = "Complete" | "Incomplete" | "Pending" | "Unsuccessful" | "Manual review";
export const sampleProfile: readonly VerificationState[] = ["Complete","Complete","Complete","Complete","Complete","Complete","Incomplete","Incomplete"];
export function completion(states: readonly VerificationState[]) {
  return profileTasks.reduce((total, [, weight], index) => total + (states[index] === "Complete" ? weight : 0), 0);
}