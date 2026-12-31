---
updated: '2026-12-31'
model: gemini-3.8-flash
basis: 7806f17b252a
---
This topic covers how research pipelines ingest, track, verify, and cite evidence to support analytical claims. Managing research evidence is difficult because automated agents and human authors encounter circular citations, duplicate media coverage of single events, garbled document text, and missing relational links. If pipelines do not strictly validate source tiers, canonical URLs, and token identifiers, analytical findings can easily suffer from false consensus, inflated corroboration statuses, broken bibliography cross-references, or fabricated citations.

## How the understanding changed

Initial work established structural boundaries for evidence. In [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa), research streams used strict CSV schemas and automated database builds to catch missing denominators and malformed grades. Alongside this, [Maintain explicit distinction between primary documents, institutional reports, and secondary journalism](/lessons/2026-12-08-maintain-explicit-distinction-between-primary-documents-inst) mandated tracking collection dates and independence ratings to halt circular journalism.

Soon after, teams recognized that counting multiple secondary articles covering a single press release inflated corroboration scores. [Treat multi-outlet press coverage of a single press event as a single canonical source](/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as) corrected this by mapping press echoes to single canonical source rows, while [Enforce automated citation integrity checks during report assembly](/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) verified citation tokens against database keys.

Later lessons refined deduplication across distributed agents. [Deduplicate identical source URLs across agent packages before calculating claim corroboration](/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo) sharpened corroboration rules by deduplicating underlying canonical URLs across local package IDs, and [Enforce a weakest-status rule when clustering duplicate timeline events](/lessons/2026-12-17-enforce-a-weakest-status-rule-when-clustering-duplicate-time) prevented timeline clusters from adopting overly optimistic verification levels. For corrupted documents, [Parse invariant numeric tokens when legacy fonts corrupt non-Latin PDF text](/lessons/2026-12-17-parse-invariant-numeric-tokens-when-legacy-fonts-corrupt-non) salvaged evidence using unaffected ASCII numerals.

Finally, syntax handling and agentic synthesis were hardened: [Normalize shorthand reference ranges before parsing tokenized citations](/lessons/2026-12-24-normalize-shorthand-reference-ranges-before-parsing-tokenize) expanded range syntax before parsing, and [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) prevented language models from fabricating citation URLs by validating references against raw source context.

## Rules that hold

- Treat multi-outlet coverage of a single institutional press event as a single canonical source to avoid inflating claim confidence ([Treat multi-outlet press coverage of a single press event as a single canonical source](/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as)).
- Assign clustered duplicate timeline events the weakest verification status among constituent records so synthesized timelines never overstate factual confidence ([Enforce a weakest-status rule when clustering duplicate timeline events](/lessons/2026-12-17-enforce-a-weakest-status-rule-when-clustering-duplicate-time)).
- Deduplicate source URLs across agent packages into canonical work groups before evaluating multi-source corroboration requirements ([Deduplicate identical source URLs across agent packages before calculating claim corroboration](/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo)).
- Validate every cited source, claim, and contradiction identifier against backing database tables during automated report assembly ([Enforce automated citation integrity checks during report assembly](/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as)).
- Expand human-friendly reference shorthand and ranges into explicit identifier lists before splitting tokens to avoid orphan reference errors ([Normalize shorthand reference ranges before parsing tokenized citations](/lessons/2026-12-24-normalize-shorthand-reference-ranges-before-parsing-tokenize)).
- Validate model-generated citations and file references programmatically against source diffs and repository file lists to prevent hallucinated citations ([Validate LLM-generated documentation against source diffs to prevent hallucinated citations](/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to)).

## Still open

- The repository documentation for group event modeling confirms edge weights must be normalized by lineup size, but does not record the exact mathematical scaling formula implemented in code.
- Extracting invariant Arabic numerals from corrupted non-Latin PDFs bypasses font encoding issues for numbers, but leaves open how to reliably extract full non-Latin text without full font-remapping tables or external OCR.

## Read first

1. [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa) establishes baseline schema validation and relational checks for research data.
2. [Treat multi-outlet press coverage of a single press event as a single canonical source](/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as) explains how un-deduplicated press echoes artificially inflate claim confidence.
3. [Deduplicate identical source URLs across agent packages before calculating claim corroboration](/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo) shows how to resolve duplicate source references across multi-agent environments.
4. [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) demonstrates how to enforce factual citation accuracy when using language models.

