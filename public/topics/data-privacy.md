# Data and privacy



# Lessons (10, newest first)

## Split longitude bounding predicates in SQL when query geometries cross the antimeridian

**In short:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.

When a bounding box or polygon intersects the 180° antimeridian (international date line), the western longitude boundary can be numerically greater than the eastern boundary (for example, west = 175°, east = -175°). A standard SQL clause `BETWEEN minLon AND maxLon` evaluates to false for all records. Splitting the query into `(($west <= $east AND lon BETWEEN $west AND $east) OR ($west > $east AND (lon >= $west OR lon <= $east)))` allows database B-tree indexes to match candidates across the seam prior to evaluating high-precision polygon containment functions.

**Why it matters:** Without disjunctive longitude evaluation across the antimeridian, spatial filter queries across the Pacific or user-drawn global selections return empty record sets.

**How to apply:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-split-longitude-bounding-predicates-in-sql-when-query-geomet) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/bfed838e88b1f57b43bbefa8f4df686870a74e81 https://github.com/smile-plzz/Luma-windows-software/commit/00d4b00ea722a2b78df2c3883b85201c393bc545

## Normalize hypergraph clique projections by event size to prevent modularity collapse

**In short:** When projecting bipartite or hypergraph event data into pairwise adjacency graphs, scale each edge weight by 1 / (k - 1) or 2 / (k * (k - 1)) where k is the group size.

Projecting multi-entity events (such as concert bills or co-authorship rosters) into pairwise network edges creates k*(k-1)/2 edges for an event of size k. In the Bangladesh music evolution dataset, a single 12-act bill contributed 66 edges, which depressed observed Louvain modularity from 0.428 to 0.159. Weighting edge contributions inversely against event cardinality prevents large shared events from dominating community detection.

**Why it matters:** Failing to normalize hypergraph projections causes large group events to distort clustering metrics and obscure real subcultural modularity.

**How to apply:** When projecting bipartite or hypergraph event data into pairwise adjacency graphs, scale each edge weight by 1 / (k - 1) or 2 / (k * (k - 1)) where k is the group size.

Learned 2026-12-27 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-27-normalize-hypergraph-clique-projections-by-event-size-to-pre) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/276c3fa66a773103184dee13bfc78b3b84538d06

## Pin active track pointers and preserve back-stacks during playlist shuffles

**In short:** In media queue stores, split or lock the played history partition before applying Fisher-Yates permutations to the unplayed queue, preserving the current index pointer.

Shuffling a playback queue in place often causes off-by-one errors or breaks backward traversal if the currently playing item is moved or history is lost. Tracklist solves this by computing a Fisher-Yates permutation across upcoming items while anchoring the active track index, ensuring that pressing 'Previous' continues walking backward through the exact heard history.

**Why it matters:** Users expect media players to remember what was previously played even after toggling shuffle mode; losing history leads to jarring jumps or infinite loops on previous-track triggers.

**How to apply:** In media queue stores, split or lock the played history partition before applying Fisher-Yates permutations to the unplayed queue, preserving the current index pointer.

Learned 2026-12-27 from smile-plzz/research-journal-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-27-pin-active-track-pointers-and-preserve-back-stacks-during-pl) · Evidence: https://github.com/smile-plzz/research-journal-web-app/commit/276c3fa66a773103184dee13bfc78b3b84538d06

## Preserve legacy state tables during architectural model migrations

**In short:** Check for legacy table patterns on startup, run a SQLite `VACUUM INTO` snapshot, alter existing table names to `legacy_*`, and create your new normalized tables cleanly.

When shifting an application's domain model from transactional bookings to listing discovery, do not drop or overwrite pre-existing tables containing user data. Instead, rename legacy tables to a `legacy_*` prefix and generate an automated point-in-time SQLite backup file via `VACUUM INTO` prior to executing structural schema migrations.

**Why it matters:** Failing to preserve legacy tables risks permanent data loss of customer history and bookings when modifying schemas in production environments.

**How to apply:** Check for legacy table patterns on startup, run a SQLite `VACUUM INTO` snapshot, alter existing table names to `legacy_*`, and create your new normalized tables cleanly.

Learned 2026-12-26 from smile-plzz/HaorBoard-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-26-preserve-legacy-state-tables-during-architectural-model-migr) · Evidence: https://github.com/smile-plzz/HaorBoard-web-app/commit/ed7c45be606d533ca4235dac8a95f67ffc634032

## Sanitize and re-encode user-uploaded images client-side to strip metadata

**In short:** Pass file inputs through a browser decoding pipeline, paint them onto a blank canvas, enforce maximum byte sizes and dimension bounds, and upload the resulting clean Blob.

To protect operator privacy, never upload raw camera binaries directly. Re-decode images in the browser using canvas or `createImageBitmap`, scale them down to max-side constraints, and export fresh JPEGs without EXIF metadata before hitting server endpoints.

**Why it matters:** Raw photo uploads accidentally leak private GPS coordinates, timestamps, and device identifiers from operators.

**How to apply:** Pass file inputs through a browser decoding pipeline, paint them onto a blank canvas, enforce maximum byte sizes and dimension bounds, and upload the resulting clean Blob.

Learned 2026-12-26 from smile-plzz/HaorBoard-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-26-sanitize-and-re-encode-user-uploaded-images-client-side-to-s) · Evidence: https://github.com/smile-plzz/HaorBoard-web-app/commit/45575254d3a7030801aa40792c0aad3486235545

## Compare file contents rather than relying solely on path metadata during duplicate identification

**In short:** Group candidate files by size first, compute deterministic content hashes, and require explicit user confirmation before moving redundant copies to the Recycle Bin.

Relying on file paths or timestamps alone when cleaning up duplicates can result in data loss if files are renamed or relocated. Verifying cryptographic hashes (`SHA-256`) and checking file sizes prior to recycling guarantees safe deduplication.

**Why it matters:** False-positive duplicate detection can permanently destroy distinct user files if they happen to share naming conventions across different source directories.

**How to apply:** Group candidate files by size first, compute deterministic content hashes, and require explicit user confirmation before moving redundant copies to the Recycle Bin.

Learned 2026-12-25 from smile-plzz/iBackup-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-25-compare-file-contents-rather-than-relying-solely-on-path-met) · Evidence: https://github.com/smile-plzz/iBackup-windows-software/commit/253da7c9f52d11aceb7c9c0f3882c6469af3dbfc https://github.com/smile-plzz/iBackup-windows-software/commit/2497ae4b77308db3cfaa3f12c2d003b2994c51f6

## Decouple immutable source point metadata from mutable user waypoint edits

**In short:** In spatial and track processors, treat parsed points (RawPoint/TrekPoint) as read-only. Store user customisations (labels, categories, priority) in a separate WaypointMetaMap dictionary keyed by point ID, and merge them on demand via pure selector functions (e.g. buildWaypointViews).

Storing user-edited display names or categories directly on raw trackpoint objects corrupts original EXIF filenames and breaks point matching during recalculations. Maintaining an independent metadata map keyed by point ID preserves original filenames, descriptions, and timestamps intact for round-trip GPX/EXIF exports.

**Why it matters:** Modifying raw point models prevents re-exporting original file metadata and causes silent identifier mismatch bugs during route recalculations.

**How to apply:** In spatial and track processors, treat parsed points (RawPoint/TrekPoint) as read-only. Store user customisations (labels, categories, priority) in a separate WaypointMetaMap dictionary keyed by point ID, and merge them on demand via pure selector functions (e.g. buildWaypointViews).

Learned 2026-12-22 from smile-plzz/trek-route-visualizer-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-decouple-immutable-source-point-metadata-from-mutable-user-w) · Evidence: https://github.com/smile-plzz/trek-route-visualizer-web-app/commit/bdae3e02a5f7e55c298492844c82c6e061a65426

## Normalise multi-category questionnaire scoring against achievable maximums

**In short:** Compute the maximum possible score per category for the answered questions, then divide earned points by that maximum to derive a normalised percentage score.

Raw point sums systematically bias recommendations toward categories connected to a higher volume of questions. Calculating each path's score as a percentage of the maximum points possible for the answered subset removes this bias.

**Why it matters:** Unadjusted weighted scoring misleads users by artificially suppressing niche recommendations that match specific criteria perfectly.

**How to apply:** Compute the maximum possible score per category for the answered questions, then divide earned points by that maximum to derive a normalised percentage score.

Learned 2026-12-15 from smile-plzz/techpath-finder-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-normalise-multi-category-questionnaire-scoring-against-achie) · Evidence: https://github.com/smile-plzz/techpath-finder-web-app/commit/67fe8f20e2479d0c64cb737cb39109d5bea0fefe

## Interpolate boundary points during privacy trims on sparse routes

**In short:** Check whether remaining real points fall below a safe threshold after applying distance filters, and explicitly interpolate synthetic boundary points at the trim limits.

When privacy trimming removes track segments near trailheads, sparse photo datasets risk falling back to exposing original start and end coordinates. Inserting synthetic interpolated boundary points guarantees complete coordinate masking.

**Why it matters:** Failing to mask boundary points on sparse routes compromises user location privacy by leaking exact trailheads and campsites.

**How to apply:** Check whether remaining real points fall below a safe threshold after applying distance filters, and explicitly interpolate synthetic boundary points at the trim limits.

Learned 2026-12-15 from smile-plzz/trek-route-visualizer-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-interpolate-boundary-points-during-privacy-trims-on-sparse-r) · Evidence: https://github.com/smile-plzz/trek-route-visualizer-web-app/commit/9b64db08986191d0228d7ee2dd954a9d10b435b6

## Isolate agent evidence streams into structured SQLite databases with automated integrity checks

**In short:** Implement a central schema validation script that checks foreign keys, controlled vocabularies, and required denominators upon every build.

By enforcing strict CSV schemas and running `scripts/build_db.py` during builds, we instantly caught missing denominators, orphan claims, and malformed grade constraints across multiple specialist research agents.

**Why it matters:** Without automated validation across distributed research agents, conflicting statistics, missing sample sizes, and unverified source grades silently corrupt analytical findings.

**How to apply:** Implement a central schema validation script that checks foreign keys, controlled vocabularies, and required denominators upon every build.

Learned 2026-12-08 from smile-plzz/behind-the-high, smile-plzz/bangladesh-mountain-geopolitics. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-08-isolate-agent-evidence-streams-into-structured-sqlite-databa) · Evidence: https://github.com/smile-plzz/behind-the-high/commit/a12be9bcab1b9c93c6829099ade10aaa3d655c35 https://github.com/smile-plzz/bangladesh-mountain-geopolitics/commit/2c64ea11efffa28d026c6c30bf839e469df30d53
