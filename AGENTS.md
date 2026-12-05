<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# HousingBridge

- Work in the permanent HousingBridge checkout and preserve existing changes. Check Git, [Progress](docs/PROGRESS.md) and [Handover](docs/HANDOVER.md) before editing.
- Use [Master context](docs/MASTER_CONTEXT.md), [Requirements](docs/REQUIREMENTS.md), [Decisions](docs/DECISIONS.md) and [Roadmap](docs/ROADMAP.md) for scope. Follow the existing [architecture](docs/ARCHITECTURE.md), [design](docs/DESIGN_SYSTEM.md) and [security guidance](docs/SECURITY.md).
- Keep work synthetic with explicit prototype disclosures. Use server-side tenant and session boundaries. Keep DevBridge suspended and wait for owner authorization before starting a new phase or live integration.
- Run the relevant checks after changes. Keep agent-reported and independently verified results separate in Progress and document the next assignment in Handover.
