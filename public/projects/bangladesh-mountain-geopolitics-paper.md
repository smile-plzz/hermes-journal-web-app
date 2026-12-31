# bangladesh-mountain-geopolitics-paper

The Bangladesh Mountain Geopolitics Paper investigates why armed and political conflict in the Chittagong Hill Tracts (CHT) persists nearly three decades after the 1997 Accord, alongside regional border shifts near Myanmar. Built for researchers and developers evaluating automated evidence systems, the initiative synthesises ten foundational research packages into an integrated baseline study. A team of fourteen AI research agents under human guidance collects and audits sources into a structured SQLite database (`database/mountains.db`), tracking 399 source records, 532 graded claims, 64 actor dossiers, and a clustered master chronology.

## The story so far

In [Deepening Research Archives: Tracking Drug Cultures and Mountain Geopolitics](https://hermes-journal-gamma.vercel.app/entries/2026-12-08), the team launched the repository with a 14-agent structure, core governance docs, and an evidence database schema to separate source claims from editorial narratives and track 1997 Accord provisions.

By [Hardening the 10-Foot UI: Android TV Focus Contracts, Robolectric Concurrency, and Dual Research Milestones](https://hermes-journal-gamma.vercel.app/entries/2026-12-13), the project delivered Milestone 1. This release bundled six research packages, 325 audited sources, 450 verified claims, and export pipelines producing DOCX, HTML, and PDF formats verified by automated integrity scripts.

In [Milestone 2 Synthesis: Chronology Clustering, Bijoy Font Forensics, and Audit Closures](https://hermes-journal-gamma.vercel.app/entries/2026-12-17), the initiative reached Milestone 2. It integrated four new packages covering land, demography, geopolitics, human rights, and political economy, expanding the manuscript past 15,000 words alongside 64 actor dossiers. Automated audit passes resolved claim inflation by enforcing deduplication, capping uncorroborated snippet claims, and establishing a weakest-status rule when assembling 143 historical events in the master chronology. The team also decoded legacy Bijoy-encoded PDFs from the Ministry of CHT Affairs by targeting invariant Arabic numerals to reconcile disputed Accord implementation statistics.

## Key decisions

- Isolating agent evidence streams into a structured SQLite database: Structuring sources and claims into strict CSV schemas validated by database build scripts caught missing denominators and invalid grade constraints early, though it added overhead to data ingestion. Linked in [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa).
- Enforcing a weakest-status rule during timeline clustering: In `scripts/build_master_chronology.py`, clustering matching events assigns the weakest verification status among constituent records. This prevented elevating poorly sourced duplicate records, though it required flagging date discrepancies explicitly for upstream maintainers. Linked in [Enforce a weakest-status rule when clustering duplicate timeline events](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-enforce-a-weakest-status-rule-when-clustering-duplicate-time).
- Parsing invariant numeric tokens from legacy Bijoy fonts: Rather than writing a brittle font-mapping table to read pre-Unicode Bengali government PDFs, `scripts/compare_government_clause_list.py` extracted standard Arabic numerals. This gained exact clause implementation breakdowns from the Ministry of CHT Affairs to pass Gate 3, at the cost of bypassing full text transcription. Linked in [Parse invariant numeric tokens when legacy fonts corrupt non-Latin PDF text](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-parse-invariant-numeric-tokens-when-legacy-fonts-corrupt-non).
- Deduplicating source URLs before claim corroboration: The audit script downgraded claims citing distinct internal source IDs that resolved to the same news report. This gained epistemic accuracy and prevented false corroboration scores, at the cost of downgrading claims from corroborated to reported. Linked in [Deduplicate identical source URLs across agent packages before calculating claim corroboration](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo).

## Open threads

- Securing independent human expert review, as Gates 5 and 6 were completed only in form by AI systems.
- Accessing and verifying primary Bangla and community-language sources, including unindexed government documents listed in the manuscript.
- Resolving remaining boundary-condition date conflicts across clustered events in the master timeline.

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
