import { ApplicantDraftView } from "@/features/accounts/applicant-draft-view";

export const dynamic = "force-dynamic";

export default async function ApplicantDraftPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  const agency = typeof params.agency === "string" ? params.agency : undefined;
  return <ApplicantDraftView notice={notice} agency={agency} />;
}
