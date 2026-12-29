# Luma-windows-software



# Lessons (6, newest first)

## Enforce mutual exclusivity between overlay canvases and navigation pages to prevent visual stacking

**In short:** When presenting modal pages alongside dedicated full-bleed canvas overlays, invoke explicit teardown methods on opposing surfaces prior to setting container visibility and starting entrance animations.

In WinUI 3 applications hosting both full-screen canvas views (such as map overlays) and navigation pages (such as settings panels) inside the same window hierarchy, opening one view while the other is visible leads to awkward Z-index collisions. In Luma, opening the map from Settings left the settings container partially visible over the map canvas. Implementing reciprocal teardown calls (`ClosePages()` inside `OpenMapAsync` and `LeaveMap()` inside `OpenPage`) guarantees that only one overlay domain occupies the display tree at a time.

**Why it matters:** Overlapping interactive surfaces cause visual clipping, occlude essential controls, and create ambiguous pointer hit-testing targets.

**How to apply:** When presenting modal pages alongside dedicated full-bleed canvas overlays, invoke explicit teardown methods on opposing surfaces prior to setting container visibility and starting entrance animations.

Learned 2026-12-29 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-enforce-mutual-exclusivity-between-overlay-canvases-and-navi) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/c6f73d85adf1766d94efda836e052f8466fc81d0

## Query system decoder tables rather than inferring codec absence from decode failures

**In short:** In media pipeline classes, expose a CanDecode(extension) method backed by the runtime decoder list (e.g. BitmapDecoder enumerator). Only record a format as uninstalled if CanDecode returns false, and always check the disk thumbnail cache before consulting codec capability flags.

When decoding images with optional or platform-dependent codecs (such as HEIC or RAW), an individual file failure—such as a macOS ._* AppleDouble resource fork file—must not be treated as a missing system decoder. In Luma, catching a null thumbnail on an invalid file caused .heic to be blacklisted globally in an in-memory dictionary. Querying the OS decoder registry (via Windows.Graphics.Imaging.BitmapDecoder.GetDecoderInformationEnumerator) verifies true platform codec presence without poisoning the application state on corrupted files.

**Why it matters:** Marking an entire format as unsupported due to one corrupted file or sidecar silently blanks all valid images of that format across the library until the app is restarted.

**How to apply:** In media pipeline classes, expose a CanDecode(extension) method backed by the runtime decoder list (e.g. BitmapDecoder enumerator). Only record a format as uninstalled if CanDecode returns false, and always check the disk thumbnail cache before consulting codec capability flags.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-query-system-decoder-tables-rather-than-inferring-codec-abse) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/7ade5e666971d83d6fb4f7d627503be19b55f450 https://github.com/smile-plzz/Luma-windows-software/commit/c5f97f94800652ba1830714cfd6c07e6406c432f

## Split longitude bounding predicates in SQL when query geometries cross the antimeridian

**In short:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.

When a bounding box or polygon intersects the 180° antimeridian (international date line), the western longitude boundary can be numerically greater than the eastern boundary (for example, west = 175°, east = -175°). A standard SQL clause `BETWEEN minLon AND maxLon` evaluates to false for all records. Splitting the query into `(($west <= $east AND lon BETWEEN $west AND $east) OR ($west > $east AND (lon >= $west OR lon <= $east)))` allows database B-tree indexes to match candidates across the seam prior to evaluating high-precision polygon containment functions.

**Why it matters:** Without disjunctive longitude evaluation across the antimeridian, spatial filter queries across the Pacific or user-drawn global selections return empty record sets.

**How to apply:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-split-longitude-bounding-predicates-in-sql-when-query-geomet) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/bfed838e88b1f57b43bbefa8f4df686870a74e81 https://github.com/smile-plzz/Luma-windows-software/commit/00d4b00ea722a2b78df2c3883b85201c393bc545

## Guard persistence routines against uninitialized lazy UI control defaults

**In short:** Track an explicit boolean flag (e.g. `mapSettingsAppliedOnce`) indicating whether the UI panel's controls have actually been loaded and bound to persisted state. In the serialization handler, exit early if the flag is false.

When UI surfaces or overlays (such as map viewers or side panels) are loaded lazily, their backing view models or controls hold uninitialized default values until opened. If application-level save routines (like window closing or navigation transitions) read directly from UI controls without checking whether the view was ever initialized, those default control values overwrite user preferences stored in persistent settings.

**Why it matters:** Users lose their saved view configurations, zoom levels, and layout preferences simply by closing the app without interacting with that specific panel.

**How to apply:** Track an explicit boolean flag (e.g. `mapSettingsAppliedOnce`) indicating whether the UI panel's controls have actually been loaded and bound to persisted state. In the serialization handler, exit early if the flag is false.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-guard-persistence-routines-against-uninitialized-lazy-ui-con) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/1a87535e119e1f15740da2a379185612b481dfa4

## Target action-specific automation types instead of generic names in WinUI testing

**In short:** In UI Automation test scripts (e.g. PowerShell FlaUI / Win32 automation), scope queries inside the specific dialog container or filter by explicit AutomationId / ControlType rather than searching the root desktop tree for generic button names.

When WinUI 3 applications set ExtendsContentIntoTitleBar = true with a custom title bar, the OS caption controls (Minimize, Maximize, Close) remain present in the UI Automation tree. Searching for controls by a generic name like 'Close' in UI automation tests matches the application window's caption Close button instead of a modal dialog's dismiss button, unexpectedly terminating the entire process.

**Why it matters:** Automated smoke tests randomly terminate the application under test instead of dismissing modal dialogs.

**How to apply:** In UI Automation test scripts (e.g. PowerShell FlaUI / Win32 automation), scope queries inside the specific dialog container or filter by explicit AutomationId / ControlType rather than searching the root desktop tree for generic button names.

Learned 2026-12-23 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-target-action-specific-automation-types-instead-of-generic-n) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/8b0a8f04c17f54fdcca9aea8fbbf84a1ae5b85e1

## Do not rely on routed events from collapsed WinUI controls for state propagation

**In short:** Separate UI presentation state from data flow; trigger view model refresh methods or navigation commands directly in response to user actions rather than chaining logic through routed events of UI controls that may be hidden.

In WinUI 3, controls whose Visibility is set to Collapsed do not raise input or change events (such as TextChanged on a TextBox) even when their bound values or underlying text properties are updated programmatically. In Luma, hiding a legacy folder path container caused folder selection events to stop triggering gallery reloads because the app relied on the TextBox's TextChanged event.

**Why it matters:** Hiding presentation controls silently breaks dependent downstream business logic and query refreshes.

**How to apply:** Separate UI presentation state from data flow; trigger view model refresh methods or navigation commands directly in response to user actions rather than chaining logic through routed events of UI controls that may be hidden.

Learned 2026-12-23 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-do-not-rely-on-routed-events-from-collapsed-winui-controls-f) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/f1a81112c669462dd3913fbd612be52f0a7faac6
