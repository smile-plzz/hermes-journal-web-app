---
updated: '2026-12-29'
model: gemini-3.8-flash
basis: e7138a1d4412
---
Research Journal is a static-first web platform combining an academic publication archive with a software project showcase. Built for readers, developers, and AI agents examining research manuscripts and open-source tools by Md. Ismail Hossain, the platform is implemented with the Next.js App Router, React, TypeScript, and Tailwind CSS on Vercel. It uses an automated synchronization engine to discover GitHub repositories, extract release assets, group multi-stage publication revisions, and produce static indexes in catalog.json and showcase.json without running a database.

## The story so far

On [2026-12-15](/entries/2026-12-15), profile synchronization was added to pull biography and résumé details directly from the portfolio repository into src/data/generated/profile.json, while local font hosting and bundle trimming kept validation libraries out of client chunks. On [2026-12-19](/entries/2026-12-19), the application upgraded to Next.js 16 and React 19, requiring local route segment declarations for static RSS feeds, useSyncExternalStore for hydration checks in src/lib/use-is-client.ts, and direct event-driven search updates. On [2026-12-22](/entries/2026-12-22), CI bundle budgets were re-baselined after Next.js 16 increased baseline framework runtime scripts across prerendered routes. On [2026-12-27](/entries/2026-12-27), the daily ingestion engine expanded the showcase corpus across twenty ecosystem repositories, adding over 2,300 lines of generated documentation and linking external README files directly through showcase.json. On [2026-12-29](/entries/2026-12-29), the catalog pipeline ingested Luma v0.10.0, highlighting how offline reference data increases binary payloads and exposing git churn caused by metadata timestamps.

## Key decisions

- Moving display metadata into type-only modules [Keep validation libraries like Zod out of client-side component bundles](/lessons/2026-12-15-keep-validation-libraries-like-zod-out-of-client-side-compon): prevented bundling Zod into client scripts, saving over 13 KB of gzip weight at the cost of maintaining separate metadata modules.
- Self-hosting variable font files locally [Self-host variable web fonts to make scheduled CI builds offline-safe](/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off): insulated scheduled GitHub Actions builds against third-party CDN outages at the cost of storing woff2 font files in the repository.
- Declaring route segment configurations locally in route handlers [Declare Next.js route segment configs locally instead of re-exporting them](/lessons/2026-12-19-declare-next-js-route-segment-configs-locally-instead-of-re-): satisfied Next.js 16 static AST analysis for pre-rendered feed exports at the cost of duplicating segment declarations across feed routes.
- Adopting useSyncExternalStore for client hydration guards [Use useSyncExternalStore instead of setState in useEffect for client hydration guards](/lessons/2026-12-19-use-usesyncexternalstore-instead-of-setstate-in-useeffect-fo): eliminated layout flash and secondary render passes while satisfying React 19 linter rules, requiring a dedicated useIsClient hook.
- Batching search resets in user event handlers [Batch derivative UI state resets in user event handlers instead of useEffect](/lessons/2026-12-19-batch-derivative-ui-state-resets-in-user-event-handlers-inst): avoided extra reactive render passes on keystrokes in SearchOverlay.tsx by managing query and selection indices within input callbacks.
- Linking external project README files into showcase.json [Showcase Corpus Expansion: Hypergraph Projections, Stable Shuffle, and Release Ingestion](/entries/2026-12-27): enabled source-backed product documentation deep dives without duplicating copy, at the cost of committing generated markdown files under src/content/generated/showcase/.

## Open threads

- Decoupling generatedAt timestamps from src/data/generated/catalog.json or storing sync timestamps in separate uncommitted build artifacts to prevent timestamp-only commits when no works change.
- Testing static production exports across all research dossiers under Next.js 16 to confirm math formula rendering via KaTeX remains fully deterministic.
- Auditing remaining localStorage reads in WorkReaderShell.tsx to determine whether reader display preferences can be stored in cookie headers to eliminate client-side hydration layout shifts.

