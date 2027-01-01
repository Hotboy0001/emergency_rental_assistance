# Account entry and shell design audit

## Before the redesign

References below point to the original entry layout and styles in commit `0267cb5`.

| Issue | Source | Change |
| --- | --- | --- |
| The centered title and switch gave the form little left-to-right hierarchy. | `src/features/pilot/entry-view.tsx:17-20`, `src/app/site.css:332` | Left-align the heading and account switch. |
| The standalone brand left little context for the sign-in surface. | `src/features/pilot/entry-view.tsx:15-18` | Frame the form with a housing elevation and a resource link. |
| The narrow single column used large vertical gaps on desktop. | `src/app/site.css:326-327`, `src/app/site.css:331` | Use a two-column frame that collapses on mobile. |
| Provider buttons used the same quiet border as passive surfaces. | `src/app/site.css:335-336`, `src/app/site.css:343` | Strengthen control outlines and retain visible focus. |
| Provider navigation had no pending feedback. | `src/features/pilot/entry-view.tsx:34-46` | Add a disabled connecting state using `useFormStatus`. |

## Implementation

- `src/app/layout.tsx:8-9` loads the shell stylesheet after the existing styles.
- `src/app/shell-glass.css:1-32` defines shared surface tokens and header, card and control treatments.
- `src/app/shell-glass.css:34-98` frames the entry page and styles its controls.
- `src/app/shell-glass.css:99-145` provides opt-in Tailwind-layer utilities, 18px blur and 160% saturation, a hairline rim, solid fallbacks, mobile layout and reduced-motion rules.
- `src/components/public-page.tsx:25-44` opts `PublicHeader` into the chrome treatment.
- `src/features/pilot/entry-view.tsx:11-67` retains the existing sign-in and sign-up actions and opts the entry panel into the glass treatment.
- `src/features/pilot/provider-button.tsx:6-11` provides provider pending feedback.
- `src/components/housing-elevation.tsx:1-17` supplies the decorative, static SVG.

The app uses Google/Facebook OAuth and email codes where enabled. It has no password field, so a password visibility control would imply an unsupported sign-in method. Staff access remains server-authorized. Operational cards stay opaque.

## Verification

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
- Check `/pilot` and `/pilot/sign-up` with pilot configuration enabled at 390 × 844 and 1280 × 800. Check keyboard focus, code entry, provider pending state and error messages.
- Check reduced motion and the solid fallback in a browser without backdrop filtering.
- Check Safari and Firefox with and without backdrop filtering. The stylesheet includes the WebKit-prefixed property and a solid fallback. Browser verification is still required for those engines.
- Nominal contrast ratios are 12.94:1 for ink on the solid surface, 6.80:1 for muted text on the solid surface, 8.12:1 for white on the accent and 6.25:1 for the illustration heading on its background. Translucent surfaces also depend on the backdrop.
