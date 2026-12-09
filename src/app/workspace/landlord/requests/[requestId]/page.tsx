import { LandlordRequestDetailView } from "@/features/accounts/landlord-requests-view";

export const dynamic = "force-dynamic";

export default async function LandlordRequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ requestId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { requestId } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : undefined;
  return <LandlordRequestDetailView requestId={requestId} notice={notice} />;
}
