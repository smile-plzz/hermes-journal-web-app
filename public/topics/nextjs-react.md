# Next.js and React



# Lessons (6, newest first)

## Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades

**In short:** In bundle budget verification scripts, catch oversized routes, extract their associated script tags from the prerendered HTML, gzip-measure each file individually, and log the sorted chunk list before exiting with non-zero status.

Major framework upgrades like Next.js 16 and React 19 increase baseline runtime script sizes by 30+ KB gzip per page, instantly breaking static bundle limits. Outputting individual chunk sizes when bundle checks fail allows developers to differentiate framework vendor bloat from accidental application regressions.

**Why it matters:** Without chunk-level visibility on failure, teams waste hours trying to optimise application code against an unachievable framework baseline.

**How to apply:** In bundle budget verification scripts, catch oversized routes, extract their associated script tags from the prerendered HTML, gzip-measure each file individually, and log the sorted chunk list before exiting with non-zero status.

Learned 2026-12-22 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-print-descending-chunk-breakdowns-when-ci-bundle-budgets-fai) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/fb3d7435ae6ac8345df49a758384fb95287cdf6e https://github.com/smile-plzz/research-journal-web-app/commit/f168060baafb2239a2d2a21ff105a6a42b125773

## Declare Next.js route segment configs locally instead of re-exporting them

**In short:** In any App Router route.ts or page.tsx file, always declare segment configurations locally as top-level const exports rather than re-exporting them from other modules.

Next.js 16 analyzes route segment options (such as dynamic, revalidate, and runtime) using static AST analysis on each individual route file. If a route attempts to re-export segment config (e.g. export { dynamic, GET } from '...'), the static compiler fails to register the segment configuration. The directive must be declared locally with export const dynamic = '...'.

**Why it matters:** Re-exporting route segment configurations causes routes meant to be static exports to silently fail or fall back to dynamic execution.

**How to apply:** In any App Router route.ts or page.tsx file, always declare segment configurations locally as top-level const exports rather than re-exporting them from other modules.

Learned 2026-12-19 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-19-declare-next-js-route-segment-configs-locally-instead-of-re-) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/ebc97e45513d4233c2ce513b5b4fb2960e9e8d25

## Use useSyncExternalStore instead of setState in useEffect for client hydration guards

**In short:** Wrap browser-only branches with a hook returning useSyncExternalStore(() => () => {}, () => true, () => false) rather than mounting state inside useEffect.

Guarding browser-only DOM access (like detecting the client OS or window sizes) with useState(false) and useEffect(() => setMounted(true), []) triggers an extra layout render pass and violates React 19's react-hooks/set-state-in-effect lint rule. Implementing a useIsClient hook with useSyncExternalStore(subscribe, () => true, () => false) allows React to synchronously evaluate the client environment right after hydration without scheduling a second render.

**Why it matters:** Avoids hydration flickering, eliminates cascading render passes, and complies with strict React 19 lint standards.

**How to apply:** Wrap browser-only branches with a hook returning useSyncExternalStore(() => () => {}, () => true, () => false) rather than mounting state inside useEffect.

Learned 2026-12-19 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-19-use-usesyncexternalstore-instead-of-setstate-in-useeffect-fo) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/ebc97e45513d4233c2ce513b5b4fb2960e9e8d25

## Batch derivative UI state resets in user event handlers instead of useEffect

**In short:** When a change in primary state (like input text) dictates a reset of related UI indices, update both state variables inside the input callback rather than synchronizing them through an effect.

Resetting secondary UI state (such as active index or selection pointers) in a useEffect triggered by search query changes causes an extra reactive render pass and triggers linter warnings. Updating derivative state directly inside the change handler (e.g., an updateQuery wrapper) batches the updates into a single user interaction render cycle.

**Why it matters:** Prevents redundant re-renders, visual cursor jumping, and unnecessary reactive hook overhead.

**How to apply:** When a change in primary state (like input text) dictates a reset of related UI indices, update both state variables inside the input callback rather than synchronizing them through an effect.

Learned 2026-12-19 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-19-batch-derivative-ui-state-resets-in-user-event-handlers-inst) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/ebc97e45513d4233c2ce513b5b4fb2960e9e8d25

## Keep validation libraries like Zod out of client-side component bundles

**In short:** Extract display constants, categories, and labels into dedicated modules without Zod dependencies, and use type-only imports (`import type`) where validation schemas are needed.

Importing validation schemas directly into client components bundles heavy parsing code into browser payloads. Moving display metadata and helper records into lightweight, type-only modules prevents Zod from leaking into client chunks.

**Why it matters:** Unintentional library inclusion inflates client JavaScript bundle sizes, worsening initial page load performance on mobile devices.

**How to apply:** Extract display constants, categories, and labels into dedicated modules without Zod dependencies, and use type-only imports (`import type`) where validation schemas are needed.

Learned 2026-12-15 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-keep-validation-libraries-like-zod-out-of-client-side-compon) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/b3d07da781bc4d28607ab5191450f5cf6582d7a4

## Self-host variable web fonts to make scheduled CI builds offline-safe

**In short:** Configure local font loaders with woff2 variable font files and fallback stacks in global layout files rather than depending on remote dynamic font fetching.

Relying on external remote font loaders during scheduled GitHub Actions cron jobs causes build failures when upstream CDN endpoints experience transient outages. Local woff2 files loaded via font tools eliminate external dependencies.

**Why it matters:** Automated daily publishing pipelines fail unnecessarily when external font services throw parsing errors or network timeouts.

**How to apply:** Configure local font loaders with woff2 variable font files and fallback stacks in global layout files rather than depending on remote dynamic font fetching.

Learned 2026-12-15 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/aa928fc84603ebc2ece7ca6d0ad60d702430a947
