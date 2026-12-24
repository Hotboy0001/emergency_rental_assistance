# HousingBridge

HousingBridge is an independent, US-focused emergency rental assistance prototype. All accounts, conversations and case records are synthetic.

## Local setup

Use Node.js 24 and pnpm 10.

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. Use **Demo portals** in the footer to browse the applicant, landlord, support, agency and platform workspaces.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Open **Applicant → New application** to start a sandbox draft. Node creates a local SQLite file at .housingbridge/drafts.sqlite on demand. Set HB_DRAFT_DB_PATH to use a different local file. No credentials or external database are required. See [project scope](docs/PROJECT.md), [architecture](docs/ARCHITECTURE.md) and [verification status](docs/PROGRESS.md).

See [contributing](CONTRIBUTING.md), the [changelog](CHANGELOG.md), and the [staging runbook](docs/STAGING_RUNBOOK.md).
