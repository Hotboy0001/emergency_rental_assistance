import { ApplicantDraftReviewView } from "@/features/accounts/applicant-draft-review-view";

export const dynamic = "force-dynamic";

export default async function ApplicantDraftReviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  return <ApplicantDraftReviewView notice={notice} />;
}
