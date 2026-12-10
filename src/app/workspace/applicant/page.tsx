import { ProtectedWorkspaceView } from "@/features/accounts/workspace-views";
import { getSupportedDraftProgramId } from "@/lib/programs";

export const dynamic = "force-dynamic";

export default async function ApplicantWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  const requestedProgram = getSupportedDraftProgramId(params.program ?? params.agency);
  return (
    <ProtectedWorkspaceView
      role="applicant"
      notice={notice}
      requestedProgram={requestedProgram}
    />
  );
}
