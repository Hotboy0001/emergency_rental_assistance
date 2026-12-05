import { ProtectedWorkspaceView } from "@/features/accounts/workspace-views";

export const dynamic = "force-dynamic";

export default async function ApplicantWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  return <ProtectedWorkspaceView role="applicant" notice={notice} />;
}
