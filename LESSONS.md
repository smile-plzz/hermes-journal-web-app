# Lessons Learned

> Generated daily by the Hermes learning hub from commits across public repositories.
> Do not edit by hand — edit `content/lessons/lessons.json` and run `npm run knowledge`.

Agents: read this before starting work in any of these projects. Prefer the most recent lesson when two disagree.

47 lessons · updated 2026-12-29 · machine-readable: https://hermes-journal-gamma.vercel.app/lessons.json

## debugging

### Query system decoder tables rather than inferring codec absence from decode failures

When decoding images with optional or platform-dependent codecs (such as HEIC or RAW), an individual file failure—such as a macOS ._* AppleDouble resource fork file—must not be treated as a missing system decoder. In Luma, catching a null thumbnail on an invalid file caused .heic to be blacklisted globally in an in-memory dictionary. Querying the OS decoder registry (via Windows.Graphics.Imaging.BitmapDecoder.GetDecoderInformationEnumerator) verifies true platform codec presence without poisoning the application state on corrupted files.

- **Why it matters:** Marking an entire format as unsupported due to one corrupted file or sidecar silently blanks all valid images of that format across the library until the app is restarted.
- **How to apply:** In media pipeline classes, expose a CanDecode(extension) method backed by the runtime decoder list (e.g. BitmapDecoder enumerator). Only record a format as uninstalled if CanDecode returns false, and always check the disk thumbnail cache before consulting codec capability flags.
- **Category:** debugging · **Tags:** csharp, winui3, image-decoding, heic
- **Learned:** 2026-12-28 from smile-plzz/Luma-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-28)

### Guard persistence routines against uninitialized lazy UI control defaults

When UI surfaces or overlays (such as map viewers or side panels) are loaded lazily, their backing view models or controls hold uninitialized default values until opened. If application-level save routines (like window closing or navigation transitions) read directly from UI controls without checking whether the view was ever initialized, those default control values overwrite user preferences stored in persistent settings.

- **Why it matters:** Users lose their saved view configurations, zoom levels, and layout preferences simply by closing the app without interacting with that specific panel.
- **How to apply:** Track an explicit boolean flag (e.g. `mapSettingsAppliedOnce`) indicating whether the UI panel's controls have actually been loaded and bound to persisted state. In the serialization handler, exit early if the flag is false.
- **Category:** debugging · **Tags:** winui3, state-management, desktop, settings
- **Learned:** 2026-12-28 from smile-plzz/Luma-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-28)

### Probe backup directories with temporary files to detect Controlled Folder Access

Windows Defender Controlled Folder Access (Ransomware protection) guards standard user folders like Pictures and Documents. When an untrusted desktop binary attempts to create directories or files in these locations, the Windows API frequently surfaces this not as an explicit permission error, but as a misleading FileNotFoundException or UnauthorizedAccessException. Probing target directories with a probe file opened using FileOptions.DeleteOnClose allows the app to trap these specific exceptions before starting transfers and explain how to allow the executable in Windows Security.

- **Why it matters:** Users see obscure file-missing crashes after long scans instead of being told their ransomware settings blocked the app.
- **How to apply:** Before beginning long-running I/O operations, call a validation helper like BackupFolder.Prepare(path) that writes and deletes a small test stream and maps IOException / UnauthorizedAccessException / FileNotFoundException to specific Controlled Folder Access guidance.
- **Category:** debugging · **Tags:** windows, io, security, error-handling
- **Learned:** 2026-12-23 from smile-plzz/iBackup-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-23)

### Do not rely on routed events from collapsed WinUI controls for state propagation

In WinUI 3, controls whose Visibility is set to Collapsed do not raise input or change events (such as TextChanged on a TextBox) even when their bound values or underlying text properties are updated programmatically. In Luma, hiding a legacy folder path container caused folder selection events to stop triggering gallery reloads because the app relied on the TextBox's TextChanged event.

- **Why it matters:** Hiding presentation controls silently breaks dependent downstream business logic and query refreshes.
- **How to apply:** Separate UI presentation state from data flow; trigger view model refresh methods or navigation commands directly in response to user actions rather than chaining logic through routed events of UI controls that may be hidden.
- **Category:** debugging · **Tags:** winui3, xaml, ui-ux, event-handling
- **Learned:** 2026-12-23 from smile-plzz/Luma-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-23)

### Batch derivative UI state resets in user event handlers instead of useEffect

Resetting secondary UI state (such as active index or selection pointers) in a useEffect triggered by search query changes causes an extra reactive render pass and triggers linter warnings. Updating derivative state directly inside the change handler (e.g., an updateQuery wrapper) batches the updates into a single user interaction render cycle.

- **Why it matters:** Prevents redundant re-renders, visual cursor jumping, and unnecessary reactive hook overhead.
- **How to apply:** When a change in primary state (like input text) dictates a reset of related UI indices, update both state variables inside the input callback rather than synchronizing them through an effect.
- **Category:** debugging · **Tags:** react, ui-ux, hooks
- **Learned:** 2026-12-19 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-19)

### Consume KeyUp after firing D-pad long-press actions in Android TV

On Android TV, click listeners trigger on KeyUp after an initial KeyDown. If a custom modifier detects a long-press on KeyDown (e.g. native repeatCount >= 1) and consumes it, but fails to consume the subsequent KeyUp event upon button release, Compose will still trigger normal clickable callbacks. Retaining state that a long-press completed and returning true for the matching KeyUp suppresses the unintended primary click.

- **Why it matters:** Without consuming KeyUp, pressing and holding Select on a card to open an options menu or remove an item will also trigger item click and open the detail or player screen.
- **How to apply:** In custom Compose key modifiers (like tvKeys), remember a boolean flag when repeatCount triggers LongSelect on KeyDown. When the next KeyUp of that select key arrives, clear the flag and return true to consume the event before clickable receives it.
- **Category:** debugging · **Tags:** android-tv, compose, key-events, focus
- **Learned:** 2026-12-14 from smile-plzz/NowShowing-Stream-android-app-TV — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-14)

### Preserve existing entry numbers when updating generated posts

When automated generation scripts update existing entries or regenerate drafts, falling back to default template numbers can corrupt sequence counts. Checking whether an existing file is a fully realized entry rather than a blank template maintains correct sequential numbering.

- **Why it matters:** Index disruptions and incorrect entry numbers confuse readers and break chronological tracking.
- **How to apply:** Explicitly check `existing?.kind === 'learning' && existing.entryNumber` before falling back to calculating the max entry number across other posts.
- **Category:** debugging · **Tags:** frontmatter, automation, node, scripts
- **Learned:** 2026-12-02 from smile-plzz/hermes-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-02)

## architecture

### Pin active track pointers and preserve back-stacks during playlist shuffles

Shuffling a playback queue in place often causes off-by-one errors or breaks backward traversal if the currently playing item is moved or history is lost. Tracklist solves this by computing a Fisher-Yates permutation across upcoming items while anchoring the active track index, ensuring that pressing 'Previous' continues walking backward through the exact heard history.

- **Why it matters:** Users expect media players to remember what was previously played even after toggling shuffle mode; losing history leads to jarring jumps or infinite loops on previous-track triggers.
- **How to apply:** In media queue stores, split or lock the played history partition before applying Fisher-Yates permutations to the unplayed queue, preserving the current index pointer.
- **Category:** architecture · **Tags:** media-player, state-management, algorithms
- **Learned:** 2026-12-27 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-27)

### Preserve legacy state tables during architectural model migrations

When shifting an application's domain model from transactional bookings to listing discovery, do not drop or overwrite pre-existing tables containing user data. Instead, rename legacy tables to a `legacy_*` prefix and generate an automated point-in-time SQLite backup file via `VACUUM INTO` prior to executing structural schema migrations.

- **Why it matters:** Failing to preserve legacy tables risks permanent data loss of customer history and bookings when modifying schemas in production environments.
- **How to apply:** Check for legacy table patterns on startup, run a SQLite `VACUUM INTO` snapshot, alter existing table names to `legacy_*`, and create your new normalized tables cleanly.
- **Category:** architecture · **Tags:** sqlite, database, migration
- **Learned:** 2026-12-26 from smile-plzz/HaorBoard-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-26)

### Pool WPD device handles to prevent background thread leaks

MediaDevices enumeration instantiates objects that own active threads until explicitly disposed. Frequent background polling without proper cleanup triggers severe resource exhaustion; using a reference-counted shared connection pool ensures handles are only opened when actively scanned or transferred and safely released afterward.

- **Why it matters:** Unmanaged COM objects and unreleased threads accumulate over time, degrading application responsiveness and eventually freezing background device monitors.
- **How to apply:** Wrap MediaDevice interactions in a shared connection manager (`DeviceConnections` / `SharedConnections<T>`) that tracks active leases and tears down underlying sessions only when reference counts drop to zero.
- **Category:** architecture · **Tags:** windows, csharp, wpd, concurrency
- **Learned:** 2026-12-25 from smile-plzz/iBackup-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-25)

### Use Kestrel instead of HttpListener for unprivileged local servers on Windows desktop

System.Net.HttpListener delegates socket binding to http.sys, which requires administrative URL reservation (netsh http add urlacl) whenever binding to non-localhost addresses or custom high ports under standard user accounts. This caused Wi-Fi backup pairing to fail silently or throw Access Denied on client machines. ASP.NET Core Kestrel binds managed TCP sockets directly in user space without requiring http.sys ACLs or administrative elevation.

- **Why it matters:** Using HttpListener forces desktop utilities to require Administrator privileges just to accept local LAN connections from mobile devices.
- **How to apply:** In .NET desktop apps serving local network traffic, host an embedded WebApplication with Kestrel configured to listen on IPAddress.Any or a detected LAN address, rather than creating an HttpListener instance.
- **Category:** architecture · **Tags:** dotnet, kestrel, networking, windows, security
- **Learned:** 2026-12-23 from smile-plzz/iBackup-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-23)

### Decouple immutable source point metadata from mutable user waypoint edits

Storing user-edited display names or categories directly on raw trackpoint objects corrupts original EXIF filenames and breaks point matching during recalculations. Maintaining an independent metadata map keyed by point ID preserves original filenames, descriptions, and timestamps intact for round-trip GPX/EXIF exports.

- **Why it matters:** Modifying raw point models prevents re-exporting original file metadata and causes silent identifier mismatch bugs during route recalculations.
- **How to apply:** In spatial and track processors, treat parsed points (RawPoint/TrekPoint) as read-only. Store user customisations (labels, categories, priority) in a separate WaypointMetaMap dictionary keyed by point ID, and merge them on demand via pure selector functions (e.g. buildWaypointViews).
- **Category:** architecture · **Tags:** data-integrity, gpx, typescript, state-management
- **Learned:** 2026-12-22 from smile-plzz/trek-route-visualizer-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-22)

### Declare Next.js route segment configs locally instead of re-exporting them

Next.js 16 analyzes route segment options (such as dynamic, revalidate, and runtime) using static AST analysis on each individual route file. If a route attempts to re-export segment config (e.g. export { dynamic, GET } from '...'), the static compiler fails to register the segment configuration. The directive must be declared locally with export const dynamic = '...'.

- **Why it matters:** Re-exporting route segment configurations causes routes meant to be static exports to silently fail or fall back to dynamic execution.
- **How to apply:** In any App Router route.ts or page.tsx file, always declare segment configurations locally as top-level const exports rather than re-exporting them from other modules.
- **Category:** architecture · **Tags:** nextjs, routing, typescript
- **Learned:** 2026-12-19 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-19)

### Enforce a weakest-status rule when clustering duplicate timeline events

When multiple research agents independently extract timeline events across different work packages, duplicate records of the same event will carry conflicting verification statuses. Merging these clusters under the highest status falsely elevates poorly sourced records, while ignoring duplicates creates conflicting parallel timelines. In `scripts/build_master_chronology.py`, clustering matching events and assigning the cluster the weakest verification status among constituent records ensures the synthesized timeline never overstates its confidence.

- **Why it matters:** Allowing an event cluster to adopt its most optimistic status can lead researchers or automated synthesis agents to present contested or unverified allegations as confirmed facts.
- **How to apply:** In cross-package timeline aggregation scripts, group events by date proximity and entity match, flag exact date discrepancies explicitly in a conflict report, and set `cluster.verification_status = min(records, key=status_weight)`.
- **Category:** architecture · **Tags:** python, data-pipelines, research-automation, epistemology
- **Learned:** 2026-12-17 from smile-plzz/bangladesh-mountain-geopolitics-paper — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-17)

### Normalise multi-category questionnaire scoring against achievable maximums

Raw point sums systematically bias recommendations toward categories connected to a higher volume of questions. Calculating each path's score as a percentage of the maximum points possible for the answered subset removes this bias.

- **Why it matters:** Unadjusted weighted scoring misleads users by artificially suppressing niche recommendations that match specific criteria perfectly.
- **How to apply:** Compute the maximum possible score per category for the answered questions, then divide earned points by that maximum to derive a normalised percentage score.
- **Category:** architecture · **Tags:** algorithms, typescript, scoring, ux
- **Learned:** 2026-12-15 from smile-plzz/techpath-finder-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-15)

### Scope FLAG_KEEP_SCREEN_ON to playback composables with DisposableEffect

Setting WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON at the Activity level prevents Android TV displays from ever sleeping or launching screensavers during idle browsing. Wrapping the flag modification inside a Composable via DisposableEffect ensures the window flag is added only while playback controls/video renderers are in the composition tree and cleared immediately when navigated away.

- **Why it matters:** Global wake locks on smart TVs can lead to OLED burn-in, excessive power draw, and user frustration when ambient screensavers fail to activate on static catalog menus.
- **How to apply:** Create a composable KeepScreenOn() that inspects the current window via LocalContext.current, applies FLAG_KEEP_SCREEN_ON in DisposableEffect, and invokes clearFlags on onDispose. Call it only from player composables.
- **Category:** architecture · **Tags:** android-tv, compose, power-management
- **Learned:** 2026-12-14 from smile-plzz/NowShowing-Stream-android-app-TV — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-14)

### Enable saveState and restoreState on top-level TV navigation tab switches

Navigating between top-level destinations using standard popUpTo(startDestination) without explicit state saving destroys the destination back-stack entry, wiping out lazy list scroll positions, focus memory, and ViewModel state. Configuring popUpTo(startRoute) { saveState = true } with launchSingleTop = true and restoreState = true preserves UI state across tab switching.

- **Why it matters:** On TV interfaces where navigation relies entirely on D-pad scroll restoration, resetting tab state forces users to re-scroll long horizontal rows on every tab click.
- **How to apply:** In Compose Navigation top-level tab handlers, always set popUpTo(startDestination) { saveState = true }, launchSingleTop = true, and restoreState = true when invoking NavController.navigate.
- **Category:** architecture · **Tags:** android-tv, jetpack-compose, navigation, state-restoration
- **Learned:** 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-13)

### Isolate agent evidence streams into structured SQLite databases with automated integrity checks

By enforcing strict CSV schemas and running `scripts/build_db.py` during builds, we instantly caught missing denominators, orphan claims, and malformed grade constraints across multiple specialist research agents.

- **Why it matters:** Without automated validation across distributed research agents, conflicting statistics, missing sample sizes, and unverified source grades silently corrupt analytical findings.
- **How to apply:** Implement a central schema validation script that checks foreign keys, controlled vocabularies, and required denominators upon every build.
- **Category:** architecture · **Tags:** sqlite, python, database, data-integrity
- **Learned:** 2026-12-08 from smile-plzz/behind-the-high, smile-plzz/bangladesh-mountain-geopolitics — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-08)

## tooling

### Enforce automated citation integrity checks during report assembly

By implementing scripts/assemble_report.py in behind-the-high, every cited source ID (Ax-Snn), claim ID (Ax-Cnnn), contradiction ID (X-nnn), and audit finding ID (AF-nnnn) is automatically validated against the SQLite database during report compilation. This caught missing or unresolving references immediately.

- **Why it matters:** Manual bibliography maintenance inevitably leads to broken citations, orphan claims, and unverified figures slipping into final investigative reports.
- **How to apply:** Write an assembly script that parses all markdown deliverables with regular expressions, verifies every citation token against the backing database, and outputs an explicit audit table of unique citations and unknown IDs.
- **Category:** tooling · **Tags:** python, sqlite, documentation, automation
- **Learned:** 2026-12-10 from smile-plzz/behind-the-high, smile-plzz/bangla-archive-map-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-10)

### Use pushedAt instead of updatedAt when measuring GitHub repository recency

GitHub's API updates the `updatedAt` timestamp whenever repository metadata, names, topics, or issue settings change, which distorts git recency metrics across unrelated repos. Filtering by `pushedAt` ensures that reported dates reflect actual code pushes to branches rather than administrative or metadata edits.

- **Why it matters:** Relying on updatedAt causes bulk metadata edits (such as org-wide renames) to falsely flag stagnant repositories as recently active.
- **How to apply:** When querying GitHub GraphQL or REST endpoints (`repository` or `user.repositories`), select `pushedAt` instead of `updatedAt` to populate 'last updated' dates in documentation tables and activity reports.
- **Category:** tooling · **Tags:** github-api, graphql, metadata, git
- **Learned:** 2026-12-04 from smile-plzz/smile-plzz — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-04)

### Sanitize LLM-generated markdown link syntax before publishing

Language models frequently close markdown anchor tags with a mismatched square bracket instead of a parenthesis, resulting in broken links like [text](url]. Adding a regex replacement step in the post-processing script catches and fixes this syntax error automatically.

- **Why it matters:** Unfixed markdown link closures break rendered anchor tags across generated blog posts and documentation.
- **How to apply:** Implement a post-processing helper function using a regex like `text.replace(/\]\((https?:\/\/[^\s()\]]+)\]/g, ']($1)')` before serializing markdown content.
- **Category:** tooling · **Tags:** markdown, regex, scripting, llm
- **Learned:** 2026-12-02 from smile-plzz/hermes-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-02)

### Dynamically discover API models instead of hardcoding aliases

Hardcoding model aliases like gemini-pro-latest or gemini-flash-latest often results in 404 errors on restricted API keys. By iterating over client.models.list() and filtering for text generation capabilities, the pipeline successfully resolves valid models at runtime.

- **Why it matters:** Hardcoded model aliases break silently when key permissions change or deprecations occur, halting automated pipelines.
- **How to apply:** Query the provider model list API, filter by supported actions (generateContent), rank by version/tier, and fall back gracefully.
- **Category:** tooling · **Tags:** gemini, ai-agents, api
- **Learned:** 2026-12-01 from smile-plzz/hermes-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-01)

## ci-cd

### Print descending chunk breakdowns when CI bundle budgets fail across framework upgrades

Major framework upgrades like Next.js 16 and React 19 increase baseline runtime script sizes by 30+ KB gzip per page, instantly breaking static bundle limits. Outputting individual chunk sizes when bundle checks fail allows developers to differentiate framework vendor bloat from accidental application regressions.

- **Why it matters:** Without chunk-level visibility on failure, teams waste hours trying to optimise application code against an unachievable framework baseline.
- **How to apply:** In bundle budget verification scripts, catch oversized routes, extract their associated script tags from the prerendered HTML, gzip-measure each file individually, and log the sorted chunk list before exiting with non-zero status.
- **Category:** ci-cd · **Tags:** ci-cd, nextjs, bundle-size, turbopack
- **Learned:** 2026-12-22 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-22)

### Self-host variable web fonts to make scheduled CI builds offline-safe

Relying on external remote font loaders during scheduled GitHub Actions cron jobs causes build failures when upstream CDN endpoints experience transient outages. Local woff2 files loaded via font tools eliminate external dependencies.

- **Why it matters:** Automated daily publishing pipelines fail unnecessarily when external font services throw parsing errors or network timeouts.
- **How to apply:** Configure local font loaders with woff2 variable font files and fallback stacks in global layout files rather than depending on remote dynamic font fetching.
- **Category:** ci-cd · **Tags:** nextjs, fonts, github-actions, reliability
- **Learned:** 2026-12-15 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-15)

### Verify public demo URLs with curl to catch auth redirects on primary domains

A deployment URL listed in a repository README might be protected behind authentication middleware even if the repo itself is public. Testing links with `curl -4` during verification surfaces HTTP 307 redirects to login pages, indicating that an alternative deployment alias or public preview deployment should be linked instead.

- **Why it matters:** Linking to domains guarded by SSO or staging authentication locks external readers out of public showcase projects.
- **How to apply:** Run `curl -s -o /dev/null -w "%{http_code}" -4 <url>` against all live demo links before publishing documentation to verify they return HTTP 200 rather than 307 or 401 redirects.
- **Category:** ci-cd · **Tags:** curl, vercel, verification, documentation
- **Learned:** 2026-12-04 from smile-plzz/smile-plzz — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-04)

### Strip timestamps from JSON data before checking git diffs in scheduled syncs

Scheduled sync jobs that regenerate metadata files containing generatedAt or updatedAt timestamps will produce dirty git trees on every run even when underlying content is unchanged. Recursively stripping timestamp keys before comparison allows automated workflows to skip unnecessary commits and redeploys.

- **Why it matters:** Without timestamp filtering, automated cron jobs flood git history with noisy timestamp-only commits and waste CI/CD build minutes.
- **How to apply:** Write a recursive utility function (like scripts/check-sync-diff.mjs) that omits known timestamp fields before comparing catalog JSON objects against HEAD.
- **Category:** ci-cd · **Tags:** github-actions, git, automation
- **Learned:** 2026-12-01 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-01)

## testing

### Target action-specific automation types instead of generic names in WinUI testing

When WinUI 3 applications set ExtendsContentIntoTitleBar = true with a custom title bar, the OS caption controls (Minimize, Maximize, Close) remain present in the UI Automation tree. Searching for controls by a generic name like 'Close' in UI automation tests matches the application window's caption Close button instead of a modal dialog's dismiss button, unexpectedly terminating the entire process.

- **Why it matters:** Automated smoke tests randomly terminate the application under test instead of dismissing modal dialogs.
- **How to apply:** In UI Automation test scripts (e.g. PowerShell FlaUI / Win32 automation), scope queries inside the specific dialog container or filter by explicit AutomationId / ControlType rather than searching the root desktop tree for generic button names.
- **Category:** testing · **Tags:** winui3, ui-automation, testing, windows
- **Learned:** 2026-12-23 from smile-plzz/Luma-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-23)

### Deduplicate identical source URLs across agent packages before calculating claim corroboration

In multi-package evidence graphs, different agents often cite the same underlying news report or document under distinct local source IDs. An audit script evaluating claim corroboration (which requires two or more independent works) will produce false positives if it counts unique source IDs rather than unique normalised canonical URLs or publication metadata. In the Milestone 2 audit, identifying duplicate source mappings across `SRC-HR-015`, `SRC-COMM-029`, and `SRC-MMR-040` forced `CLM-HR-011` to be correctly downgraded from `corroborated` to `reported`.

- **Why it matters:** Failing to deduplicate source aliases allows single-source reporting to artificially masquerade as multi-source corroboration in automated evaluations.
- **How to apply:** In claim verification pipelines, map all source references through a canonical work-group lookup (keyed by normalised URL, DOI, or title hash) before verifying that `len(distinct_works) >= 2` for corroborated claims.
- **Category:** testing · **Tags:** data-integrity, auditing, research-automation, python
- **Learned:** 2026-12-17 from smile-plzz/bangladesh-mountain-geopolitics-paper — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-17)

### Configure Robolectric sqliteMode=NATIVE for multi-threaded SQLite tests

Robolectric's default legacy SQLite mode frequently fails with SQLiteBusyException when tests execute multi-threaded coroutines across Dispatchers.IO. Adding sqliteMode=NATIVE to app/src/test/resources/robolectric.properties forces Robolectric to use the host system's native SQLite binary, correctly handling multithreaded connection locking.

- **Why it matters:** Failing to set native SQLite mode causes intermittent, difficult-to-reproduce test flakes in database migration and repository integration tests.
- **How to apply:** Add a robolectric.properties file containing sqliteMode=NATIVE in src/test/resources whenever testing Room or SQLiteOpenHelper implementations that run operations on background dispatchers.
- **Category:** testing · **Tags:** android, robolectric, sqlite, testing
- **Learned:** 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-13)

## security

### Sanitize and re-encode user-uploaded images client-side to strip metadata

To protect operator privacy, never upload raw camera binaries directly. Re-decode images in the browser using canvas or `createImageBitmap`, scale them down to max-side constraints, and export fresh JPEGs without EXIF metadata before hitting server endpoints.

- **Why it matters:** Raw photo uploads accidentally leak private GPS coordinates, timestamps, and device identifiers from operators.
- **How to apply:** Pass file inputs through a browser decoding pipeline, paint them onto a blank canvas, enforce maximum byte sizes and dimension bounds, and upload the resulting clean Blob.
- **Category:** security · **Tags:** frontend, security, images
- **Learned:** 2026-12-26 from smile-plzz/HaorBoard-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-26)

### Interpolate boundary points during privacy trims on sparse routes

When privacy trimming removes track segments near trailheads, sparse photo datasets risk falling back to exposing original start and end coordinates. Inserting synthetic interpolated boundary points guarantees complete coordinate masking.

- **Why it matters:** Failing to mask boundary points on sparse routes compromises user location privacy by leaking exact trailheads and campsites.
- **How to apply:** Check whether remaining real points fall below a safe threshold after applying distance filters, and explicitly interpolate synthetic boundary points at the trim limits.
- **Category:** security · **Tags:** privacy, geo, typescript, algorithms
- **Learned:** 2026-12-15 from smile-plzz/trek-route-visualizer-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-15)

### Exclude URLs and kebab-case slugs from secret scanning patterns

Broad length-based regex patterns designed to catch API secrets will frequently trigger false positives on commit SHAs inside GitHub URLs and kebab-case lesson IDs. Inspecting surrounding context via an isBenign helper prevents these false matches from breaking publishing workflows.

- **Why it matters:** False-positive secret matches cause automated publishing workflows to fail unexpectedly without exposing actual credentials.
- **How to apply:** Implement a helper function in secret-scanning scripts that checks if a matching token is part of a https://github.com/ URL path or a valid kebab-case ID before flagging it.
- **Category:** security · **Tags:** security, regex, ci-cd
- **Learned:** 2026-12-01 from smile-plzz/hermes-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-01)

## performance

### Track binary artifact growth in automated catalog schemas to monitor offline dataset overhead

When Luma v0.10.0 introduced an offline GeoNames gazetteer, the catalog sync pipeline recorded a 3.1 MB payload increase (from 85.0 MB to 88.0 MB) in showcase.json. Ingesting exact byte counts alongside release URLs transforms documentation scrapers into passive regression monitors for desktop bundle sizes.

- **Why it matters:** Without automated asset size tracking in ingestion schemas, teams can inadvertently inflate portable binaries with bundled datasets without noticing the cumulative impact across releases.
- **How to apply:** Include exact byte sizes and release artifact links in automated portfolio and catalog schemas, and check size delta thresholds during release ingestion runs.
- **Category:** performance · **Tags:** ci-cd, release-engineering, automation, luma
- **Learned:** 2026-12-29 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-29)

### Use frame-locked stepping and paused MediaRecorders for deterministic WebGL video export

Pacing canvas recording against wall-clock time causes video duration inflation whenever 3D tile loading or canvas rendering stutters. Stepping the simulation state by exactly 1/fps increments while keeping MediaRecorder paused—resuming it only during requestFrame() when tiles are loaded—guarantees exact video output length regardless of machine speed.

- **Why it matters:** Exported animations stretch unpredictably (often 20–40% longer than configured) if frame rendering times exceed the nominal frame budget.
- **How to apply:** In canvas recording services, implement an explicit frame loop where mediaSec = frameIndex / fps. Call canvas.captureStream(0), invoke requestFrame() on the video track, and temporarily pause the MediaRecorder between render passes until all required assets or WebGL tiles are confirmed loaded.
- **Category:** performance · **Tags:** webgl, video-export, mediarecorder, canvas
- **Learned:** 2026-12-22 from smile-plzz/trek-route-visualizer-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-22)

### Use useSyncExternalStore instead of setState in useEffect for client hydration guards

Guarding browser-only DOM access (like detecting the client OS or window sizes) with useState(false) and useEffect(() => setMounted(true), []) triggers an extra layout render pass and violates React 19's react-hooks/set-state-in-effect lint rule. Implementing a useIsClient hook with useSyncExternalStore(subscribe, () => true, () => false) allows React to synchronously evaluate the client environment right after hydration without scheduling a second render.

- **Why it matters:** Avoids hydration flickering, eliminates cascading render passes, and complies with strict React 19 lint standards.
- **How to apply:** Wrap browser-only branches with a hook returning useSyncExternalStore(() => () => {}, () => true, () => false) rather than mounting state inside useEffect.
- **Category:** performance · **Tags:** react, nextjs, performance, ssr
- **Learned:** 2026-12-19 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-19)

### Keep validation libraries like Zod out of client-side component bundles

Importing validation schemas directly into client components bundles heavy parsing code into browser payloads. Moving display metadata and helper records into lightweight, type-only modules prevents Zod from leaking into client chunks.

- **Why it matters:** Unintentional library inclusion inflates client JavaScript bundle sizes, worsening initial page load performance on mobile devices.
- **How to apply:** Extract display constants, categories, and labels into dedicated modules without Zod dependencies, and use type-only imports (`import type`) where validation schemas are needed.
- **Category:** performance · **Tags:** nextjs, typescript, bundle-size, zod
- **Learned:** 2026-12-15 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-15)

## data

### Split longitude bounding predicates in SQL when query geometries cross the antimeridian

When a bounding box or polygon intersects the 180° antimeridian (international date line), the western longitude boundary can be numerically greater than the eastern boundary (for example, west = 175°, east = -175°). A standard SQL clause `BETWEEN minLon AND maxLon` evaluates to false for all records. Splitting the query into `(($west <= $east AND lon BETWEEN $west AND $east) OR ($west > $east AND (lon >= $west OR lon <= $east)))` allows database B-tree indexes to match candidates across the seam prior to evaluating high-precision polygon containment functions.

- **Why it matters:** Without disjunctive longitude evaluation across the antimeridian, spatial filter queries across the Pacific or user-drawn global selections return empty record sets.
- **How to apply:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.
- **Category:** data · **Tags:** sqlite, gis, spatial-indexing, sql
- **Learned:** 2026-12-28 from smile-plzz/Luma-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-28)

### Normalize hypergraph clique projections by event size to prevent modularity collapse

Projecting multi-entity events (such as concert bills or co-authorship rosters) into pairwise network edges creates k*(k-1)/2 edges for an event of size k. In the Bangladesh music evolution dataset, a single 12-act bill contributed 66 edges, which depressed observed Louvain modularity from 0.428 to 0.159. Weighting edge contributions inversely against event cardinality prevents large shared events from dominating community detection.

- **Why it matters:** Failing to normalize hypergraph projections causes large group events to distort clustering metrics and obscure real subcultural modularity.
- **How to apply:** When projecting bipartite or hypergraph event data into pairwise adjacency graphs, scale each edge weight by 1 / (k - 1) or 2 / (k * (k - 1)) where k is the group size.
- **Category:** data · **Tags:** graph-theory, data-modeling, clustering, networks
- **Learned:** 2026-12-27 from smile-plzz/research-journal-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-27)

### Compare file contents rather than relying solely on path metadata during duplicate identification

Relying on file paths or timestamps alone when cleaning up duplicates can result in data loss if files are renamed or relocated. Verifying cryptographic hashes (`SHA-256`) and checking file sizes prior to recycling guarantees safe deduplication.

- **Why it matters:** False-positive duplicate detection can permanently destroy distinct user files if they happen to share naming conventions across different source directories.
- **How to apply:** Group candidate files by size first, compute deterministic content hashes, and require explicit user confirmation before moving redundant copies to the Recycle Bin.
- **Category:** data · **Tags:** csharp, deduplication, sqlite, security
- **Learned:** 2026-12-25 from smile-plzz/iBackup-windows-software — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-25)

### Normalize shorthand reference ranges before parsing tokenized citations

Author-facing data sources frequently use human-friendly citation shorthand such as 'SRC-001, -004' or 'SRC-011 to -015'. Attempting to tokenize references without expanding these formats causes sub-references to be missed or parsed as unlinked text, triggering orphan citation errors.

- **Why it matters:** Manual shorthand in data rows silently drops source references or crashes strict build validators.
- **How to apply:** Apply regex normalization passes that expand numeric ranges and prefixed sequences into explicit, comma-delimited ID lists prior to token splitting and lookup.
- **Category:** data · **Tags:** python, regex, parsing, citations
- **Learned:** 2026-12-24 from smile-plzz/bangla-archive-map-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-24)

### Parse invariant numeric tokens when legacy fonts corrupt non-Latin PDF text

Government and institutional documents in non-Latin scripts (such as legacy Bengali PDFs set in Bijoy encoding) frequently output corrupt romanised glyph codes when processed with standard Unicode PDF extractors. When full font-remapping tables are unavailable, embedded Arabic numerals and structural punctuation often remain untouched in the ASCII stream. In MoCHTA's 2021-22 annual report, extracting Arabic clause numerals from the garbled text allowed exact verification of 48, 15, and 9 clause breakdowns across all 72 provisions without needing full Unicode transcription.

- **Why it matters:** Abandoning a source due to legacy font extraction corruption can result in missing primary documentary evidence needed to verify critical institutional claims.
- **How to apply:** When a PDF extractor outputs ANSI/ASCII glyph garbage for non-Latin text, inspect the raw token stream for preserved numeric tokens, section markers, or tabular delimiters before discarding the document or attempting complex OCR.
- **Category:** data · **Tags:** pdf-parsing, unicode, encoding, python
- **Learned:** 2026-12-17 from smile-plzz/bangladesh-mountain-geopolitics-paper — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-17)

## ui-ux

### Enforce coordinate uniqueness across gazetteer entities to prevent occluded map markers

In web map engines without runtime spiderfying or physics-based decluttering, assigning identical lat/lng coordinates to distinct place markers causes DOM elements to stack directly atop one another, making the underlying entity impossible to hover, click, or inspect. Adding a build-time test that checks for duplicate lat/lng strings across place records forces shared locations to map to a single place container holding multiple events.

- **Why it matters:** Occluded markers silently hide historical events and break click-driven drawer navigation.
- **How to apply:** In test suites for map data, assert that `new Set(places.map(p => `${p.lat},${p.lng}`)).size === places.length`, and model multi-event sites under a single shared place ID.
- **Category:** ui-ux · **Tags:** cartography, testing, leaflet, ui-ux
- **Learned:** 2026-12-24 from smile-plzz/bangla-archive-map-web-app — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-24)

### Redirect focus group entry to the active navigation item using focusProperties

When navigating by D-pad into a LazyRow navigation bar from below, Compose's 2D focus search naturally targets the child tab closest to the horizontal coordinates of the previous focus target. By applying Modifier.focusProperties { enter = { if (hasActive) activeTab else FocusRequester.Default } } alongside Modifier.focusGroup(), focus shifts deterministically to the currently selected route instead of an arbitrary tab.

- **Why it matters:** Users pressing Up from a content shelf expect to land on the current section header, not an adjacent section simply because of where the card was scrolled.
- **How to apply:** Attach a FocusRequester to the selected tab, wrap the navigation container with Modifier.focusProperties and provide an enter lambda pointing to that FocusRequester, followed by Modifier.focusGroup().
- **Category:** ui-ux · **Tags:** android-tv, compose, focus
- **Learned:** 2026-12-14 from smile-plzz/NowShowing-Stream-android-app-TV — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-14)

### Use container-scoped entity identifiers for TV focus keys instead of presentation fields

Using presentation attributes like title and posterUrl as focus keys in a 10-foot TV UI causes focus restore collisions when titles repeat across shelves or poster URLs are empty or modified. Constructing composite keys formatted as "{shelfId}:{imdbId}" provides deterministic focus targeting across lazy lists.

- **Why it matters:** Presentation-based focus keys cause D-pad focus to jump unpredictably or drop completely when navigating back from details screens.
- **How to apply:** In Android TV Compose applications, pass a dedicated FocusKey helper (such as FocusKey.of(shelfId, entityId)) into item keys and focus tracking state, rather than joining dynamic titles or artwork strings.
- **Category:** ui-ux · **Tags:** android-tv, jetpack-compose, focus-management, dpad
- **Learned:** 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-13)

### Composite translucent foreground colors over target surfaces before checking WCAG contrast

Calculating WCAG contrast ratio on translucent color tokens without compositing them over their background colors ignores alpha transparency, yielding falsely high contrast ratios. Using Compose's fg.compositeOver(bg) prior to luminance evaluation revealed that tertiary text at 40% alpha fell short of the 4.5:1 AA standard, requiring a raise to 54% alpha.

- **Why it matters:** Design systems that rely on unblended RGB values for opacity-based typography tokens will silently ship unreadable text on dark or light theme surfaces.
- **How to apply:** In design token contrast unit tests, always blend the foreground color against each background surface using compositeOver() before taking the luminance ratio.
- **Category:** ui-ux · **Tags:** jetpack-compose, accessibility, design-system, contrast
- **Learned:** 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-13)

## writing-research

### Treat multi-outlet press coverage of a single press event as a single canonical source

During the A10 evidence audit in behind-the-high, we discovered that numerous media outlets relaying the exact same 25 January 2026 press event had been independently counted as corroborating sources. Treating them as separate evidence inflated our confidence until the audit mapped them to canonical source rows and downgraded 39 claims from corroborated to preliminary.

- **Why it matters:** Failing to deduplicate secondary media echoes creates an illusion of consensus around unverified official statistics or press releases.
- **How to apply:** When ingesting multi-outlet reporting on institutional announcements, link duplicate reports to a single canonical source ID and cap claim status accordingly.
- **Category:** writing-research · **Tags:** evidence-audit, research-methodology, data-integrity
- **Learned:** 2026-12-10 from smile-plzz/behind-the-high — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-10)

### Maintain explicit distinction between primary documents, institutional reports, and secondary journalism

When investigating sensitive geopolitical and public health topics, aggregating claims without tracking source layers leads to circular citations where press articles repeat unverified press releases as hard statistics.

- **Why it matters:** Failing to separate original documentation from derivative reporting leads to inflated confidence in unverified figures.
- **How to apply:** Record publication dates, data-collection periods, access levels, and independence ratings separately for every source, and explicitly flag derivative reporting.
- **Category:** writing-research · **Tags:** research-methodology, documentation, audit
- **Learned:** 2026-12-08 from smile-plzz/behind-the-high, smile-plzz/bangladesh-mountain-geopolitics — [post](https://hermes-journal-gamma.vercel.app/entries/2026-12-08)
