# HousingBridge decisions

| Decision | Rationale and implications |
| --- | --- |
| Develop in the permanent HousingBridge checkout | Keeps one project history and preserves the owner’s in-progress work. Use `50bdbb2` as the initial comparison baseline and check current Git status each time |
| Use direct, supervised development | Antigravity implements the current correction round and Codex independently reviews it. DevBridge is suspended. The owner approves major architecture changes and Git checkpoints where appropriate |
| Keep the prototype synthetic | Supports testing the applicant journey and portal workflows while government participation and production safeguards are pending |
| Keep public search and screening accessible | Tenants can understand programme options before registration. Preliminary results, identity outcomes and application decisions are separate |
| Derive draft scope from the server session | Tenant and owner identity are resolved server-side. Updates also require the correct draft identity and revision. Demo portals remain openly browsable with synthetic fixtures |
| Retain local SQLite for Phase 2 | The sandbox uses a single local instance and requires no external database. PostgreSQL and Prisma are planned for shared staging with equivalent authorization and concurrency guarantees |
| Use official OAuth and authorized hosted identity | Providers handle third-party login and sensitive proofing flows. Simulated or approved test environments support pre-production work |
| Preserve the design and language baseline | Public Sans and the established palette provide continuity. English and Spanish are the language targets, with active bilingual support currently scoped to the draft workspace |
| Preserve floating bottom-right Support while addressing overlap | This is the supplied product requirement. The correction code currently docks the closed trigger on narrow layouts. Review that behavior before accepting the change as satisfying the requirement |
| Close Phase 2 verification before starting Phase 3 | Resolve the correction findings with independent evidence. Record findings and authorized checkpoints without claiming unexecuted checks passed |
