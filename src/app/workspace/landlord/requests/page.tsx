import { LandlordRequestsListView } from "@/features/accounts/landlord-requests-view";

export const dynamic = "force-dynamic";

export default async function LandlordRequestsPage() {
  return <LandlordRequestsListView />;
}
