# research-journal-web-app

The research journal web app is a static-first platform created by Md. Ismail Hossain. It combines an academic publication archive with a plain-language showcase for software projects. Built for researchers and developers, the site is constructed using the Next.js App Router, TypeScript, and Tailwind CSS. An automated ingestion engine runs via GitHub Actions to discover repositories, parse metadata, and generate lightweight static catalog indexes without any runtime database dependencies.

## The story so far

On [2026-12-13](https://hermes-journal-gamma.vercel.app/entries/2026-12-13), automated catalog synchronization began ingesting milestones from ongoing geopolitical and national memory research. On [2026-12-15](https://hermes-journal-gamma.vercel.app/entries/2026-12-15), the platform added automated profile synchronization from the owner's portfolio repository, self-hosted variable fonts to prevent build failures during external outages, and separated Zod schemas to slim client payloads.

Following the publication of second-milestone research updates on [2026-12-17](https://hermes-journal-gamma.vercel.app/entries/2026-12-17), the repository upgraded to Next.js 16 and React 19.3 on [2026-12-19](https://hermes-journal-gamma.vercel.app/entries/2026-12-19). This transition required declaring static route configurations in place, replacing cascading hydration effects with React's useSyncExternalStore hook, and moving reactive search resets into user event handlers. On [2026-12-22](https://hermes-journal-gamma.vercel.app/entries/2026-12-22), the team re-baselined CI bundle budgets after the framework upgrade increased the baseline script footprint across prerendered routes.

On [2026-12-27](https://hermes-journal-gamma.vercel.app/entries/2026-12-27), the daily ingestion engine expanded the showcase corpus across twenty ecosystem repositories. It mapped external project documentation files directly into the catalog via dedicated readme fields, providing source-backed documentation without duplicating copy across repositories.

## Key decisions

- [Keep validation libraries like Zod out of client-side component bundles](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-keep-validation-libraries-like-zod-out-of-client-side-compon): Split display metadata into type-only modules, which cut over 13 KB of gzip weight from client bundles at the cost of maintaining separate metadata helper files.
- [Self-host variable web fonts to make scheduled CI builds offline-safe](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off): Switched from remote Google Font loaders to local woff2 files, gaining reliable scheduled workflow builds at the cost of storing font assets in source control.
- [Declare Next.js route segment configs locally instead of re-exporting them](https://hermes-journal-gamma.vercel.app/lessons/2026-12-19-declare-next-js-route-segment-configs-locally-instead-of-re-): Declared route configs directly in each route file to satisfy Next.js 16 static Abstract Syntax Tree (AST) analysis, gaining working static feed exports at the expense of minor config repetition.
- [Use useSyncExternalStore instead of setState in useEffect for client hydration guards](https://hermes-journal-gamma.vercel.app/lessons/2026-12-19-use-usesyncexternalstore-instead-of-setstate-in-useeffect-fo): Replaced two-pass mount effects with a useIsClient hook using useSyncExternalStore, eliminating post-hydration render passes and React 19 linter warnings at the cost of introducing an explicit store subscription helper.
- [Batch derivative UI state resets in user event handlers instead of useEffect](https://hermes-journal-gamma.vercel.app/lessons/2026-12-19-batch-derivative-ui-state-resets-in-user-event-handlers-inst): Moved active selection resets out of query-watching effects into an input handler, avoiding extra render cycles during keystrokes at the cost of manually orchestrating state resets inside event callbacks.

## Open threads

- Testing production static exports across all research dossiers under Next.js 16 to confirm math rendering via KaTeX remains fully deterministic.
- Auditing remaining localStorage reads across the reader shell to explore whether reader display preferences can be stored in cookie headers to eliminate client-side hydration layout shifts.

# Lessons (9, newest first)

## Normalize hypergraph clique projections by event size to prevent modularity collapse

**In short:** When projecting bipartite or hypergraph event data into pairwise adjacency graphs, scale each edge weight by 1 / (k - 1) or 2 / (k * (k - 1)) where k is the group size.

### Background

When modeling relationships from group events—such as artists sharing a concert bill or researchers co-authoring a paper—data starts as a hypergraph or bipartite graph where one event links multiple entities. To analyze this in standard graph packages like NetworkX, researchers project the hypergraph into pairwise edges by connecting every entity in an event to every other entity in that same event. Louvain modularity measures how well the resulting network divides into distinct, self-contained communities compared to a random graph. Higher modularity indicates clear community structure, while low modularity indicates a washed-out, undifferentiated cluster.

### What happened

In the contemporary Bangladeshi music evolution project documented in `src/content/generated/showcase/bangladesh-music-evolution.md`, researchers mapped 63 musical acts across 23 events to detect genre communities. Commemorative festivals in Dhaka regularly hosted diverse bills across distinct genres. When projecting event rosters into pairwise artist edges without adjusting for lineup size, a single festival featuring 12 acts generated 66 fully connected pairwise edges. Because multi-genre festival bills created massive dense cliques connecting previously separate musical traditions, observed Louvain modularity plummeted from 0.428 to 0.159. The project sync in [commit 276c3fa](https://github.com/smile-plzz/research-journal-web-app/commit/276c3fa66a773103184dee13bfc78b3b84538d06) recorded this methodological finding, noting that any scene network built from festival lineups requires normalizing edge contributions by bill size to avoid distorting community detection.

### Why it happens

A group event of size k forms a complete subgraph containing k * (k - 1) / 2 pairwise edges under standard clique projection. In unweighted projections, each pair receives an edge weight of 1, meaning large collaborative events contribute quadratically more edge density than smaller, focused collaborations. Because large public festivals deliberately cross subcultural and genre boundaries, unweighted projections flood the adjacency matrix with cross-community edges that drown out genuine subcultural clustering.

### What to do

Correct network generation scripts to scale pairwise edge weights inversely with event size before running modularity algorithms. The showcase documentation records the analysis pipeline steps in `analysis/scripts/build_bmpn.py` and `analysis/scripts/analyze_bmpn.py`: 

```bash
python3 analysis/scripts/build_bmpn.py           # network layers
python3 analysis/scripts/analyze_bmpn.py         # communities + centrality
```

While the short lesson suggests scaling weights by 1 / (k - 1) or 2 / (k * (k - 1)), note that the repository documentation does not reproduce the exact Python mathematical implementation from `build_bmpn.py`. It explicitly confirms that bill size correction was required to recover the true 0.428 modularity score across the six detected observational communities.

### When it does not apply

Normalization is unnecessary when all group events share roughly the same roster size or when the dataset consists purely of pairwise interactions (k = 2). It also does not compensate for missing data or geographic sampling biases, such as the catalog's concentration in Dhaka.

### How to check

Compare Louvain modularity scores on unweighted versus normalized projections. If modularity drops dramatically when including multi-entity events, large cliques are distorting your graph structure. Verify that top-weighted edges represent frequent repeated collaborations rather than isolated large events.

Learned 2026-12-27 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-27-normalize-hypergraph-clique-projections-by-event-size-to-pre) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/276c3fa66a773103184dee13bfc78b3b84538d06

## Pin active track pointers and preserve back-stacks during playlist shuffles

**In short:** In media queue stores, split or lock the played history partition before applying Fisher-Yates permutations to the unplayed queue, preserving the current index pointer.

Shuffling a playback queue in place often causes off-by-one errors or breaks backward traversal if the currently playing item is moved or history is lost. Tracklist solves this by computing a Fisher-Yates permutation across upcoming items while anchoring the active track index, ensuring that pressing 'Previous' continues walking backward through the exact heard history.

**Why it matters:** Users expect media players to remember what was previously played even after toggling shuffle mode; losing history leads to jarring jumps or infinite loops on previous-track triggers.

**How to apply:** In media queue stores, split or lock the played history partition before applying Fisher-Yates permutations to the unplayed queue, preserving the current index pointer.

Learned 2026-12-27 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-27-pin-active-track-pointers-and-preserve-back-stacks-during-pl) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/276c3fa66a773103184dee13bfc78b3b84538d06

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

## Strip timestamps from JSON data before checking git diffs in scheduled syncs

**In short:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.

Scheduled sync jobs that regenerate metadata files containing generatedAt or updatedAt timestamps will produce dirty git trees on every run even when underlying content is unchanged. Recursively stripping timestamp keys before comparison allows automated workflows to skip unnecessary commits and redeploys.

**Why it matters:** Without timestamp filtering, automated cron jobs flood git history with noisy timestamp-only commits and waste CI/CD build minutes.

**How to apply:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.

Learned 2026-12-01 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/2e10c57da43d025a18b4b101c036217337d52109 https://github.com/smile-plzz/research-journal-web-app/commit/048929ee80a7f3010f1d391b1598fd6bcc890ec1
