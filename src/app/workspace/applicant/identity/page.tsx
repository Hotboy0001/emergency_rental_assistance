import { ApplicantIdentityView } from "@/features/accounts/applicant-identity-view";

export const dynamic = "force-dynamic";

export default async function ApplicantIdentityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  const proofbenchNotice = typeof params.proofbench === "string" ? params.proofbench : undefined;
  return <ApplicantIdentityView notice={notice} proofbenchNotice={proofbenchNotice} />;
}
