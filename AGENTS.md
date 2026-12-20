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

## Public frontend motion

- Keep Lenis, GSAP ScrollTrigger, and React Three Fiber on opted-in public marketing surfaces, such as the landing page and demo programme directory. Exclude accounts, drafts, pilot, forms, and support flows. Keep route entry points and `src/components/public-page.tsx` as Server Components by default and render above-the-fold content independently of heavy canvases.
- Place browser-only motion and 3D in `"use client"` modules under `src/components/motion/`. Dynamically load heavy canvases with `next/dynamic` and `ssr: false` from a Client Component. Resolve route data upstream and pass serializable props. Preserve the existing `site.css` cascade and button patterns.
- Preserve semantic landmarks, keyboard focus, and contrast. Disable Lenis and freeze parallax and 3D for `prefers-reduced-motion: reduce`. Keep animation to transforms and opacity, with `clip-path` for reveal effects where appropriate. Avoid scroll-triggered layout writes.
- Register ScrollTrigger once at module scope. Scope effects with `gsap.context()` or `useGSAP`, and revert the context, remove listeners, and destroy the route's Lenis instance in cleanup.
- In React Three Fiber, mutate refs using frame `delta` and keep React state updates out of `useFrame`. Cap `dpr={[1, 2]}` and pause rendering offscreen using visibility and frameloop controls. Keep post-processing minimal, prefer compressed models, and dispose of the geometries, materials, textures, and render targets the scene owns.

## Frontend skills and verification

- Consult `vercel-react-best-practices` and `web-design-guidelines` for component boundaries, bundle size, and accessibility. Use `gsap-react` and `gsap-scrolltrigger` for animation lifecycle, and `r3f-best-practices` for WebGL lifecycle and asset budgets. The workspace copies live in `.agents/skills/`. Apply the route boundaries above when using any external skill.
- Consult `frontend-design` and `anti-slop-design` for public page redesigns. Review the rendered layout on desktop and mobile and keep the renter’s primary task visible.
- Treat skills as dependencies. Review their instructions and bundled files before installation, pin upstream commits in `skills-lock.json`, and review any helper script before running it. Keep secrets and unreviewed vendor scripts out of Git.
- Run `pnpm typecheck`, `pnpm lint`, and the relevant tests after frontend edits. Check responsive layouts and reduced motion when the change affects either.
