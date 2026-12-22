# HousingBridge authentication and session plan

## Session lanes

HousingBridge currently has two deliberately separate authentication lanes:

- **Pilot identity** uses Supabase Auth for Google and one-time email codes. The `hb_pilot_auth` cookie and any numbered chunks use `Path=/pilot`, no `Domain` attribute, `HttpOnly`, `SameSite=Lax`, and `Secure` on HTTPS. The refresh proxy handles pilot page GETs with a session cookie, excluding the OAuth callback. It forwards the SDK's cookie attributes and cache headers. The app reads pilot identity under `/pilot`. A person may hold both identities simultaneously. They are intentionally unlinked, and linking requires an explicit, authorized flow.
- **Synthetic sandbox identity:** the demo account flow creates an opaque, random server token in an HttpOnly `hb_account_session` cookie. SQLite stores only its SHA-256 digest, account binding, session ID, expiry, and revocation state. This lane never accepts a Supabase token.

Anonymous drafts remain under `hb_draft_session` and cannot be used as an account credential.

## Implemented hardening

1. All sandbox session writes use one shared cookie policy: HttpOnly, SameSite=Lax, host-only root path, 24-hour absolute max age, and Secure in production. There is no idle sliding renewal yet.
2. Protected sandbox actions check the server session, form session binding, and relevant role and ownership. Pilot actions check the configured origin. Proofbench decisions additionally require a confirmed, currently allowlisted reviewer and a form rendered for that reviewer. The database checks the allowlist again when saving the decision.
3. Expired, revoked, malformed, and cross-account tokens fail closed. Sign-out revokes the server session before clearing the browser cookie.
4. Return keys are one-time, digest-backed, seven-day credentials that create a fresh session and never replace an active session. Concurrent sandbox sessions are currently intentional and independently revocable; the product must choose a single-session policy before real users are invited.
5. Pilot shell rendering treats a Supabase provider/network failure as signed out instead of failing the public site. Protected pilot pages still perform their own server-side check.
6. Authenticated pilot pages hide Sign in and Sign up. The header and protected page share a request-scoped user lookup. The Proofbench review action can persist a Supabase refresh during submission. Pilot responses are private and non-cacheable, and OAuth callback failures redirect without provider details.

## Release gates before real users

- Keep Supabase email/Google rate limits and abuse monitoring enabled; add rate limits for code requests, code failures, return-key redemption, and sandbox session creation. Alert on repeated failures and return-key replay.
- Add an approved recovery flow before inviting external users, including lost access, compromised-session reporting, forced logout, key rotation, and administrative session revocation.
- Add an explicit account-linking decision before combining pilot identity with a synthetic applicant workspace. Never infer a link from email alone.
- Add centralized audit events with redacted identifiers, session revocation visibility, and incident response procedures for containment, key rotation, breach assessment, and required notification.
- Treat `SameSite=Lax` as defense in depth. Require an origin check or CSRF token for every state-changing request, including Server Actions. Keep the Next.js Server Action origin/host check enabled alongside the explicit pilot `Origin` check. The top-level OAuth GET callback uses the SDK's PKCE exchange. Verify cross-origin action rejection and callback binding in staging.
- Add authorization-invariant tests for horizontal access, role changes during an active session, deleted accounts, expired sessions, mismatched account/session IDs, stale forms, and replayed credentials.
- SQLite is synthetic-demo-only. Prohibit real applicant data, production deployment, and multi-instance deployment until the reviewed PostgreSQL schema, encrypted backups, least-privilege roles, operational monitoring, and migration tests are in place.
- Complete agency security, privacy, accessibility, and identity-provider reviews before enabling real identity verification or submissions.

## Rotation and logout semantics

- Sandbox login and fresh enrolment create a new random token and session ID. Return-key redemption creates a new session and consumes the key atomically; it does not currently revoke other sessions because the sandbox session-management screen intentionally supports more than one active session.
- Sandbox sessions do not slide on ordinary reads. They expire at the absolute 24-hour timestamp, and sign-out revokes only the current session. Session-management revocation can revoke another session or the current session.
- Pilot access-token refresh is delegated to Supabase's SSR client and the `/pilot` refresh proxy. Pilot sign-out calls Supabase local sign-out and clears the provider-managed cookie; administrative global revocation remains a release gate.
- Cookie deletion must continue using the exact cookie name and the same path/domain scope as creation. The sandbox helper centralizes creation options; the pilot provider controls refreshed attributes.

## Verification checklist for this checkout

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test -- --run`
- `pnpm build`
- Browser checks for signed-out redirects, stale session forms, sign-out revocation, return-key replay, pilot code failure, and the applicant-to-Proofbench reviewer handoff.

