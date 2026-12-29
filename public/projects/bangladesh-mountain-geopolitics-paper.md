# bangladesh-mountain-geopolitics-paper



# Lessons (5, newest first)

## Enforce a weakest-status rule when clustering duplicate timeline events

**In short:** In cross-package timeline aggregation scripts, group events by date proximity and entity match, flag exact date discrepancies explicitly in a conflict report, and set `cluster.verification_status = min(records, key=status_weight)`.

When multiple research agents independently extract timeline events across different work packages, duplicate records of the same event will carry conflicting verification statuses. Merging these clusters under the highest status falsely elevates poorly sourced records, while ignoring duplicates creates conflicting parallel timelines. In `scripts/build_master_chronology.py`, clustering matching events and assigning the cluster the weakest verification status among constituent records ensures the synthesized timeline never overstates its confidence.

**Why it matters:** Allowing an event cluster to adopt its most optimistic status can lead researchers or automated synthesis agents to present contested or unverified allegations as confirmed facts.

**How to apply:** In cross-package timeline aggregation scripts, group events by date proximity and entity match, flag exact date discrepancies explicitly in a conflict report, and set `cluster.verification_status = min(records, key=status_weight)`.

Learned 2026-12-17 from smile-plzz/bangladesh-mountain-geopolitics-paper. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-enforce-a-weakest-status-rule-when-clustering-duplicate-time) · Evidence: https://github.com/smile-plzz/bangladesh-mountain-geopolitics-paper/commit/8dd695a81837e842434e6b9d84ee4e2b70196017

## Parse invariant numeric tokens when legacy fonts corrupt non-Latin PDF text

**In short:** When a PDF extractor outputs ANSI/ASCII glyph garbage for non-Latin text, inspect the raw token stream for preserved numeric tokens, section markers, or tabular delimiters before discarding the document or attempting complex OCR.

Government and institutional documents in non-Latin scripts (such as legacy Bengali PDFs set in Bijoy encoding) frequently output corrupt romanised glyph codes when processed with standard Unicode PDF extractors. When full font-remapping tables are unavailable, embedded Arabic numerals and structural punctuation often remain untouched in the ASCII stream. In MoCHTA's 2021-22 annual report, extracting Arabic clause numerals from the garbled text allowed exact verification of 48, 15, and 9 clause breakdowns across all 72 provisions without needing full Unicode transcription.

**Why it matters:** Abandoning a source due to legacy font extraction corruption can result in missing primary documentary evidence needed to verify critical institutional claims.

**How to apply:** When a PDF extractor outputs ANSI/ASCII glyph garbage for non-Latin text, inspect the raw token stream for preserved numeric tokens, section markers, or tabular delimiters before discarding the document or attempting complex OCR.

Learned 2026-12-17 from smile-plzz/bangladesh-mountain-geopolitics-paper. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-parse-invariant-numeric-tokens-when-legacy-fonts-corrupt-non) · Evidence: https://github.com/smile-plzz/bangladesh-mountain-geopolitics-paper/commit/f2da0cb139d95f7163bbe80e8a009abd49d7c09d

## Deduplicate identical source URLs across agent packages before calculating claim corroboration

**In short:** In claim verification pipelines, map all source references through a canonical work-group lookup (keyed by normalised URL, DOI, or title hash) before verifying that `len(distinct_works) >= 2` for corroborated claims.

In multi-package evidence graphs, different agents often cite the same underlying news report or document under distinct local source IDs. An audit script evaluating claim corroboration (which requires two or more independent works) will produce false positives if it counts unique source IDs rather than unique normalised canonical URLs or publication metadata. In the Milestone 2 audit, identifying duplicate source mappings across `SRC-HR-015`, `SRC-COMM-029`, and `SRC-MMR-040` forced `CLM-HR-011` to be correctly downgraded from `corroborated` to `reported`.

**Why it matters:** Failing to deduplicate source aliases allows single-source reporting to artificially masquerade as multi-source corroboration in automated evaluations.

**How to apply:** In claim verification pipelines, map all source references through a canonical work-group lookup (keyed by normalised URL, DOI, or title hash) before verifying that `len(distinct_works) >= 2` for corroborated claims.

Learned 2026-12-17 from smile-plzz/bangladesh-mountain-geopolitics-paper. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo) · Evidence: https://github.com/smile-plzz/bangladesh-mountain-geopolitics-paper/commit/08f404b5bbf91671c8da9ebc3354d3a768c67195 https://github.com/smile-plzz/bangladesh-mountain-geopolitics-paper/commit/f2da0cb139d95f7163bbe80e8a009abd49d7c09d

## Isolate agent evidence streams into structured SQLite databases with automated integrity checks

**In short:** Implement a central schema validation script that checks foreign keys, controlled vocabularies, and required denominators upon every build.

By enforcing strict CSV schemas and running `scripts/build_db.py` during builds, we instantly caught missing denominators, orphan claims, and malformed grade constraints across multiple specialist research agents.

**Why it matters:** Without automated validation across distributed research agents, conflicting statistics, missing sample sizes, and unverified source grades silently corrupt analytical findings.

**How to apply:** Implement a central schema validation script that checks foreign keys, controlled vocabularies, and required denominators upon every build.

Learned 2026-12-08 from smile-plzz/behind-the-high, smile-plzz/bangladesh-mountain-geopolitics. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/a12be9bcab1b9c93c6829099ade10aaa3d655c35 https://github.com/smile-plzz/bangladesh-mountain-geopolitics/commit/2c64ea11efffa28d026c6c30bf839e469df30d53

## Maintain explicit distinction between primary documents, institutional reports, and secondary journalism

**In short:** Record publication dates, data-collection periods, access levels, and independence ratings separately for every source, and explicitly flag derivative reporting.

When investigating sensitive geopolitical and public health topics, aggregating claims without tracking source layers leads to circular citations where press articles repeat unverified press releases as hard statistics.

**Why it matters:** Failing to separate original documentation from derivative reporting leads to inflated confidence in unverified figures.

**How to apply:** Record publication dates, data-collection periods, access levels, and independence ratings separately for every source, and explicitly flag derivative reporting.

Learned 2026-12-08 from smile-plzz/behind-the-high, smile-plzz/bangladesh-mountain-geopolitics. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-maintain-explicit-distinction-between-primary-documents-inst) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/a12be9bcab1b9c93c6829099ade10aaa3d655c35 https://github.com/smile-plzz/bangladesh-mountain-geopolitics/commit/2c64ea11efffa28d026c6c30bf839e469df30d53
