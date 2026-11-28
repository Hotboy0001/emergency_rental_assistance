import { z } from "zod";

export const actorSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  role: z.enum(["applicant","landlord","caseworker","agency-admin","verification-officer","finance-officer","support-agent","auditor","platform-admin"]),
});

type Actor = z.infer<typeof actorSchema>;
type ApplicationScope = { tenantId: string; applicantId: string; landlordIds: readonly string[]; caseworkerIds: readonly string[] };

// Future server callers must derive the actor from a trusted session.
export function canViewApplication(actor: Actor, record: ApplicationScope) {
  if (actor.tenantId !== record.tenantId) return false;
  switch (actor.role) {
    case "applicant": return actor.userId === record.applicantId;
    case "landlord": return record.landlordIds.includes(actor.userId);
    case "caseworker": return record.caseworkerIds.includes(actor.userId);
    case "agency-admin": return true;
    default: return false;
  }
}

export interface ChallengeProvider {
  validate(response: string): Promise<boolean>;
}
export interface IdentityProvider {
  start(authorizedApplicantId: string): Promise<{ redirectUrl: string; sessionId: string }>;
  getResult(sessionId: string): Promise<"verified" | "pending" | "unsuccessful" | "manual-review">;
}
