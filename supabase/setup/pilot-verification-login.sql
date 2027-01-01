-- Run once in the HousingBridge Staging Auth project after the three migrations.
-- Save the returned password privately for the Vercel connection string.
create function pg_temp.provision_hb_pilot_login() returns text language plpgsql as $$
declare
  password text := replace(gen_random_uuid()::text || gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if exists (select 1 from pg_roles where rolname = 'housingbridge_pilot_verify_login') then
    raise exception 'Pilot login already exists; do not rerun this provisioning script';
  end if;
  execute format('create role housingbridge_pilot_verify_login login inherit nosuperuser nocreatedb nocreaterole nobypassrls password %L', password);
  grant usage on schema housingbridge_staging, proofbench_sandbox to housingbridge_pilot_verify_login;
  grant select, insert, update on housingbridge_staging.pilot_verification_drafts to housingbridge_pilot_verify_login;
  grant select on proofbench_sandbox.reviewers to housingbridge_pilot_verify_login;
  create policy pilot_login_read on housingbridge_staging.pilot_verification_drafts
    for select to housingbridge_pilot_verify_login using (true);
  create policy pilot_login_insert on housingbridge_staging.pilot_verification_drafts
    for insert to housingbridge_pilot_verify_login with check (true);
  create policy pilot_login_update on housingbridge_staging.pilot_verification_drafts
    for update to housingbridge_pilot_verify_login using (true) with check (true);
  create policy pilot_login_reviewer_lookup on proofbench_sandbox.reviewers
    for select to housingbridge_pilot_verify_login using (true);
  return password;
end;
$$;
select pg_temp.provision_hb_pilot_login() as pilot_database_password;
