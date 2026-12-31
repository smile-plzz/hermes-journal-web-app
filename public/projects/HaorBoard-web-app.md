# HaorBoard-web-app



# Lessons (1, newest first)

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
