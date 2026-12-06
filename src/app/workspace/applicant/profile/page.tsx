import { ApplicantProfileView } from "@/features/accounts/applicant-profile-view";

export const dynamic = "force-dynamic";

export default async function ApplicantProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  return <ApplicantProfileView notice={notice} />;
}
