# behind-the-high-paper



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
