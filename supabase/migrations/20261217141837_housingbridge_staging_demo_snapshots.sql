create role housingbridge_staging_app nologin noinherit;
create schema housingbridge_staging;
revoke all on schema housingbridge_staging from public, anon, authenticated, service_role;
grant usage on schema housingbridge_staging to housingbridge_staging_app;
create table housingbridge_staging.demo_snapshots (
  name text primary key check (name in ('accounts', 'drafts')),
  revision integer not null default 0 check (revision >= 0),
  contents bytea check (octet_length(contents) <= 524288)
);
alter table housingbridge_staging.demo_snapshots enable row level security;
create policy staging_demo_read on housingbridge_staging.demo_snapshots
  for select to housingbridge_staging_app using (true);
create policy staging_demo_update on housingbridge_staging.demo_snapshots
  for update to housingbridge_staging_app using (true) with check (true);
grant select, update (revision, contents) on table housingbridge_staging.demo_snapshots to housingbridge_staging_app;
insert into housingbridge_staging.demo_snapshots (name) values ('accounts'), ('drafts');
