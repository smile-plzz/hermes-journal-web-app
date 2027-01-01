# Data and privacy



# Lessons (6, newest first)

## Preserve legacy state tables during architectural model migrations

**In short:** Check for legacy table patterns on startup, run a SQLite `VACUUM INTO` snapshot, alter existing table names to `legacy_*`, and create your new normalized tables cleanly.

### Background

Relational databases like SQLite hold application state in structured tables. When software undergoes an architectural pivot—such as transitioning from a direct booking engine to a discovery and directory platform—the shape of the domain model changes fundamentally. New entities replace old concepts like checkouts, active holds, and booking records. In embedded databases without external migration tooling, structural upgrades usually run automatically during application startup. If a migration script simply runs DROP TABLE or overwrites existing tables with newly defined schemas, customer records, historical reservations, and audit trails created under the older architecture are permanently destroyed.

### What happened

In [commit ed7c45b](https://github.com/smile-plzz/HaorBoard-web-app/commit/ed7c45be606d533ca4235dac8a95f67ffc634032) for [pull request #1](https://github.com/smile-plzz/HaorBoard-web-app/pull/1), the project restructured the service from a single-file booking prototype into a modular discovery platform. The previous schema contained tables for `boats`, `rooms`, `departures`, `departure_prices`, `holds`, `bookings`, and `offers`. The discovery rewrite introduced an updated normalized catalog schema, removing direct reservations, customer checkouts, and booking payments. Instead of dropping unused transactional tables or overwriting tables with shared names like `boats`, the migration logic preserved all existing user data. The database startup inspects the existing tables via `PRAGMA table_info`. When legacy tables are detected, it creates an isolated point-in-time database snapshot on disk using SQLite's `VACUUM INTO` command before modifying the schema, renames old tables with a `legacy_` prefix, creates the fresh discovery tables, and selectively migrates catalog entries while leaving customer bookings untouched.

### Why it happens

A major model redesign often conflicts with legacy table names and column layouts. Simply applying a new DDL script would either fail with name collisions or destroy active customer booking history if old tables were dropped. Furthermore, database operations like SQLite's `VACUUM INTO` cannot execute inside an active transaction block. If an automated migration routine attempted to snapshot the database within an open migration transaction, the SQLite engine would throw an error and abort the boot process. By decoupling snapshot creation from the transactional DDL execution, the system safely archives the original file before altering any table structures.

### What to do

Before executing transactional schema changes, inspect table metadata to detect whether legacy schemas exist. If legacy structures are present, create a standalone file backup using `VACUUM INTO` outside any active transaction block. Then, within an immediate transaction, rename all legacy tables to safe prefixes such as `legacy_*`, apply the new schema, copy reusable entities, and update the schema version.

```javascript
export function migrate(db, { dataDir, isProduction }) {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  if (version > SCHEMA_VERSION) throw new Error(`Database version ${version} is newer than this application.`);
  if (version === SCHEMA_VERSION) return;
  const legacy = isLegacy(db);
  // VACUUM cannot run inside a transaction, so the snapshot is taken first.
  if (legacy) backupLegacy(db, dataDir);
  transaction(db, () => {
    if (legacy) renameLegacy(db);
    db.exec(SCHEMA);
    seedReference(db);
    if (legacy) copyLegacy(db, { isProduction });
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
```

### When it does not apply

This pattern requires sufficient disk space in the data directory to store a full database copy alongside the live database file. SQLite's `VACUUM INTO` also requires an exclusive read lock on the database while creating the snapshot, which can block concurrent operations on very large databases.

### How to check

Inspect your database startup logic to ensure `VACUUM INTO` runs prior to opening any migration transactions. Verify that legacy tables like `legacy_bookings` retain all historical rows after migration, foreign key checks pass via `PRAGMA foreign_key_check`, and a timestamped backup `.sqlite` file exists in the data directory.

Learned 2026-12-26 from smile-plzz/HaorBoard-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-26-preserve-legacy-state-tables-during-architectural-model-migr) · Evidence: https://github.com/smile-plzz/HaorBoard-web-app/commit/ed7c45be606d533ca4235dac8a95f67ffc634032

## Compare file contents rather than relying solely on path metadata during duplicate identification

**In short:** Group candidate files by size first, compute deterministic content hashes, and require explicit user confirmation before moving redundant copies to the Recycle Bin.

### Background

In media backup and synchronization tools like `iBackup`, identifying whether an incoming photo or local copy already exists is critical for preventing bloat while avoiding data loss. Mobile file systems like iOS frequently reuse camera roll naming conventions (`IMG_0001.JPG`) across directories, convert formats during transmission (such as HEIC to JPEG), or transfer files with missing or altered creation timestamps. When users reorganize their local backup folders, relocate files, or run deduplication tools, matching solely on relative paths, file names, or dates is unreliable. Safe deduplication requires treating path metadata as tentative and verifying byte contents directly.

### What happened

When backing up or syncing files across USB, Wi-Fi, and multiple device IDs, relying on path metadata created risks of false duplicate matches or re-copying unchanged files. Devices could assign the same path to completely different photos over time, while real duplicates might reside under different filenames or folders. In pull request [PR #2](https://github.com/smile-plzz/iBackup-windows-software/pull/2) and commits [2497ae4](https://github.com/smile-plzz/iBackup-windows-software/commit/2497ae4b77308db3cfaa3f12c2d003b2994c51f6) and [253da7c](https://github.com/smile-plzz/iBackup-windows-software/commit/253da7c9f52d11aceb7c9c0f3882c6469af3dbfc), the developers added duplicate review and robust matching services. In `DuplicateFinder`, candidate files were grouped by size before hashing. In `DuplicatesViewModel`, the UI presented duplicate groups with explicit user-selected retention and moved rejected copies to the Windows Recycle Bin rather than permanently deleting them. Similarly, `SecondCopier` and `BackupEngine` verified file length and computed SHA-256 hashes to detect existing or modified copies even if filenames changed or the manifest database was lost.

### Why it happens

Paths and timestamps are mutable metadata, not file identities. On mobile devices, file paths get recycled after folder roll-overs or resets, and timestamp precision varies between camera metadata, filesystem attributes, and transfer protocols. Conversely, if a user renames a photo on their PC or imports it via both Wi-Fi and USB, metadata comparisons treat identical files as distinct. In a destructive deduplication or backup pruning flow, treating mismatched paths as separate or matching paths as identical without verifying content hashes causes either catastrophic data overwrites or rampant file duplication.

### What to do

Filter candidates by size to avoid unnecessary I/O, compute deterministic SHA-256 hashes on matching sizes, and fall back to keeping both files or using the Recycle Bin when integrity is ambiguous:

```csharp
foreach (string path in BackupStore.FindNumberedFiles(run.GetPath(file.Relative)))
{
    long length = new FileInfo(path).Length;
    bool hasRecordedSize = records.Exists(record => record.Sha256Hash != null && record.FileSize == length);
    if ((length != file.Size && !hasRecordedSize) || run.IsClaimedByOther(path, file.MainPath))
    {
        continue;
    }

    string hash = await GetHashAsync(path, run.Token);
    mainHash ??= await GetHashAsync(file.MainPath, run.Token);
    if (hash == mainHash)
    {
        return (path, hash, false);
    }
```

In `DuplicatesViewModel`, present duplicate groups to users with one suggested keep candidate, and route removed duplicates through `IRecycleBin`.

### When it does not apply

Hashing full files requires reading them from disk, which adds I/O overhead on large libraries or mechanical drives. Pre-filtering by file size avoids hashing files that cannot be duplicates. For large video files, hashing large streams also requires cancellation tokens and asynchronous streams to keep desktop UIs responsive.

### How to check

Check whether your deduplication logic checks `FileInfo.Length` before opening file streams, and verifies SHA-256 hashes before marking files identical or recycling them. Run unit tests where two distinct files share the same filename and timestamp, and verify both copies are preserved.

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
