# Changelog

Notable HousingBridge changes are recorded here. See [historical progress](docs/PROGRESS.md) for verification records and [handover](docs/HANDOVER.md) for the current assignment.

## [Unreleased]

### Added

- GitHub CI for lint, types, unit tests, build, and browser smoke checks, with a manual full browser suite.
- An uncached app liveness endpoint at `/api/health`.
- A contributor guide and staging runbook.

### Changed

- Increased the Playwright development server startup allowance for cold compilation.
