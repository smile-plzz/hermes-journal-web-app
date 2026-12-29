# HaorBoard-web-app



# Lessons (2, newest first)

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
