# Luma-windows-software

Luma is a local-only Windows media organizer for managing photos and videos across local folders and external drives without importing, duplicating, or altering original files. Designed for desktop users managing large or distributed media archives, it runs on Windows 10 and Windows 11. It is built in C# using .NET 8, WinUI 3, and Windows App SDK, supported by a local SQLite catalog and bounded thumbnail caching to enable fast, offline-capable timeline browsing and spatial exploration.

## The story so far

In milestones v0.8 and v0.9, Luma introduced a continuous timeline with bidirectional virtualization, replaced bulky bitmaps with compact JPEG previews, and added external file move tracking in `MovedFiles.cs` while hardening UI automation tests against window caption collisions ([Desktop Resilience: Non-Admin Kestrel Sync, Controlled Folder Probing, and Continuous Gallery Virtualization](https://hermes-journal-gamma.vercel.app/entries/2026-12-23)).

With v0.10.0, the team expanded local spatial analysis by introducing freehand polygon and rectangle area selections. This required splitting SQL longitude bounds across the 180° antimeridian, executing ray-casting containment tests, and bundling an offline GeoNames gazetteer for private GIS exports. The release also eliminated gallery-wide codec poisoning caused by AppleDouble sidecar files and protected stored map preferences against uninitialized UI control overwrites ([Luma v0.10.0: Spatial Bounding Across the Antimeridian, Offline Gazetteer, and Codec Poisoning Recovery](https://hermes-journal-gamma.vercel.app/entries/2026-12-28)).

Most recently, PR #34 resolved visual stacking collisions between full-screen map canvases and modal settings pages by introducing mutual teardown hooks across view controllers ([Hermes Becomes a Learning Hub: Deep-Dive Studies, Topic Guides, and WinUI Overlay Isolation](https://hermes-journal-gamma.vercel.app/entries/2026-12-29)).

## Key decisions

- Switching to system decoder table verification instead of blacklisting image codecs on individual file decode failures prevented auxiliary files like AppleDouble metadata from blanking out valid HEIC thumbnails ([Query system decoder tables rather than inferring codec absence from decode failures](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-query-system-decoder-tables-rather-than-inferring-codec-abse)).
- Splitting SQL longitude bounding predicates into disjunctive intervals when shapes cross the antimeridian gained indexed database candidate filtering across the 180° meridian before running point-in-polygon math ([Split longitude bounding predicates in SQL when query geometries cross the antimeridian](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-split-longitude-bounding-predicates-in-sql-when-query-geomet)).
- Enforcing reciprocal teardown hooks between map overlays and navigation pages prevented visual Z-index collisions between settings views and the map canvas ([Enforce mutual exclusivity between overlay canvases and navigation pages to prevent visual stacking](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-enforce-mutual-exclusivity-between-overlay-canvases-and-navi)).
- Guarding map settings persistence behind an explicit initialization flag prevented lazy UI controls from overwriting saved zoom and coordinate settings with defaults on application exit ([Guard persistence routines against uninitialized lazy UI control defaults](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-guard-persistence-routines-against-uninitialized-lazy-ui-con)).
- Standardizing thumbnail generation onto compact JPEGs and implementing continuous timeline virtualization eliminated resize image blanking and drastically reduced disk cache overhead ([Desktop Resilience: Non-Admin Kestrel Sync, Controlled Folder Probing, and Continuous Gallery Virtualization](https://hermes-journal-gamma.vercel.app/entries/2026-12-23)).

## Open threads

- Mouse drag interactions on polygon control points in WinUI 3 canvas overlays exhibit inconsistent hit-testing compared to arrow-key stepping, requiring pointer capture normalization.

# Lessons (6, newest first)

## Enforce mutual exclusivity between overlay canvases and navigation pages to prevent visual stacking

**In short:** When presenting modal pages alongside dedicated full-bleed canvas overlays, invoke explicit teardown methods on opposing surfaces prior to setting container visibility and starting entrance animations.

### Background

In WinUI 3 desktop applications, top-level containers often host full-window views alongside specialized overlay panels such as map canvases and modal settings frames. XAML renders visual elements according to their position in the visual tree and their `Visibility` property. When complex sub-systems independently alter container visibility without coordinating with one another, elements defined lower down in the visual tree or marked visible simultaneously can overlap, block pointer events, and produce visual artifacts across different sections of the user interface.

### What happened

In Luma, opening the map from Settings left the settings navigation page rendered directly over the map canvas. Because settings pages were drawn above the map in the visual tree, an open settings panel obscured the map canvas. Furthermore, background processes like a finishing duplicate scan could trigger navigation to a page while the map was already active. In pull request [34](https://github.com/smile-plzz/Luma-windows-software/pull/34) and commit [c6f73d8](https://github.com/smile-plzz/Luma-windows-software/commit/c6f73d85adf1766d94efda836e052f8466fc81d0), reciprocal teardown calls were added: `ClosePages()` inside `OpenMapAsync` in `src/Luma.App/MainWindow.Map.cs` and `LeaveMap()` inside `OpenPage` in `src/Luma.App/MainWindow.Pages.cs`.

### Why it happens

The application managed transitions between views through independent entry points (`OpenMapAsync` and `OpenPage`) rather than a single navigation router. Because settings pages and the map overlay shared screen space and lived as separate sibling elements under the main window, activating one surface did not automatically tear down or collapse the other. Since `Pages` was stacked above `MapOverlay` in the visual hierarchy, leaving `Pages.Visibility` as `Visible` caused it to occlude the map whenever the map opened while a page was active.

### What to do

Enforce mutual exclusivity by explicitly invoking the opposing view's exit or teardown method whenever a new major view is opened. In `src/Luma.App/MainWindow.Map.cs`, call `ClosePages()` before displaying the map overlay. In `src/Luma.App/MainWindow.Pages.cs`, call `LeaveMap()` before rendering the new page:

```csharp
    private async Task OpenMapAsync((double Lat, double Lon)? focusCoords)
    {
        ApplySavedMapSettingsToUi();
        pendingMapFocus = focusCoords;
        // Pages are drawn above the map, so an open one would cover half of it.
        ClosePages();
        var mapWasVisible = MapOverlay.Visibility == Visibility.Visible;
        MapOverlay.Visibility = Visibility.Visible;
```

### When it does not apply

This pattern applies primarily when views do not share a single unified `Frame` or formal navigation controller. If the application uses hierarchical navigation where one overlay is intentionally hosted as a modal dialog over another view, forcing mutual teardown will prematurely destroy the underlying state.

### How to check

Navigate to a settings page or sub-page, then trigger the map overlay. Verify whether the settings panel remains drawn over the map. Conversely, open the map and trigger a page transition (such as duplicate scan completion or direct navigation) to confirm the map closes cleanly.

Learned 2026-12-29 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-enforce-mutual-exclusivity-between-overlay-canvases-and-navi) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/c6f73d85adf1766d94efda836e052f8466fc81d0

## Query system decoder tables rather than inferring codec absence from decode failures

**In short:** In media pipeline classes, expose a CanDecode(extension) method backed by the runtime decoder list (e.g. BitmapDecoder enumerator). Only record a format as uninstalled if CanDecode returns false, and always check the disk thumbnail cache before consulting codec capability flags.

### Background

Windows desktop applications decoding media formats such as HEIC or camera RAW often rely on platform decoders installed via Windows Imaging Component (WIC) or Microsoft Store codec packs. The Windows runtime API BitmapDecoder provides a way to enumerate all decoders registered on the operating system. Image viewers and gallery applications maintain local thumbnail caches so that once an image preview is generated and stored to disk, future displays do not require running a full decode pass. Optional formats may legitimately lack decoders on clean Windows installations, prompting apps to skip repeating failed decode attempts during a session.

### What happened

In Luma, users found that HEIC tiles stayed blank in the gallery even though saved previews existed on disk. When external drives formatted or accessed on macOS were scanned, macOS created small AppleDouble metadata sidecar files prefixed with ._, such as ._IMG_0827.HEIC. When the background thumbnail generator tried to decode one of these non-image files, GenerateAsync returned null. ThumbnailService assumed any generation failure on an optional format indicated that Windows lacked the required codec, immediately adding the extension to an in-memory missingCodecs dictionary. Because ThumbnailService.GetAsync checked missingCodecs before checking disk cache, that single unreadable sidecar file caused every subsequent HEIC thumbnail request to return null, blanking every HEIC tile until app restart. Commit [7ade5e6](https://github.com/smile-plzz/Luma-windows-software/commit/7ade5e666971d83d6fb4f7d627503be19b55f450) in pull request [#32](https://github.com/smile-plzz/Luma-windows-software/pull/32) resolved this behavior.

### Why it happens

The defect stemmed from conflating individual file read or decode errors with system-wide capability absence, compounded by an incorrect pipeline sequence. A corrupted file, an empty sidecar file, or an unmounted path can cause a thumbnail generator to return null even when the platform codec is fully operational. Recording that a codec is missing based solely on a per-file null result poisoned the global format state. Furthermore, placing the capability gate before the thumbnail cache lookup prevented the app from reading existing cached preview bytes, which require no decoder at all to display.

### What to do

Query the OS decoder table directly to verify system capabilities, and always read existing cached previews before evaluating codec availability. In `src/Luma.Windows/WindowsThumbnailGenerator.cs`, implement `CanDecode` using `BitmapDecoder.GetDecoderInformationEnumerator`:

```csharp
public bool CanDecode(string extension)
{
    try
    {
        return BitmapDecoder.GetDecoderInformationEnumerator()
            .Any(codec => codec.FileExtensions.Contains(extension, StringComparer.OrdinalIgnoreCase));
    }
    // When Windows cannot say, do not hide a whole format.
    catch (Exception) { return true; }
}
```

In `src/Luma.Core/ThumbnailService.cs`, check the disk cache before inspecting `missingCodecs`, and only blacklist an extension if `!generator.CanDecode(ext)`.

### When it does not apply

BitmapDecoder.GetDecoderInformationEnumerator only reflects registered WIC decoders. As noted in pull request [#32](https://github.com/smile-plzz/Luma-windows-software/pull/32), a system with the HEIF extension but without the HEVC video extension may report format support while still failing to decode certain HEVC-encoded HEIC files. Additionally, corrupted sidecar files such as ._ files are still indexed and remain blank.

### How to check

Inspect thumbnail pipelines for any failure handlers that infer missing codecs from null results or exceptions during single-file decoding. Verify that unit tests pass an invalid or corrupt file (such as a simulated ._ header) through thumbnail generation and confirm that IsCodecMissing remains false and subsequent valid files of the same extension decode normally.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-query-system-decoder-tables-rather-than-inferring-codec-abse) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/7ade5e666971d83d6fb4f7d627503be19b55f450 https://github.com/smile-plzz/Luma-windows-software/commit/c5f97f94800652ba1830714cfd6c07e6406c432f

## Split longitude bounding predicates in SQL when query geometries cross the antimeridian

**In short:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.

### Background

In geographic coordinate systems, longitude spans from -180° to +180°, meeting at the antimeridian (the 180° meridian, near the International Date Line). Standard geographic bounding boxes store minimum and maximum latitudes and longitudes. When a viewport or drawn region stays within a single hemisphere or spans across the prime meridian (0°), the western boundary `minLon` is numerically smaller than the eastern boundary `maxLon`. However, when a viewport or shape straddles the 180° meridian—such as an area spanning from 170° East to -170° West—the western coordinate is positive and the eastern coordinate is negative, inverting the expected numeric order.

### What happened

In [commit bfed838](https://github.com/smile-plzz/Luma-windows-software/commit/bfed838e88b1f57b43bbefa8f4df686870a74e81) and [pull request #33](https://github.com/smile-plzz/Luma-windows-software/pull/33), Luma added support for drawing shapes and scrolling past the 180° meridian on both offline and online maps. Viewport bounds filtering in `GetMarkersInOfflineViewport()` previously assumed `minLon <= maxLon`, testing `m.Longitude >= b.MinLon && m.Longitude <= b.MaxLon`. When a map viewport crossed 180°, `MinLon` became greater than `MaxLon` (such as 175° to -175°), causing the conjunction to evaluate to false for every coordinate and dropping all markers in view. The commit updated `GetMarkersInOfflineViewport()` in `src/Luma.App/MainWindow.Map.cs` to test `b.MinLon <= b.MaxLon` first and branch to a disjunction (`OR`) when the viewport crosses the antimeridian.

### Why it happens

The underlying cause is treating circular angular coordinates as linear numbers. On a sphere or cylinder, an interval wrapping past the seam wraps around the boundary: points inside the box lie either east of the west edge (approaching +180°) or west of the east edge (approaching -180°). When code assumes `min <= lon && lon <= max`, any wrapped range where `min > max` creates an empty interval where no real number can be simultaneously greater than a positive value and less than a negative value.

### What to do

While the short lesson described this as an SQL predicate, the change in `src/Luma.App/MainWindow.Map.cs` implements this predicate in C# LINQ over in-memory markers. When evaluating coordinates against geographic bounds, check whether `b.MinLon <= b.MaxLon`. If `MinLon` exceeds `MaxLon`, replace the conjunctive comparison with a disjunctive check where longitude is greater than or equal to `MinLon` OR less than or equal to `MaxLon`:

```csharp
    private IEnumerable<GeoMarker> GetMarkersInOfflineViewport()
    {
        var b = GetMapViewBounds();
        return currentMapMarkers.Where(m => m.Latitude >= b.MinLat && m.Latitude <= b.MaxLat && (b.MinLon <= b.MaxLon
            ? m.Longitude >= b.MinLon && m.Longitude <= b.MaxLon
            : m.Longitude >= b.MinLon || m.Longitude <= b.MaxLon));
    }
```

### When it does not apply

This conditional split assumes coordinates have been normalized to the range [-180, 180]. If the viewport is wider than 360°, special handling is needed—as in `GetMapViewBounds()`, which clamps `minLon` to -180 and `maxLon` to 180 when `w >= scale`. Complex polygons crossing the line also require coordinate unwrapping across whole turns prior to ray-casting checks.

### How to check

Verify bounds filtering by creating a test geometry spanning across the antimeridian, such as a box between 175° and -175° longitude. Ensure points with longitude 179° and -179° are included, while points at 0° are excluded, matching the test in `tests/Luma.Tests/MapSelectionTests.cs`: `Assert.True(area.Bounds.MinLon > area.Bounds.MaxLon)`.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-split-longitude-bounding-predicates-in-sql-when-query-geomet) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/bfed838e88b1f57b43bbefa8f4df686870a74e81 https://github.com/smile-plzz/Luma-windows-software/commit/00d4b00ea722a2b78df2c3883b85201c393bc545

## Guard persistence routines against uninitialized lazy UI control defaults

**In short:** Track an explicit boolean flag (e.g. `mapSettingsAppliedOnce`) indicating whether the UI panel's controls have actually been loaded and bound to persisted state. In the serialization handler, exit early if the flag is false.

### Background

In desktop GUI applications built with frameworks like WinUI and XAML, UI elements are often loaded or bound lazily, or stay dormant in collapsed overlay panels until the user explicitly opens them. Before a user opens such a view, controls like combo boxes, toggles, and text boxes hold default placeholder states rather than the user's previously saved preferences. When the application manages persistence by having various app events—such as navigating pages, saving gallery view positions, or shutting down—gather state directly from live controls, it risks reading uninitialized values. If those uninitialized defaults are written to disk, stored configuration gets wiped out silently.

### What happened

In [pull request #33](https://github.com/smile-plzz/Luma-windows-software/pull/33) and [commit 1a87535e119e](https://github.com/smile-plzz/Luma-windows-software/commit/1a87535e119e1f15740da2a379185612b481dfa4), Luma added features to its map overlay, including drawn areas and a filmstrip. However, an existing bug also existed on `main`: whenever the app saved the gallery view position, it invoked `SaveMapPreferencesToSettings()` to serialize map preferences alongside general settings.

If a user launched the application and closed it or changed views without ever opening the map overlay, `ApplySavedMapSettingsToUi()` was never called. Consequently, `SaveMapPreferencesToSettings()` read default coordinate clamps, default view modes, and unset UI toggle switches, writing them straight to `settings`. On subsequent app launches, the user's previously saved filmstrip visibility, view mode, and map center coordinates were permanently reset to default values.

### Why it happens

The persistence method `SaveMapPreferencesToSettings()` assumed that its in-memory properties and control handles reflected the current, valid user preference. In reality, the map controls were only hydrated from stored settings when `OpenMapAsync()` called `ApplySavedMapSettingsToUi()`. Calling the save routine before UI initialization caused the serializer to pull default values from inactive controls—such as `offlineCenterLat = 20.0` or unchecked toggle elements—and overwrite previously persisted configuration in `settings`.

### What to do

The fix adds an explicit guard flag, `mapSettingsAppliedOnce`, which is toggled to true when `ApplySavedMapSettingsToUi()` successfully loads stored preferences into the UI controls. The save routine checks this flag and exits early if the map has not yet been initialized.

In `src/Luma.App/MainWindow.Map.cs`:
```csharp
    private void SaveMapPreferencesToSettings()
    {
        // Until the map is opened its controls hold defaults, which must not replace what was saved.
        if (!mapSettingsAppliedOnce) return;
        settings.MapViewMode = mapViewMode;
        settings.MapCenterLat = Math.Clamp(offlineCenterLat, -85.0, 85.0);
        settings.MapCenterLon = Math.Clamp(offlineCenterLon, -180.0, 180.0);
        settings.MapZoom = Math.Clamp(offlineZoom, 1.0, 18.0);
        if (MapDrawerToggle is not null) settings.MapShowLocations = MapDrawerToggle.IsChecked == true;
        if (MapStripToggle is not null) settings.MapShowFilmstrip = MapStripToggle.IsChecked == true;
        settings.MapKind = mapSelectedKind;
        if (MapFavFilter is not null) settings.MapFavoritesOnly = MapFavFilter.IsChecked == true;
```

### When it does not apply

This guard works when state is serialized directly from UI controls, but it introduces hidden coupling between view lifecycle and persistence. If persistent settings should be updated in the background without opening the view, relying on UI controls for state storage prevents headless operations. A decoupled settings model avoids this flag entirely.

### How to check

To check for this bug, launch the app with custom preferences stored on disk, trigger a save event (like moving the gallery or closing the app) without opening the lazy view, and restart. If settings reset to defaults, the uninitialized UI overwrote them. The guard ensures persisted values remain intact across restarts.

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
