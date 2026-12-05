# HousingBridge master context

## Project identity

HousingBridge — Emergency Rental Assistance Platform (HB-ERAP) is an independent prototype for possible adoption by authorized U.S. federal, state, county and municipal agencies. Its intended audience is tenants experiencing rental hardship. The tagline is “Connecting households to housing assistance.” The brand name remains provisional pending trademark and domain verification.

The intended architecture serves multiple agencies and tenants across all 50 states, Washington, D.C., and potentially authorized territorial programmes. The primary language is US English, with Spanish as the secondary language and USD for financial values. Utility assistance, eviction prevention and broader housing stability programmes are possible future extensions.

## Applicant journey

Public information, programme discovery by residential location and preliminary screening are accessible without an account or sensitive disclosures. The planned account journey includes adaptive Cloudflare security and appropriate human verification, registration or sign-in, contact verification, profile completion and approved identity proofing. Applicants then select a programme, complete a rental assistance application, submit supporting documents through authorized workflows, track progress, contact support and receive agency decisions and authorized payment status.

Eligibility screening, profile completeness and identity verification are separate. Authorized programme rules and appropriate human oversight govern final eligibility and benefit decisions.

## Platform areas

| Area | Intended functions |
| --- | --- |
| Public website | Homepage, programme directory and details, eligibility checker, about, FAQs, support, privacy, terms and accessibility |
| Applicant | Dashboard, profile, identity verification, new application, history and details, documents, notifications, messages, payments and account settings |
| Landlord | Authorized tenant requests, lease and outstanding rent confirmation, documents, messages and payment tracking |
| Customer support | Agent dashboard, conversations, tickets, assigned cases, knowledge base and history |
| Agency administration | Applications, applicants, landlords, caseworkers, programmes, eligibility, funding, payments, reporting, audit and settings |
| Platform administration | Agency onboarding and management, system health, integrations, security events, audit and configuration |

Each agency should eventually manage its jurisdiction, programmes, eligibility and income rules, funding, application requirements, authorized staff, applicant records, reports, audits and approved branding. Server-side authorization enforces tenant isolation and least privilege.

## Account and identity vision

Planned account options include Google, Facebook, Microsoft and X OAuth, Login.gov subject to authorized partnership, and manual email/password registration. Manual registration should eventually cover first name, optional middle name, last name, email, phone, password and confirmation, and appropriate consent and privacy acknowledgements. Contact verification, recovery, session management, optional MFA and role-based authorization complete the planned account system. External providers require official authorization flows and approved test environments or simulations until production authorization.

The planned server-authoritative profile completion model totals 100%. Account creation, email verification and phone verification each contribute 10%. Personal information contributes 15%, residential address 10%, and profile setup 5%. Identity document verification and identity ownership verification each contribute 20%.

An authorized hosted provider should eventually handle verification sessions, government ID authenticity and necessary OCR, profile attribute matching, and selfie-to-ID comparison and liveness where authorized. Validate provider callbacks on the server and support verified, pending, unsuccessful and manual-review outcomes, including assisted alternatives. Minimize collection and retention. Keep prototype verification simulated or within approved sandbox workflows using synthetic records.

## Applications and support

The eventual application includes programme, applicant, household, income and employment, property, arrears, hardship, landlord, supporting documents, review, declaration and confirmation. Requirements include durable and recoverable drafts, appropriate autosave, server validation, stale-edit protection, progress tracking, unique references, account and session isolation, and agency-specific policy.

The established Support placement is a floating bottom-right widget. Future support may include live conversations, FAQs, AI-assisted routine replies, human handover, tickets, history, offline requests and agent availability. Support must never request passwords, verification codes or unnecessary biometrics. The latest checkout docks the closed trigger in flow at narrow widths. See [the handover](HANDOVER.md) for the open design discrepancy.

## Design, architecture and working method

Preserve the institutional visual identity, responsive layouts, hierarchy, spacing and restrained animation. Public Sans and the existing [design system](DESIGN_SYSTEM.md) set the visual baseline. Use clear validation, keyboard and screen-reader support, and a WCAG 2.1 AA or higher design baseline. Government seals and agency branding require authorization.

The current stack is Next.js App Router, React, TypeScript, Tailwind CSS and reusable components, pnpm, Vitest, Playwright and Git. Zod is available, with React Hook Form planned where appropriate. The current local adapter is SQLite. PostgreSQL and Prisma, Cloudflare, hosted identity, notifications and payment integrations remain planned. Keep provider-specific services behind server boundaries and avoid unnecessary migrations and dependency upgrades.

Use the permanent HousingBridge checkout at `C:\Users\joema\Projects\HousingBridge`. Work directly under owner supervision. Use synthetic data, explicit prototype disclosures, data minimization and protected integration boundaries. The owner approves major architecture decisions. Record actual verification, browser evidence, remaining work and authorized Git checkpoints. [Decisions](DECISIONS.md) · [Requirements](REQUIREMENTS.md) · [Roadmap](ROADMAP.md) · [Current status](PROGRESS.md)
