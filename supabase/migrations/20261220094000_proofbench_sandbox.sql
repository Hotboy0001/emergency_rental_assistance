create schema proofbench_sandbox;
revoke all on schema proofbench_sandbox from public, anon, authenticated, service_role;
grant usage on schema proofbench_sandbox to housingbridge_staging_app;

create table proofbench_sandbox.reviewers (
  user_id uuid primary key
);

create table proofbench_sandbox.checks (
  account_id text primary key check (account_id ~ '^acct-[0-9a-f-]{36}$'),
  id uuid not null unique default gen_random_uuid(),
  status text not null default 'needs_review' check (status in ('needs_review', 'approved', 'retry_required')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  check ((status = 'needs_review') = (reviewed_at is null and reviewed_by is null)),
  check ((reviewed_at is null) = (reviewed_by is null))
);

alter table proofbench_sandbox.reviewers enable row level security;
alter table proofbench_sandbox.checks enable row level security;
revoke all on all tables in schema proofbench_sandbox from public, anon, authenticated, service_role;
grant select on proofbench_sandbox.reviewers to housingbridge_staging_app;
grant select, insert (account_id), update (id, status, created_at, reviewed_at, reviewed_by)
  on proofbench_sandbox.checks to housingbridge_staging_app;
create policy staging_reviewer_lookup on proofbench_sandbox.reviewers for select to housingbridge_staging_app using (true);
create policy staging_read_checks on proofbench_sandbox.checks for select to housingbridge_staging_app using (true);
create policy staging_create_check on proofbench_sandbox.checks for insert to housingbridge_staging_app with check (status = 'needs_review');
create policy staging_update_checks on proofbench_sandbox.checks for update to housingbridge_staging_app using (true) with check (true);
