# Contributing to HousingBridge

Use Node.js 24 and pnpm 10. Run `pnpm install --frozen-lockfile`, then `pnpm dev` and open `http://localhost:3000`. The default sandbox uses local SQLite and fictional data. Shared staging credentials are unnecessary for development.

- Before opening a PR, run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- Install Chromium with `pnpm exec playwright install chromium`. Run `pnpm test:e2e tests/e2e/homepage.spec.ts tests/e2e/health.spec.ts` for a smoke test, or `pnpm test:e2e` for the full suite. Stop other local servers using ports 3000 or 43174 first.
- GitHub Actions runs the smoke checks on PRs and pushes to `main`. The manual CI run replaces browser smoke tests with the full regression suite.
- Include a test result and any setup or migration implications in your PR. Use clear commit messages such as `fix: preserve an applicant draft on retry`. Keep credentials and real applicant data out of the repository and test artifacts.

See the [staging runbook](docs/STAGING_RUNBOOK.md) for deployment and database changes.
