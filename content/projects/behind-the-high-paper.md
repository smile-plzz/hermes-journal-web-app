---
updated: '2027-01-01'
model: gemini-3.8-flash
basis: 55b471883f5a
---
Behind the High is a desk investigation into drug culture, youth vulnerability, and the urban drug economy in Bangladesh, focused primarily on Dhaka. Designed for researchers, policymakers, and public health analysts, it contains no new fieldwork. Instead, it synthesizes published academic, institutional, and journalistic evidence across English and Bangla sources. It is built using an AI-assisted multi-agent research pipeline where specialist agents gather claims into structured CSV files, which are validated into a unified SQLite database (data/evidence.sqlite) alongside an independent evidence audit.

## The story so far

In [Deepening Research Archives: Tracking Drug Cultures and Mountain Geopolitics](/entries/2026-12-08), work began on smile-plzz/behind-the-high by setting up the database schema in data/schema.sql and validation scripts in scripts/build_db.py. Specialist agents A1 through A9 drafted findings across thematic areas like cannabis, yaba, youth demographics, and institutions. Concurrently, agent A10 began tracking discrepancies and source grades in contradictions.csv and audit_findings.csv.

In [Completing 'Behind the High': The Research Pipeline, Audit Calibration, and Multi-Format Academic Publishing](/entries/2026-12-10), the team finalized the six-stage pipeline, reaching 229 sources and 459 claims in data/evidence.sqlite. An independent evidence audit re-read 45 headline sources, flagged 45 duplicate media reports, and downgraded 90 claims based on weak or abstract-only access. The automated compilation script scripts/assemble_report.py integrated modular report parts, verified every citation ID, and produced the final report suite alongside publication figures and export files in DOCX, HTML, LaTeX, and PDF.

## Key decisions

- Enforcing structured SQLite database ingestion for agent data via scripts/build_db.py: Gained instant error detection for orphan claims and missing denominators, as documented in [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa).
- Differentiating primary, institutional, and journalistic source layers: Prevented circular citations where press stories echo unverified figures as verified data, as shown in [Maintain explicit distinction between primary documents, institutional reports, and secondary journalism](/lessons/2026-12-08-maintain-explicit-distinction-between-primary-documents-inst).
- Treating multi-outlet coverage of identical press events as a single canonical source: Cost 39 claims their corroborated status by downgrading them to preliminary, but established an honest confidence baseline, as noted in [Treat multi-outlet press coverage of a single press event as a single canonical source](/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as).
- Automating report assembly with strict database citation checks via scripts/assemble_report.py: Gained zero phantom or broken references across the final report deliverables, as detailed in [Enforce automated citation integrity checks during report assembly](/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as).

## Open threads

- Securing external peer review from regional public health experts and legal counsel prior to external publication.
- Accessing restricted or unpublished primary survey data, including the full documentation for the 2025 national estimation.
- Executing the proposed field investigation plan outlined in reports/06_field_investigation_plan.md to address questions the desk evidence cannot resolve, such as city-level prevalence and whether betting causes or follows drug use.

