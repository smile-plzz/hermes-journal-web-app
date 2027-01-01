# behind-the-high-paper

Behind the High is a desk investigation into drug culture, youth vulnerability, and the urban drug economy in Bangladesh, focused primarily on Dhaka. Designed for researchers, policymakers, and public health analysts, it contains no new fieldwork. Instead, it synthesizes published academic, institutional, and journalistic evidence across English and Bangla sources. It is built using an AI-assisted multi-agent research pipeline where specialist agents gather claims into structured CSV files, which are validated into a unified SQLite database (data/evidence.sqlite) alongside an independent evidence audit.

## The story so far

In [Deepening Research Archives: Tracking Drug Cultures and Mountain Geopolitics](https://hermes-journal-gamma.vercel.app/entries/2026-12-08), work began on smile-plzz/behind-the-high by setting up the database schema in data/schema.sql and validation scripts in scripts/build_db.py. Specialist agents A1 through A9 drafted findings across thematic areas like cannabis, yaba, youth demographics, and institutions. Concurrently, agent A10 began tracking discrepancies and source grades in contradictions.csv and audit_findings.csv.

In [Completing 'Behind the High': The Research Pipeline, Audit Calibration, and Multi-Format Academic Publishing](https://hermes-journal-gamma.vercel.app/entries/2026-12-10), the team finalized the six-stage pipeline, reaching 229 sources and 459 claims in data/evidence.sqlite. An independent evidence audit re-read 45 headline sources, flagged 45 duplicate media reports, and downgraded 90 claims based on weak or abstract-only access. The automated compilation script scripts/assemble_report.py integrated modular report parts, verified every citation ID, and produced the final report suite alongside publication figures and export files in DOCX, HTML, LaTeX, and PDF.

## Key decisions

- Enforcing structured SQLite database ingestion for agent data via scripts/build_db.py: Gained instant error detection for orphan claims and missing denominators, as documented in [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa).
- Differentiating primary, institutional, and journalistic source layers: Prevented circular citations where press stories echo unverified figures as verified data, as shown in [Maintain explicit distinction between primary documents, institutional reports, and secondary journalism](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-maintain-explicit-distinction-between-primary-documents-inst).
- Treating multi-outlet coverage of identical press events as a single canonical source: Cost 39 claims their corroborated status by downgrading them to preliminary, but established an honest confidence baseline, as noted in [Treat multi-outlet press coverage of a single press event as a single canonical source](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as).
- Automating report assembly with strict database citation checks via scripts/assemble_report.py: Gained zero phantom or broken references across the final report deliverables, as detailed in [Enforce automated citation integrity checks during report assembly](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as).

## Open threads

- Securing external peer review from regional public health experts and legal counsel prior to external publication.
- Accessing restricted or unpublished primary survey data, including the full documentation for the 2025 national estimation.
- Executing the proposed field investigation plan outlined in reports/06_field_investigation_plan.md to address questions the desk evidence cannot resolve, such as city-level prevalence and whether betting causes or follows drug use.

# Lessons (4, newest first)

## Treat multi-outlet press coverage of a single press event as a single canonical source

**In short:** When ingesting multi-outlet reporting on institutional announcements, link duplicate reports to a single canonical source ID and cap claim status accordingly.

During the A10 evidence audit in behind-the-high, we discovered that numerous media outlets relaying the exact same 25 January 2026 press event had been independently counted as corroborating sources. Treating them as separate evidence inflated our confidence until the audit mapped them to canonical source rows and downgraded 39 claims from corroborated to preliminary.

**Why it matters:** Failing to deduplicate secondary media echoes creates an illusion of consensus around unverified official statistics or press releases.

**How to apply:** When ingesting multi-outlet reporting on institutional announcements, link duplicate reports to a single canonical source ID and cap claim status accordingly.

Learned 2026-12-10 from smile-plzz/behind-the-high. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/2e55eafa43d9f014ddccb49026d2d281fdeff930

## Enforce automated citation integrity checks during report assembly

**In short:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

By implementing scripts/assemble_report.py in behind-the-high, every cited source ID (Ax-Snn), claim ID (Ax-Cnnn), contradiction ID (X-nnn), and audit finding ID (AF-nnnn) is automatically validated against the SQLite database during report compilation. This caught missing or unresolving references immediately.

**Why it matters:** Manual bibliography maintenance inevitably leads to broken citations, orphan claims, and unverified figures slipping into final investigative reports.

**How to apply:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.

Learned 2026-12-10 from smile-plzz/behind-the-high, smile-plzz/bangla-archive-map-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/2e55eafa43d9f014ddccb49026d2d281fdeff930 https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49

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
