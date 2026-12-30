---
updated: '2026-12-30'
model: gemini-3.8-flash
basis: 80f57ec04066
---
The research journal web app is a static-first platform created by Md. Ismail Hossain. It combines an academic publication archive with a plain-language showcase for software projects. Built for researchers and developers, the site is constructed using the Next.js App Router, TypeScript, and Tailwind CSS. An automated ingestion engine runs via GitHub Actions to discover repositories, parse metadata, and generate lightweight static catalog indexes without any runtime database dependencies.

## The story so far

On [2026-12-13](/entries/2026-12-13), automated catalog synchronization began ingesting milestones from ongoing geopolitical and national memory research. On [2026-12-15](/entries/2026-12-15), the platform added automated profile synchronization from the owner's portfolio repository, self-hosted variable fonts to prevent build failures during external outages, and separated Zod schemas to slim client payloads.

Following the publication of second-milestone research updates on [2026-12-17](/entries/2026-12-17), the repository upgraded to Next.js 16 and React 19.3 on [2026-12-19](/entries/2026-12-19). This transition required declaring static route configurations in place, replacing cascading hydration effects with React's useSyncExternalStore hook, and moving reactive search resets into user event handlers. On [2026-12-22](/entries/2026-12-22), the team re-baselined CI bundle budgets after the framework upgrade increased the baseline script footprint across prerendered routes.

On [2026-12-27](/entries/2026-12-27), the daily ingestion engine expanded the showcase corpus across twenty ecosystem repositories. It mapped external project documentation files directly into the catalog via dedicated readme fields, providing source-backed documentation without duplicating copy across repositories.

## Key decisions

- [Keep validation libraries like Zod out of client-side component bundles](/lessons/2026-12-15-keep-validation-libraries-like-zod-out-of-client-side-compon): Split display metadata into type-only modules, which cut over 13 KB of gzip weight from client bundles at the cost of maintaining separate metadata helper files.
- [Self-host variable web fonts to make scheduled CI builds offline-safe](/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off): Switched from remote Google Font loaders to local woff2 files, gaining reliable scheduled workflow builds at the cost of storing font assets in source control.
- [Declare Next.js route segment configs locally instead of re-exporting them](/lessons/2026-12-19-declare-next-js-route-segment-configs-locally-instead-of-re-): Declared route configs directly in each route file to satisfy Next.js 16 static Abstract Syntax Tree (AST) analysis, gaining working static feed exports at the expense of minor config repetition.
- [Use useSyncExternalStore instead of setState in useEffect for client hydration guards](/lessons/2026-12-19-use-usesyncexternalstore-instead-of-setstate-in-useeffect-fo): Replaced two-pass mount effects with a useIsClient hook using useSyncExternalStore, eliminating post-hydration render passes and React 19 linter warnings at the cost of introducing an explicit store subscription helper.
- [Batch derivative UI state resets in user event handlers instead of useEffect](/lessons/2026-12-19-batch-derivative-ui-state-resets-in-user-event-handlers-inst): Moved active selection resets out of query-watching effects into an input handler, avoiding extra render cycles during keystrokes at the cost of manually orchestrating state resets inside event callbacks.

## Open threads

- Testing production static exports across all research dossiers under Next.js 16 to confirm math rendering via KaTeX remains fully deterministic.
- Auditing remaining localStorage reads across the reader shell to explore whether reader display preferences can be stored in cookie headers to eliminate client-side hydration layout shifts.

