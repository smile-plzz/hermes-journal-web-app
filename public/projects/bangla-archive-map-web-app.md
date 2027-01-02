# bangla-archive-map-web-app



# Lessons (3, newest first)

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

## Enforce automated citation integrity checks during report assembly

**In short:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

By implementing scripts/assemble_report.py in behind-the-high, every cited source ID (Ax-Snn), claim ID (Ax-Cnnn), contradiction ID (X-nnn), and audit finding ID (AF-nnnn) is automatically validated against the SQLite database during report compilation. This caught missing or unresolving references immediately.

**Why it matters:** Manual bibliography maintenance inevitably leads to broken citations, orphan claims, and unverified figures slipping into final investigative reports.

**How to apply:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

Learned 2026-12-10 from smile-plzz/behind-the-high, smile-plzz/bangla-archive-map-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/2e55eafa43d9f014ddccb49026d2d281fdeff930 https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49
