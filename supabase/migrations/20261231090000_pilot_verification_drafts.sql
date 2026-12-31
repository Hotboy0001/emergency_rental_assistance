-- Apply in staging only. Grant this table to the existing restricted
-- HousingBridge staging database login after reviewing its name.
create table housingbridge_staging.pilot_verification_drafts (
  user_id uuid primary key,
  preset text not null check (preset in ('avery','averyFull')),
  program text not null check (program in ('harbor','cedar','oakridge')),
  identity_revision integer not null check (identity_revision >= 1),
  version integer not null check (version >= 1),
  status text not null default 'draft' check (status in ('draft','submitted')),
  proofbench_check_id uuid,
  submitted_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table housingbridge_staging.pilot_verification_drafts enable row level security;
revoke all on housingbridge_staging.pilot_verification_drafts from public, anon, authenticated;
grant select, insert, update on housingbridge_staging.pilot_verification_drafts to housingbridge_staging_app;
create policy pilot_draft_read on housingbridge_staging.pilot_verification_drafts
  for select to housingbridge_staging_app using (true);
create policy pilot_draft_insert on housingbridge_staging.pilot_verification_drafts
  for insert to housingbridge_staging_app with check (true);
create policy pilot_draft_update on housingbridge_staging.pilot_verification_drafts
  for update to housingbridge_staging_app using (true) with check (true);
