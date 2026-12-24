# Staging runbook

## Deploy and diagnose

The `housingbridge-staging` Vercel project follows `main`. Vercel calls the canonical staging deployment its Production environment. Check the Vercel status on the exact Git commit, then test the [staging site](https://housingbridge-staging.vercel.app/) through its browser challenge. PR checks run with the local sandbox and require no Supabase credentials. Verify a PR preview’s configuration and access separately before sharing it.

`GET /api/health` returns `200` and `{"status":"ok"}` when the route can respond. The deployment gate may return `503`, and Vercel’s challenge can interrupt automated requests. A successful response confirms app liveness only. Test pilot sign-in, synthetic draft save and resume, and the sample Proofbench review separately for dependency readiness.

If the pilot links are missing, check the pilot enable flag, Supabase project URL, publishable key, and exact staging origin in the Vercel environment. Use the [pilot sign-in guide](PILOT_SIGN_IN.md) for callback and provider settings. If draft persistence fails, check the staging database configuration, pooler connectivity, and snapshot rows. Keep secrets, cookies, applicant information, and verification evidence out of logs and support reports.

## Database changes and recovery

The local sandbox uses SQLite. Hosted staging stores bounded SQLite snapshots in a private Supabase Postgres schema, with optimistic revision checks. The hosted Proofbench fixture uses separate Postgres tables. A redeployment rolls back application code only. It does not roll back schema changes or data.

Review SQL under `supabase/migrations/` and test in a disposable environment first. Confirm the target project, inspect pending migrations with `supabase db push --dry-run`, and apply only after review. The general CI workflow has no database credentials and does not push migrations. For recovery planning, capture a scoped logical export of synthetic staging data before a destructive migration and verify a restore in isolation. For a local SQLite copy, stop the app and tests before copying the database and any SQLite sidecar files as a set. Scheduled backups and restore drills are pending.

Before replacing the snapshot adapter, define the account and draft operations at their transaction boundaries and run the same contract tests against both implementations. Cover tenant isolation, revision conflicts, legacy records, and repeat submissions. For synthetic staging, prefer a rehearsed export and cutover with writes paused. Add dual writes only if downtime requirements justify reconciliation and rollback complexity.

Supabase stays on Free for staging. Check usage in the existing project dashboard before adding storage or recurring workloads. Migration and restore procedures must work within the available quota. Any paid service requires a separate decision.
