import { headers } from "next/headers";
import { stagingDatabase } from "@/lib/staging-demo-store";

export async function isHostedProofbench() {
  return process.env.VERCEL === "1" && process.env.HB_STAGING_PUBLIC === "1" &&
    (await headers()).get("host") === "housingbridge-staging.vercel.app";
}

function database() {
  const sql = stagingDatabase();
  if (!sql) throw new Error("Proofbench sandbox storage is unavailable");
  return sql;
}

type Check = { id: string; status: "needs_review" | "approved" | "retry_required" };

export async function readHostedCheck(accountId: string) {
  const sql = database();
  const [check] = await sql<Check[]>`
    select id, status from proofbench_sandbox.checks where account_id = ${accountId}
  `;
  return check ?? null;
}

export async function submitHostedSample(accountId: string) {
  const sql = database();
  await sql`
    insert into proofbench_sandbox.checks (account_id) values (${accountId})
    on conflict (account_id) do update set id = gen_random_uuid(), status = 'needs_review',
      created_at = now(), reviewed_at = null, reviewed_by = null
    where proofbench_sandbox.checks.status = 'retry_required'
  `;
}

export async function isHostedReviewer(userId: string) {
  const sql = database();
  const [reviewer] = await sql`
    select 1 from proofbench_sandbox.reviewers where user_id = ${userId}::uuid
  `;
  return Boolean(reviewer);
}

export async function pendingHostedChecks() {
  const sql = database();
  return sql<{ id: string; account_id: string }[]>`
    select id, account_id from proofbench_sandbox.checks
    where status = 'needs_review' order by created_at, id limit 30
  `;
}

export async function decideHostedCheck(id: string, reviewerId: string, decision: "approved" | "retry_required") {
  const sql = database();
  const [updated] = await sql`
    update proofbench_sandbox.checks set status = ${decision}, reviewed_at = now(), reviewed_by = ${reviewerId}::uuid
    where id = ${id}::uuid and status = 'needs_review'
      and exists (select 1 from proofbench_sandbox.reviewers where user_id = ${reviewerId}::uuid)
    returning id
  `;
  return Boolean(updated);
}
