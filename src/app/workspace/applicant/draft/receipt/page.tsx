import { ApplicantDraftReceiptView } from "@/features/accounts/applicant-draft-receipt-view";

export const dynamic = "force-dynamic";

export default async function ApplicantDraftReceiptPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const id = typeof params.id === "string" ? params.id : undefined;
  const notice = typeof params.notice === "string" ? params.notice : undefined;
  return <ApplicantDraftReceiptView requestedId={id} notice={notice} />;
}
