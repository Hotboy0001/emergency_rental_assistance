import postgres from "postgres";
import { supabasePoolerCa } from "@/lib/supabase-pooler-ca";

let client: ReturnType<typeof postgres> | undefined;

// Keep the pilot verification database independent of the existing demo snapshots.
export function hostedDatabase() {
  const url = process.env.HB_HOSTED_PROOFBENCH_DATABASE_URL;
  if (!url) throw new Error("Hosted verification database unavailable");
  return client ??= postgres(url, {
    max: 2, prepare: false, connect_timeout: 8, idle_timeout: 15,
    ssl: { ca: supabasePoolerCa, rejectUnauthorized: true },
  });
}

export async function isHostedVerificationReviewer(userId: string) {
  const sql = hostedDatabase();
  const [reviewer] = await sql`select 1 from proofbench_sandbox.reviewers where user_id = ${userId}::uuid`;
  return Boolean(reviewer);
}
