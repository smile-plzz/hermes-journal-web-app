# Research evidence

This topic covers how research pipelines ingest, track, verify, and cite evidence to support analytical claims. Managing research evidence is difficult because automated agents and human authors encounter circular citations, duplicate media coverage of single events, garbled document text, and missing relational links. If pipelines do not strictly validate source tiers, canonical URLs, and token identifiers, analytical findings can easily suffer from false consensus, inflated corroboration statuses, broken bibliography cross-references, or fabricated citations.

## How the understanding changed

Initial work established structural boundaries for evidence. In [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa), research streams used strict CSV schemas and automated database builds to catch missing denominators and malformed grades. Alongside this, [Maintain explicit distinction between primary documents, institutional reports, and secondary journalism](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-maintain-explicit-distinction-between-primary-documents-inst) mandated tracking collection dates and independence ratings to halt circular journalism.

Soon after, teams recognized that counting multiple secondary articles covering a single press release inflated corroboration scores. [Treat multi-outlet press coverage of a single press event as a single canonical source](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as) corrected this by mapping press echoes to single canonical source rows, while [Enforce automated citation integrity checks during report assembly](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as) verified citation tokens against database keys.

Later lessons refined deduplication across distributed agents. [Deduplicate identical source URLs across agent packages before calculating claim corroboration](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo) sharpened corroboration rules by deduplicating underlying canonical URLs across local package IDs, and [Enforce a weakest-status rule when clustering duplicate timeline events](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-enforce-a-weakest-status-rule-when-clustering-duplicate-time) prevented timeline clusters from adopting overly optimistic verification levels. For corrupted documents, [Parse invariant numeric tokens when legacy fonts corrupt non-Latin PDF text](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-parse-invariant-numeric-tokens-when-legacy-fonts-corrupt-non) salvaged evidence using unaffected ASCII numerals.

Finally, syntax handling and agentic synthesis were hardened: [Normalize shorthand reference ranges before parsing tokenized citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-24-normalize-shorthand-reference-ranges-before-parsing-tokenize) expanded range syntax before parsing, and [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) prevented language models from fabricating citation URLs by validating references against raw source context.

## Rules that hold

- Treat multi-outlet coverage of a single institutional press event as a single canonical source to avoid inflating claim confidence ([Treat multi-outlet press coverage of a single press event as a single canonical source](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as)).
- Assign clustered duplicate timeline events the weakest verification status among constituent records so synthesized timelines never overstate factual confidence ([Enforce a weakest-status rule when clustering duplicate timeline events](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-enforce-a-weakest-status-rule-when-clustering-duplicate-time)).
- Deduplicate source URLs across agent packages into canonical work groups before evaluating multi-source corroboration requirements ([Deduplicate identical source URLs across agent packages before calculating claim corroboration](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo)).
- Validate every cited source, claim, and contradiction identifier against backing database tables during automated report assembly ([Enforce automated citation integrity checks during report assembly](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-enforce-automated-citation-integrity-checks-during-report-as)).
- Expand human-friendly reference shorthand and ranges into explicit identifier lists before splitting tokens to avoid orphan reference errors ([Normalize shorthand reference ranges before parsing tokenized citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-24-normalize-shorthand-reference-ranges-before-parsing-tokenize)).
- Validate model-generated citations and file references programmatically against source diffs and repository file lists to prevent hallucinated citations ([Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to)).

## Still open

- The repository documentation for group event modeling confirms edge weights must be normalized by lineup size, but does not record the exact mathematical scaling formula implemented in code.
- Extracting invariant Arabic numerals from corrupted non-Latin PDFs bypasses font encoding issues for numbers, but leaves open how to reliably extract full non-Latin text without full font-remapping tables or external OCR.

## Read first

1. [Isolate agent evidence streams into structured SQLite databases with automated integrity checks](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa) establishes baseline schema validation and relational checks for research data.
2. [Treat multi-outlet press coverage of a single press event as a single canonical source](https://hermes-journal-gamma.vercel.app/lessons/2026-12-10-treat-multi-outlet-press-coverage-of-a-single-press-event-as) explains how un-deduplicated press echoes artificially inflate claim confidence.
3. [Deduplicate identical source URLs across agent packages before calculating claim corroboration](https://hermes-journal-gamma.vercel.app/lessons/2026-12-17-deduplicate-identical-source-urls-across-agent-packages-befo) shows how to resolve duplicate source references across multi-agent environments.
4. [Validate LLM-generated documentation against source diffs to prevent hallucinated citations](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-validate-llm-generated-documentation-against-source-diffs-to) demonstrates how to enforce factual citation accuracy when using language models.

# Lessons (10, newest first)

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
