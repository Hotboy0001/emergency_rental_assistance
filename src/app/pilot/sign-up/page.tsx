import { PilotEntryView } from "@/features/pilot/entry-view";

export const dynamic = "force-dynamic";

export default async function PilotSignUpPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  return <PilotEntryView signUp notice={notice} />;
}
