# Automation

Continuous integration (CI) pipelines and automated scripts run without direct human oversight, meaning small anomalies will break builds, flood git histories, or publish broken artifacts. Unattended workflows face recurring challenges: transient external network timeouts, dynamic timestamps that mimic code changes, shifting API permissions, and generated content containing invalid syntax or fabricated citations. Reliable automation treats all dynamic inputs and generated outputs as untrusted data, applying deterministic local validation, dependency self-hosting, and diff sanitization to keep automated workflows stable.

## How the understanding changed

Early automation lessons targeted noise and false failures in scheduled pipelines. In [Strip timestamps from JSON data before checking git diffs in scheduled syncs](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in), stripping timestamp keys prevented cron jobs from creating noisy, empty commits. Concurrently, [Dynamically discover API models instead of hardcoding aliases](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase) stopped hardcoded API names from breaking on permission changes, while [Exclude URLs and kebab-case slugs from secret scanning patterns](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-exclude-urls-and-kebab-case-slugs-from-secret-scanning-patte) prevented false-positive alerts on URLs and IDs from halting builds. Automated tasks then addressed output formatting and metadata integrity: [Sanitize LLM-generated markdown link syntax before publishing](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-sanitize-llm-generated-markdown-link-syntax-before-publishin) fixed broken bracket closures, [Preserve existing entry numbers when updating generated posts](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-preserve-existing-entry-numbers-when-updating-generated-post) guarded sequence counts, and [Use pushedAt instead of updatedAt when measuring GitHub repository recency](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-use-pushedat-instead-of-updatedat-when-measuring-github-repo) corrected activity metrics skewed by administrative edits. Verification steps sharpened further when [Verify public demo URLs with curl to catch auth redirects on primary domains](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-verify-public-demo-urls-with-curl-to-catch-auth-redirects-on) added runtime HTTP checks. Later, pipelines moved from surface fixes to strict structural validation: [Enforce automated citation integrity checks during report assembly](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) validated cited tokens against a database, [Self-host variable web fonts to make scheduled CI builds offline-safe](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off) insulated builds from CDN downtime, [Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-print-descending-chunk-breakdowns-when-ci-bundle-budgets-fai) introduced granular failure diagnostics, and [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) programmatically rejected generated pages citing files or links absent from source inputs.

## Rules that hold

- Strip dynamic timestamp fields before running git diff checks to prevent scheduled syncs from generating false commits ([Strip timestamps from JSON data before checking git diffs in scheduled syncs](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in)).
- Discover provider model capabilities at runtime instead of relying on hardcoded model aliases that can fail under restricted API keys ([Dynamically discover API models instead of hardcoding aliases](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase)).
- Verify deployment links with automated curl commands to catch authentication redirects before publishing live URLs ([Verify public demo URLs with curl to catch auth redirects on primary domains](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-verify-public-demo-urls-with-curl-to-catch-auth-redirects-on)).
- Self-host web fonts and static assets to ensure scheduled builds remain isolated from third-party CDN network timeouts ([Self-host variable web fonts to make scheduled CI builds offline-safe](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off)).
- Print a descending list of individual chunk sizes when bundle budgets fail so baseline framework increases can be separated from code regressions ([Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-print-descending-chunk-breakdowns-when-ci-bundle-budgets-fai)).
- Validate generated links, cited files, and code excerpts against repository diffs and file trees before publishing automated technical documentation ([Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to)).

## Still open

- The source validation pipeline rejects any external URL not present in the original prompt material, leaving open how automation should safely allow valid external third-party documentation links.
- The lessons do not resolve how static bundle budgets should be adjusted or reset after major framework updates permanently increase baseline vendor sizes.

## Read first

1. [Strip timestamps from JSON data before checking git diffs in scheduled syncs](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in) - Explains how to stop scheduled automation from generating empty commits and wasting CI minutes.
2. [Self-host variable web fonts to make scheduled CI builds offline-safe](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off) - Demonstrates how removing remote runtime dependencies prevents transient network failures in CI.
3. [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) - Shows how to programmatically gate automated content generation against repository state.

# Lessons (14, newest first)

## Validate LLM-generated documentation against source diffs to prevent hallucinated citations

**In short:** In automated documentation pipelines, extract all markdown links, backticked file tokens, and fenced code blocks from the generated output and assert their membership against the input commit metadata and tree before writing to disk.

### Background

Large language models can summarize software changes, but when asked to produce detailed technical documentation, they frequently invent details. A model writing about a code diff may hallucinate convenient helper functions, cite realistic-looking external documentation URLs that result in 404s, or reference file paths that never existed in the repository tree. When technical documentation feeds back into developer workflows or automated AI coding agents, these hallucinations cause subtle build breaks, broken hyperlinks, and confusion. Rather than relying solely on prompt instructions to enforce factual truth, pipelines can programmatically validate generated markdown directly against the raw inputs—such as diffs, file trees, and pull request metadata—before writing content to disk.

### What happened

In [pull request 3](https://github.com/smile-plzz/hermes-journal-web-app/pull/3), commit [e22c0deeefad6453b87b6646e0b165c15883eb73](https://github.com/smile-plzz/hermes-journal-web-app/commit/e22c0deeefad6453b87b6646e0b165c15883eb73) added `scripts/study-lessons.mjs` to expand concise lessons into full technical case studies. To keep generated content grounded, it introduced `scripts/lib/check.mjs`. The initial verification asserted that markdown links appeared in the provided material, backticked file paths existed in the git tree, and at least 80% of code lines matched the source diffs.

However, generated output could still include bare URLs or omit code excerpts for code-heavy commits. Commit [8650e85b0fe3b48c300d594ef3b904e94184bbbf](https://github.com/smile-plzz/hermes-journal-web-app/commit/8650e85b0fe3b48c300d594ef3b904e94184bbbf) updated `checkPage` to inspect bare URLs matching regex patterns alongside markdown links, and added `needsCode` validation when source diffs modify code files. If verification fails across two attempts, the script discards the full page and retains the short lesson.

### Why it happens

Language models operate on probabilistic token completion rather than strict set membership. Even with explicit prompt instructions forbidding invented details, models readily fabricate believable URLs, adjust code syntax to look cleaner, or refer to plausible file locations. Natural language instructions alone cannot reliably prevent hallucinated citations. Programmatic post-generation validation treats the model's response as an untrusted proposal. By verifying every referenced entity against deterministic source context—the git tree, the pull request body, and raw diff lines—the pipeline catches fabrications before publishing. Allowing up to 20% divergence in code lines accommodates minimal formatting adjustments or omissions while still enforcing verbatim fidelity to the material.

### What to do

In `scripts/lib/check.mjs`, check every cited link and backticked file path against the input text and the repository file list before writing the page to disk:

```javascript
  const linked = [...markdown.matchAll(/\(([^)\s]+)\)/g)].map(m => m[1])
  const bare = (markdown.match(/https?:\/\/[^\s)\]>`"']+/g) ?? []).map(u => u.replace(/[.,;:]+$/, ''))
  for (const url of new Set([...linked, ...bare])) {
    if (!material.includes(url)) problems.push(`Link is not in the material: ${url}`)
  }
  for (const file of citedFiles(markdown)) {
    if (!files.some(f => f === file || f.endsWith(`/${file}`)) && !material.includes(file)) problems.push(`File does not exist: ${file}`)
  }
```

If any link or file is missing from the material, record a problem message so the calling script can retry or reject the document.

### When it does not apply

This check assumes all valid references are present in the provided source material and repository tree. If a study page needs to cite external documentation or third-party specifications that were not in the diff or commit history, the link validator will reject the page unless that context is intentionally provided in the prompt material.

### How to check

Inspect generated markdown output for broken links, fabricated filenames, or invented APIs. To verify the validation works, run `node --test tests/pipeline.test.mjs`, which tests `checkPage` against fabricated URLs, non-existent files, missing code excerpts, and unauthorized code changes.

Learned 2026-12-29 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/8650e85b0fe3b48c300d594ef3b904e94184bbbf https://github.com/smile-plzz/hermes-journal-web-app/commit/e22c0deeefad6453b87b6646e0b165c15883eb73

## Preserve legacy state tables during architectural model migrations

**In short:** Check for legacy table patterns on startup, run a SQLite `VACUUM INTO` snapshot, alter existing table names to `legacy_*`, and create your new normalized tables cleanly.

### Background

Relational databases like SQLite hold application state in structured tables. When software undergoes an architectural pivot—such as transitioning from a direct booking engine to a discovery and directory platform—the shape of the domain model changes fundamentally. New entities replace old concepts like checkouts, active holds, and booking records. In embedded databases without external migration tooling, structural upgrades usually run automatically during application startup. If a migration script simply runs DROP TABLE or overwrites existing tables with newly defined schemas, customer records, historical reservations, and audit trails created under the older architecture are permanently destroyed.

### What happened

In [commit ed7c45b](https://github.com/smile-plzz/HaorBoard-web-app/commit/ed7c45be606d533ca4235dac8a95f67ffc634032) for [pull request #1](https://github.com/smile-plzz/HaorBoard-web-app/pull/1), the project restructured the service from a single-file booking prototype into a modular discovery platform. The previous schema contained tables for `boats`, `rooms`, `departures`, `departure_prices`, `holds`, `bookings`, and `offers`. The discovery rewrite introduced an updated normalized catalog schema, removing direct reservations, customer checkouts, and booking payments. Instead of dropping unused transactional tables or overwriting tables with shared names like `boats`, the migration logic preserved all existing user data. The database startup inspects the existing tables via `PRAGMA table_info`. When legacy tables are detected, it creates an isolated point-in-time database snapshot on disk using SQLite's `VACUUM INTO` command before modifying the schema, renames old tables with a `legacy_` prefix, creates the fresh discovery tables, and selectively migrates catalog entries while leaving customer bookings untouched.

### Why it happens

A major model redesign often conflicts with legacy table names and column layouts. Simply applying a new DDL script would either fail with name collisions or destroy active customer booking history if old tables were dropped. Furthermore, database operations like SQLite's `VACUUM INTO` cannot execute inside an active transaction block. If an automated migration routine attempted to snapshot the database within an open migration transaction, the SQLite engine would throw an error and abort the boot process. By decoupling snapshot creation from the transactional DDL execution, the system safely archives the original file before altering any table structures.

### What to do

Before executing transactional schema changes, inspect table metadata to detect whether legacy schemas exist. If legacy structures are present, create a standalone file backup using `VACUUM INTO` outside any active transaction block. Then, within an immediate transaction, rename all legacy tables to safe prefixes such as `legacy_*`, apply the new schema, copy reusable entities, and update the schema version.

```javascript
export function migrate(db, { dataDir, isProduction }) {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  if (version > SCHEMA_VERSION) throw new Error(`Database version ${version} is newer than this application.`);
  if (version === SCHEMA_VERSION) return;
  const legacy = isLegacy(db);
  // VACUUM cannot run inside a transaction, so the snapshot is taken first.
  if (legacy) backupLegacy(db, dataDir);
  transaction(db, () => {
    if (legacy) renameLegacy(db);
    db.exec(SCHEMA);
    seedReference(db);
    if (legacy) copyLegacy(db, { isProduction });
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
```

### When it does not apply

This pattern requires sufficient disk space in the data directory to store a full database copy alongside the live database file. SQLite's `VACUUM INTO` also requires an exclusive read lock on the database while creating the snapshot, which can block concurrent operations on very large databases.

### How to check

Inspect your database startup logic to ensure `VACUUM INTO` runs prior to opening any migration transactions. Verify that legacy tables like `legacy_bookings` retain all historical rows after migration, foreign key checks pass via `PRAGMA foreign_key_check`, and a timestamped backup `.sqlite` file exists in the data directory.

Learned 2026-12-26 from smile-plzz/HaorBoard-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-26-preserve-legacy-state-tables-during-architectural-model-migr) · Evidence: https://github.com/smile-plzz/HaorBoard-web-app/commit/ed7c45be606d533ca4235dac8a95f67ffc634032

## Enforce coordinate uniqueness across gazetteer entities to prevent occluded map markers

**In short:** In test suites for map data, assert that `new Set(places.map(p => `${p.lat},${p.lng}`)).size === places.length`, and model multi-event sites under a single shared place ID.

### Background

In web mapping applications, markers are positioned using coordinate projections or CSS transforms based on latitude and longitude coordinates. When two distinct marker records share identical coordinates, their rendered visual elements occupy the exact same spatial pixel offset. Unless the map implementation includes runtime physics-based decluttering or a spiderfier (which separates overlapping markers into a fan on click), the browser's Document Object Model stacks the elements directly atop each other. The topmost element intercepts all pointer events—hover, tap, and click—leaving all underlying markers completely invisible and inaccessible to user interaction.

### What happened

In [pull request #1](https://github.com/smile-plzz/bangla-archive-map-web-app/pull/1) merged in commit [ca76c31](https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49), the site dataset in `data/1971/sites.csv` had multiple events sharing exact coordinates. For example, the 7 March speech (`S01`), the Pakistani surrender (`S23`), and the Swadhinata Stambha monument (`M05`) all mapped to coordinates `23.7334, 90.3985` at Suhrawardy Udyan. The original data generation script created an independent place ID for every site row (`PLC-1971-{site_id}`). Because the map UI sized markers by event count and opened an event drawer on selection, stacked markers rendered duplicate pins where only the topmost pin received clicks. The commit updated `sites.csv` and `scripts/build_data.py` to decouple places from events by introducing a shared `place_id` column (such as `PLC-1971-UDYAN` and `PLC-1971-RAYERBAZAR`), grouping multiple events under a single marker, and added a test in `src/lib/core.test.ts` to assert coordinate uniqueness.

### Why it happens

The root issue stemmed from conflating event records with geographic place entities in the initial data structure. Each row in `sites.csv` was treated as an isolated place, even when multiple events and memorials occurred at the identical physical landmark. Without a data constraint enforcing 1:N relationships between places and events, duplicate coordinate entries proliferated. In standard web map rendering engines without spiderfying libraries, overlapping DOM marker nodes occlude one another according to DOM stacking order, preventing navigation to hidden events.

### What to do

Model multi-event locations under a single shared place identifier in source data, and add a unit test in CI to assert coordinate uniqueness across all non-national places. In `scripts/build_data.py`, enforce that place definitions match across rows sharing an ID. In `src/lib/core.test.ts`, assert uniqueness over latitude/longitude pairs:

```typescript
it('no two places share the same coordinates (stacked markers cannot be clicked)', () => {
  const list = (placeList as Place[]).filter((p) => p.precision !== 'country');
  expect(new Set(list.map((p) => `${p.lat},${p.lng}`)).size).toBe(list.length);
});
```

When new events share an existing site, point them to the same `place_id` instead of minting a duplicate coordinate record.

### When it does not apply

This assertion does not apply to markers that intentionally share a nominal location, such as nationwide events placed at national capital centroids (hence the `precision !== 'country'` exclusion). It is also unnecessary if the application incorporates runtime marker spiderfying or collision-detection clustering that unpacks coincident coordinates upon user interaction.

### How to check

Run the test runner (e.g. `npm test`). If any two gazetteer places share coordinates, the uniqueness assertion fails with unequal set and array lengths. In your map UI, clicking any multi-event marker will display all associated events in the details drawer rather than stranding occluded records.

Learned 2026-12-24 from smile-plzz/bangla-archive-map-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-24-enforce-coordinate-uniqueness-across-gazetteer-entities-to-p) · Evidence: https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49

## Normalize shorthand reference ranges before parsing tokenized citations

**In short:** Apply regex normalization passes that expand numeric ranges and prefixed sequences into explicit, comma-delimited ID lists prior to token splitting and lookup.

### Background

In structured archives and research maps, historical statements cite evidence using alphanumeric identifier tags such as `SRC-HIST-004`. During data compilation, automated build scripts parse these tags out of text strings to resolve metadata like URLs and titles, turning citations into numbered interactive links. Authors writing event summaries and competing accounts frequently write citations using human conventions: separating IDs with semicolons or brackets (`[SRC-CHR-004; SRC-CHR-005]`) or abbreviating repeated prefixes (`SRC-HIST-004, -008`). If a citation parser expects only full identifiers separated by standard whitespace or commas, shorthand references fail tokenization and render as raw text.

### What happened

In the archive map web application, 57 citation tags were failing to link properly, remaining visible as raw bracketed text such as `[SRC-CHR-004; SRC-CHR-005]`, while human shorthand like `SRC-HIST-004, -008` failed resolution. Furthermore, when bilingual translations were introduced, mismatched source references between English and Bengali threatened data consistency. In [pull request #1](https://github.com/smile-plzz/bangla-archive-map-web-app/pull/1), merged in commit [ca76c31](https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49), the build pipeline resolved the shorthand formats and converted raw tags into numbered links. The build was configured with automated unit test checks that fail if translated texts cite different sources from the English originals. While the original lesson suggested ranges like `SRC-011 to -015` were expanded, the repository material specifically documents resolving hyphenated prefix shorthand (`SRC-HIST-004, -008`) and semicolon delimiters.

### Why it happens

Citations in research databases often begin as human-authored prose in tabular datasets or translation tables like `data/translations/texts_bn.csv`. Authors naturally adopt abbreviated forms to save space and reduce repetitive typing. A naive parser tokenizes citation strings strictly on delimiters or matches a single regex pattern that requires the full ID prefix (`SRC-...`). When encountering shorthand suffixes like `-008` or semicolon-separated groupings, standard lookups in `sources.json` fail because `-008` is not a registered source key. Without a preprocessing step to normalize delimiters and re-attach prefixes, the parser ignores or invalidates incomplete tokens, leaving citations as plain text.

### What to do

Ensure that data compilation normalizes citation strings before looking up keys. In `data/translations/texts_bn.csv`, entries standardize on explicit source IDs and uniform delimiters:

```csv
EVT-1776-HIST-01,summary,"Resistance to Company revenue demands (SRC-HIST-004, SRC-HIST-008).","কোম্পানির রাজস্ব দাবির বিরুদ্ধে প্রতিরোধ (SRC-HIST-004, SRC-HIST-008)।",machine
EVT-2013-CHR-01,summary,"Villages attacked after an abduction rumour; 35+ houses burned, 277 looted [SRC-CHR-004; SRC-CHR-005].",অপহরণের গুজবের পর গ্রামে হামলা; ৩৫টির বেশি ঘর পোড়ানো ও ২৭৭টি লুট হয় [SRC-CHR-004; SRC-CHR-005]।,machine
```

Before dictionary lookup, parse both bracketed tags and delimited sequences, expanding abbreviated suffixes (like `-008` following `SRC-HIST-004`) back to their fully qualified identifiers. Add build validation to guarantee that localized texts cite the exact same set of resolved source keys as the source language.

### When it does not apply

Normalization rules depend on predictable naming conventions. If source IDs do not follow a fixed prefix structure (such as `SRC-LAYER-NUM`), prefix inheritance cannot safely determine what prefix an abbreviated suffix belongs to. Shorthand expansion also increases build-time validation complexity if source tags contain unintentional hyphens or minus signs within narrative prose.

### How to check

Run unit tests and build scripts against the dataset. Verify that the build succeeds and flags any mismatched citations between translations. In the user interface, inspect event drawers to ensure no tags appear as raw bracketed text like `[SRC-CHR-004; SRC-CHR-005]` or unlinked suffixes like `-008`, and confirm that every citation renders as an active, numbered link.

Learned 2026-12-24 from smile-plzz/bangla-archive-map-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-24-normalize-shorthand-reference-ranges-before-parsing-tokenize) · Evidence: https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49

## Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades

**In short:** In bundle budget verification scripts, catch oversized routes, extract their associated script tags from the prerendered HTML, gzip-measure each file individually, and log the sorted chunk list before exiting with non-zero status.

Major framework upgrades like Next.js 16 and React 19 increase baseline runtime script sizes by 30+ KB gzip per page, instantly breaking static bundle limits. Outputting individual chunk sizes when bundle checks fail allows developers to differentiate framework vendor bloat from accidental application regressions.

**Why it matters:** Without chunk-level visibility on failure, teams waste hours trying to optimise application code against an unachievable framework baseline.

**How to apply:** In bundle budget verification scripts, catch oversized routes, extract their associated script tags from the prerendered HTML, gzip-measure each file individually, and log the sorted chunk list before exiting with non-zero status.

Learned 2026-12-22 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-print-descending-chunk-breakdowns-when-ci-bundle-budgets-fai) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/fb3d7435ae6ac8345df49a758384fb95287cdf6e https://github.com/smile-plzz/research-journal-web-app/commit/f168060baafb2239a2d2a21ff105a6a42b125773

## Self-host variable web fonts to make scheduled CI builds offline-safe

**In short:** Configure local font loaders with woff2 variable font files and fallback stacks in global layout files rather than depending on remote dynamic font fetching.

Relying on external remote font loaders during scheduled GitHub Actions cron jobs causes build failures when upstream CDN endpoints experience transient outages. Local woff2 files loaded via font tools eliminate external dependencies.

**Why it matters:** Automated daily publishing pipelines fail unnecessarily when external font services throw parsing errors or network timeouts.

**How to apply:** Configure local font loaders with woff2 variable font files and fallback stacks in global layout files rather than depending on remote dynamic font fetching.

Learned 2026-12-15 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-self-host-variable-web-fonts-to-make-scheduled-ci-builds-off) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/aa928fc84603ebc2ece7ca6d0ad60d702430a947

## Enforce automated citation integrity checks during report assembly

**In short:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

By implementing scripts/assemble_report.py in behind-the-high, every cited source ID (Ax-Snn), claim ID (Ax-Cnnn), contradiction ID (X-nnn), and audit finding ID (AF-nnnn) is automatically validated against the SQLite database during report compilation. This caught missing or unresolving references immediately.

**Why it matters:** Manual bibliography maintenance inevitably leads to broken citations, orphan claims, and unverified figures slipping into final investigative reports.

**How to apply:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

Learned 2026-12-10 from smile-plzz/behind-the-high, smile-plzz/bangla-archive-map-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/2e55eafa43d9f014ddccb49026d2d281fdeff930 https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49

## Use pushedAt instead of updatedAt when measuring GitHub repository recency

**In short:** When querying GitHub GraphQL or REST endpoints (`repository` or `user.repositories`), select `pushedAt` instead of `updatedAt` to populate 'last updated' dates in documentation tables and activity reports.

GitHub's API updates the `updatedAt` timestamp whenever repository metadata, names, topics, or issue settings change, which distorts git recency metrics across unrelated repos. Filtering by `pushedAt` ensures that reported dates reflect actual code pushes to branches rather than administrative or metadata edits.

**Why it matters:** Relying on updatedAt causes bulk metadata edits (such as org-wide renames) to falsely flag stagnant repositories as recently active.

**How to apply:** When querying GitHub GraphQL or REST endpoints (`repository` or `user.repositories`), select `pushedAt` instead of `updatedAt` to populate 'last updated' dates in documentation tables and activity reports.

Learned 2026-12-04 from smile-plzz/smile-plzz. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-use-pushedat-instead-of-updatedat-when-measuring-github-repo) · Evidence: https://github.com/smile-plzz/smile-plzz/commit/461c37ddefaa2ed96d20e419d78b02c8c3e88902

## Verify public demo URLs with curl to catch auth redirects on primary domains

**In short:** Run `curl -s -o /dev/null -w "%{http_code}" -4 <url>` against all live demo links before publishing documentation to verify they return HTTP 200 rather than 307 or 401 redirects.

A deployment URL listed in a repository README might be protected behind authentication middleware even if the repo itself is public. Testing links with `curl -4` during verification surfaces HTTP 307 redirects to login pages, indicating that an alternative deployment alias or public preview deployment should be linked instead.

**Why it matters:** Linking to domains guarded by SSO or staging authentication locks external readers out of public showcase projects.

**How to apply:** Run `curl -s -o /dev/null -w "%{http_code}" -4 <url>` against all live demo links before publishing documentation to verify they return HTTP 200 rather than 307 or 401 redirects.

Learned 2026-12-04 from smile-plzz/smile-plzz. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-04-verify-public-demo-urls-with-curl-to-catch-auth-redirects-on) · Evidence: https://github.com/smile-plzz/smile-plzz/commit/461c37ddefaa2ed96d20e419d78b02c8c3e88902

## Sanitize LLM-generated markdown link syntax before publishing

**In short:** Implement a post-processing helper function using a regex like `text.replace(/\]\((https?:\/\/[^\s()\]]+)\]/g, ']($1)')` before serializing markdown content.

Language models frequently close markdown anchor tags with a mismatched square bracket instead of a parenthesis, resulting in broken links like [text](url]. Adding a regex replacement step in the post-processing script catches and fixes this syntax error automatically.

**Why it matters:** Unfixed markdown link closures break rendered anchor tags across generated blog posts and documentation.

**How to apply:** Implement a post-processing helper function using a regex like `text.replace(/\]\((https?:\/\/[^\s()\]]+)\]/g, ']($1)')` before serializing markdown content.

Learned 2026-12-02 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-sanitize-llm-generated-markdown-link-syntax-before-publishin) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/4b6dae22f233e806d1dea8b39c2102409821ee51

## Preserve existing entry numbers when updating generated posts

**In short:** Explicitly check `existing?.kind === 'learning' && existing.entryNumber` before falling back to calculating the max entry number across other posts.

When automated generation scripts update existing entries or regenerate drafts, falling back to default template numbers can corrupt sequence counts. Checking whether an existing file is a fully realized entry rather than a blank template maintains correct sequential numbering.

**Why it matters:** Index disruptions and incorrect entry numbers confuse readers and break chronological tracking.

**How to apply:** Explicitly check `existing?.kind === 'learning' && existing.entryNumber` before falling back to calculating the max entry number across other posts.

Learned 2026-12-02 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-02-preserve-existing-entry-numbers-when-updating-generated-post) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/4b6dae22f233e806d1dea8b39c2102409821ee51

## Dynamically discover API models instead of hardcoding aliases

**In short:** Query the provider model list API, filter by supported actions (generateContent), rank by version/tier, and fall back gracefully.

Hardcoding model aliases like gemini-pro-latest or gemini-flash-latest often results in 404 errors on restricted API keys. By iterating over client.models.list() and filtering for text generation capabilities, the pipeline successfully resolves valid models at runtime.

**Why it matters:** Hardcoded model aliases break silently when key permissions change or deprecations occur, halting automated pipelines.

**How to apply:** Query the provider model list API, filter by supported actions (generateContent), rank by version/tier, and fall back gracefully.

Learned 2026-12-01 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-dynamically-discover-api-models-instead-of-hardcoding-aliase) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/e488be566ff11b8853af0d40900a555b86d605ff

## Strip timestamps from JSON data before checking git diffs in scheduled syncs

**In short:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.

Scheduled sync jobs that regenerate metadata files containing generatedAt or updatedAt timestamps will produce dirty git trees on every run even when underlying content is unchanged. Recursively stripping timestamp keys before comparison allows automated workflows to skip unnecessary commits and redeploys.

**Why it matters:** Without timestamp filtering, automated cron jobs flood git history with noisy timestamp-only commits and waste CI/CD build minutes.

**How to apply:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.

Learned 2026-12-01 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-strip-timestamps-from-json-data-before-checking-git-diffs-in) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/2e10c57da43d025a18b4b101c036217337d52109 https://github.com/smile-plzz/research-journal-web-app/commit/048929ee80a7f3010f1d391b1598fd6bcc890ec1

## Exclude URLs and kebab-case slugs from secret scanning patterns

**In short:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.

Broad length-based regex patterns designed to catch API secrets will frequently trigger false positives on commit SHAs inside GitHub URLs and kebab-case lesson IDs. Inspecting surrounding context via an isBenign helper prevents these false matches from breaking publishing workflows.

**Why it matters:** False-positive secret matches cause automated publishing workflows to fail unexpectedly without exposing actual credentials.

**How to apply:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.

Learned 2026-12-01 from smile-plzz/hermes-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-01-exclude-urls-and-kebab-case-slugs-from-secret-scanning-patte) · Evidence: https://github.com/smile-plzz/hermes-journal-web-app/commit/c3ce5b571d9d3b8f695444253f82bfbdd09d92a1 https://github.com/smile-plzz/hermes-journal-web-app/commit/8681bc8c9855b0d20fb24ae2b07c59f21dc68c97
