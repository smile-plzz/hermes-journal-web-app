---
updated: '2026-12-31'
model: gemini-3.8-flash
basis: 5c056e373acf
---
The Bangladesh Mountain Geopolitics Paper investigates why armed and political conflict in the Chittagong Hill Tracts (CHT) persists nearly three decades after the 1997 Accord, alongside regional border shifts near Myanmar. Built for researchers and developers evaluating automated evidence systems, the initiative synthesises ten foundational research packages into an integrated baseline study. A team of fourteen AI research agents under human guidance collects and audits sources into a structured SQLite database (`database/mountains.db`), tracking 399 source records, 532 graded claims, 64 actor dossiers, and a clustered master chronology.

## The story so far

In [Deepening Research Archives: Tracking Drug Cultures and Mountain Geopolitics](/entries/2026-12-08), the team launched the repository with a 14-agent structure, core governance docs, and an evidence database schema to separate source claims from editorial narratives and track 1997 Accord provisions.

By [Hardening the 10-Foot UI: Android TV Focus Contracts, Robolectric Concurrency, and Dual Research Milestones](/entries/2026-12-13), the project delivered Milestone 1. This release bundled six research packages, 325 audited sources, 450 verified claims, and export pipelines producing DOCX, HTML, and PDF formats verified by automated integrity scripts.

In [Milestone 2 Synthesis: Chronology Clustering, Bijoy Font Forensics, and Audit Closures](/entries/2026-12-17), the initiative reached Milestone 2. It integrated four new packages covering land, demography, geopolitics, human rights, and political economy, expanding the manuscript past 15,000 words alongside 64 actor dossiers. Automated audit passes resolved claim inflation by enforcing deduplication, capping uncorroborated snippet claims, and establishing a weakest-status rule when assembling 143 historical events in the master chronology. The team also decoded legacy Bijoy-encoded PDFs from the Ministry of CHT Affairs by targeting invariant Arabic numerals to reconcile disputed Accord implementation statistics.

## Key decisions

- Isolating agent evidence streams into a structured SQLite database: Structuring sources and claims into strict CSV schemas validated by database build scripts caught missing denominators and invalid grade constraints early, though it added overhead to data ingestion. Linked in [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa).
- Enforcing a weakest-status rule during timeline clustering: In `scripts/build_master_chronology.py`, clustering matching events assigns the weakest verification status among constituent records. This prevented elevating poorly sourced duplicate records, though it required flagging date discrepancies explicitly for upstream maintainers. Linked in [Enforce a weakest-status rule when clustering duplicate timeline events](/lessons/2026-12-17-enforce-a-weakest-status-rule-when-clustering-duplicate-time).
- Parsing invariant numeric tokens from legacy Bijoy fonts: Rather than writing a brittle font-mapping table to read pre-Unicode Bengali government PDFs, `scripts/compare_government_clause_list.py` extracted standard Arabic numerals. This gained exact clause implementation breakdowns from the Ministry of CHT Affairs to pass Gate 3, at the cost of bypassing full text transcription. Linked in [Parse invariant numeric tokens when legacy fonts corrupt non-Latin PDF text](/lessons/2026-12-17-parse-invariant-numeric-tokens-when-legacy-fonts-corrupt-non).
- Deduplicating source URLs before claim corroboration: The audit script downgraded claims citing distinct internal source IDs that resolved to the same news report. This gained epistemic accuracy and prevented false corroboration scores, at the cost of downgrading claims from corroborated to reported. Linked in [Deduplicate identical source URLs across agent packages before calculating claim corroboration](/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo).

## Open threads

- Securing independent human expert review, as Gates 5 and 6 were completed only in form by AI systems.
- Accessing and verifying primary Bangla and community-language sources, including unindexed government documents listed in the manuscript.
- Resolving remaining boundary-condition date conflicts across clustered events in the master timeline.

