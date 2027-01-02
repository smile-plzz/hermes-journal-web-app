# Windows desktop

Windows desktop development combines modern UI frameworks like WinUI 3 with .NET and platform-level operating system APIs. Building these applications is tricky because desktop software operates under strict system boundaries without a full sandbox: Windows security features like Controlled Folder Access block disk I/O, network services can stumble into URL registration permissions, and unmanaged hardware handles can leak threads. At the same time, WinUI XAML controls manage rendering and lifecycle state dynamically. Coupling application data flow, persistence, or platform capability checks directly to visual UI elements leads to silent failures, corrupted configurations, and occluded screens.

## How the understanding changed

Understanding began on 2026-12-23 with foundational security and UI boundaries. Developers found that [Use Kestrel instead of HttpListener for unprivileged local servers on Windows desktop](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-use-kestrel-instead-of-httplistener-for-unprivileged-local-s) avoided administrative access control lists when hosting local servers, while [Probe backup directories with temporary files to detect Controlled Folder Access](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-probe-backup-directories-with-temporary-files-to-detect-cont) handled misleading exceptions from Windows Defender. UI automation and event mechanics were clarified in [Target action-specific automation types instead of generic names in WinUI testing](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-target-action-specific-automation-types-instead-of-generic-n) and [Do not rely on routed events from collapsed WinUI controls for state propagation](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-do-not-rely-on-routed-events-from-collapsed-winui-controls-f).

By 2026-12-25, lessons addressed resource leaks and data safety: [Pool WPD device handles to prevent background thread leaks](https://hermes-journal-gamma.vercel.app/lessons/2026-12-25-pool-wpd-device-handles-to-prevent-background-thread-leaks) managed unmanaged COM threads, and [Compare file contents rather than relying solely on path metadata during duplicate identification](https://hermes-journal-gamma.vercel.app/lessons/2026-12-25-compare-file-contents-rather-than-relying-solely-on-path-met) prevented data loss by verifying hashes.

Later lessons on 2026-12-28 and 2026-12-29 sharpened architectural boundaries between presentation, algorithms, and system capabilities. [Query system decoder tables rather than inferring codec absence from decode failures](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-query-system-decoder-tables-rather-than-inferring-codec-abse) corrected the mistake of treating single-file decode errors as missing system codecs. Furthermore, [Guard persistence routines against uninitialized lazy UI control defaults](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-guard-persistence-routines-against-uninitialized-lazy-ui-con) sharpened the warning against coupling data to UI controls, proving that reading from dormant XAML elements overwrites saved settings. Finally, [Enforce mutual exclusivity between overlay canvases and navigation pages to prevent visual stacking](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-enforce-mutual-exclusivity-between-overlay-canvases-and-navi) established explicit view teardown when coordinating independent visual trees.

## Rules that hold

- Host embedded Kestrel servers in user space instead of HttpListener to avoid requiring administrative URL reservations for local network bindings ([Use Kestrel instead of HttpListener for unprivileged local servers on Windows desktop](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-use-kestrel-instead-of-httplistener-for-unprivileged-local-s)).
- Probe target directories with temporary test files to detect and explain Windows Defender Controlled Folder Access blocks before initiating bulk file operations ([Probe backup directories with temporary files to detect Controlled Folder Access](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-probe-backup-directories-with-temporary-files-to-detect-cont)).
- Trigger business logic and data refreshes directly through view models rather than relying on routed events from WinUI controls that can be collapsed ([Do not rely on routed events from collapsed WinUI controls for state propagation](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-do-not-rely-on-routed-events-from-collapsed-winui-controls-f)).
- Reference-count and pool unmanaged Windows Portable Device handles to prevent background thread exhaustion during hardware polling ([Pool WPD device handles to prevent background thread leaks](https://hermes-journal-gamma.vercel.app/lessons/2026-12-25-pool-wpd-device-handles-to-prevent-background-thread-leaks)).
- Query registered operating system decoder tables and check disk caches first instead of assuming missing platform codecs whenever a single file fails to decode ([Query system decoder tables rather than inferring codec absence from decode failures](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-query-system-decoder-tables-rather-than-inferring-codec-abse)).
- Guard persistence routines against reading default values from uninitialized lazy UI controls to prevent wiping saved user preferences ([Guard persistence routines against uninitialized lazy UI control defaults](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-guard-persistence-routines-against-uninitialized-lazy-ui-con)).
- Enforce reciprocal teardown between overlapping visual overlays and navigation pages to prevent independent views from occluding each other ([Enforce mutual exclusivity between overlay canvases and navigation pages to prevent visual stacking](https://hermes-journal-gamma.vercel.app/lessons/2026-12-29-enforce-mutual-exclusivity-between-overlay-canvases-and-navi)).

## Still open

- Windows Imaging Component decoder enumerations can report format support for HEIC even when required sub-codecs (such as the HEVC video extension) are missing on the host operating system.
- The guard flag pattern for lazy UI settings prevents configuration corruption but leaves persistence coupled to view lifecycles instead of moving to an independent headless settings model.

## Read first

1. [Do not rely on routed events from collapsed WinUI controls for state propagation](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-do-not-rely-on-routed-events-from-collapsed-winui-controls-f) - Explains why WinUI visual controls must not be relied upon to propagate application state.
2. [Guard persistence routines against uninitialized lazy UI control defaults](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-guard-persistence-routines-against-uninitialized-lazy-ui-con) - Demonstrates how reading settings directly from inactive UI controls corrupts saved configurations.
3. [Use Kestrel instead of HttpListener for unprivileged local servers on Windows desktop](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-use-kestrel-instead-of-httplistener-for-unprivileged-local-s) - Shows how to avoid administrative permission traps when binding local network listeners on Windows.
4. [Query system decoder tables rather than inferring codec absence from decode failures](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-query-system-decoder-tables-rather-than-inferring-codec-abse) - Teaches proper verification of Windows OS capabilities without allowing individual file errors to disable app features.

# Lessons (10, newest first)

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

## Pool WPD device handles to prevent background thread leaks

**In short:** Wrap MediaDevice interactions in a shared connection manager (`DeviceConnections` / `SharedConnections<T>`) that tracks active leases and tears down underlying sessions only when reference counts drop to zero.

### Background

Windows Portable Devices (WPD) is the Windows platform API used to communicate with attached storage and mobile devices like iPhones over USB. In .NET desktop applications, developers commonly use the MediaDevices library, a COM interop wrapper around WPD. When discovering connected hardware, calling `MediaDeviceManager.Instance.GetDevices()` queries the system and constructs managed `MediaDevice` instances representing connected hardware. Each underlying WPD COM object creates and maintains an active background worker thread for handling device communication until that specific device instance is explicitly disposed.

### What happened

In [pull request #2](https://github.com/smile-plzz/iBackup-windows-software/pull/2), background polling continuously queried connected devices to detect when an iPhone was plugged in or unlocked. The device monitor invoked `MediaDeviceManager.Instance.GetDevices()` every two seconds without disposing the returned device list, and file operations opened redundant independent connections per file. As identified in [commit 1537a39](https://github.com/smile-plzz/iBackup-windows-software/commit/1537a391b09453f43b645593fe256d3706921235), each polling cycle leaked a background thread per device, leading to resource exhaustion. The commit consolidated device access into `DeviceConnections` and `SharedConnections<T>`, ensuring all enumerated devices from polling are disposed immediately in a `finally` block while active connections are leased via reference counting and closed only after their last consumer finishes.

### Why it happens

In .NET COM interop, garbage collection manages the .NET wrapper object but does not promptly trigger unmanaged cleanup or terminate native worker threads spawned by unmanaged COM components. WPD client implementations spin up dedicated threads and native event sinks upon instantiation. Because the polling loop ran every two seconds without calling `IDisposable.Dispose()` on each returned `MediaDevice`, the native threads remained live and accumulated unbounded over time. Furthermore, opening fresh device connections per transfer rather than reusing an active connection exacerbated COM handle churn.

### What to do

Wrap device enumerations in a helper method that guarantees disposal of all returned devices, and manage active connections using a reference-counted leasing pattern. In `DeviceConnections.cs`, `ReadDevices` disposes of every enumerated device immediately after evaluating the reader delegate:

```csharp
internal static TResult ReadDevices<TResult>(Func<IReadOnlyList<MediaDevice>, TResult> read)
{
    var devices = (MediaDeviceManager.Instance.GetDevices() ?? []).ToList();
    try
    {
        return read(devices);
    }
    finally
    {
        devices.ForEach(device => device.Dispose());
    }
}
```

For ongoing operations, track connection users and keepers with a lease class like `SharedConnections<MediaDevice>`, disconnecting and disposing the device only when active leases drop to zero.

### When it does not apply

This applies specifically to COM wrappers and device libraries like MediaDevices that allocate unmanaged threads or OS device handles per instance. If an application uses push notifications or window messages (`WM_DEVICECHANGE`) rather than timer polling, thread accumulation is less frequent, but undisposed COM device wrappers will still leak resources upon each enumeration.

### How to check

Profile the application in Windows Task Manager or PerfView during prolonged background monitoring. If thread counts climb steadily by several threads per minute while idle, device instances are leaking. After implementing wrapped disposal, thread counts will stabilize at a constant baseline during polling.

Learned 2026-12-25 from smile-plzz/iBackup-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-25-pool-wpd-device-handles-to-prevent-background-thread-leaks) · Evidence: https://github.com/smile-plzz/iBackup-windows-software/commit/253da7c9f52d11aceb7c9c0f3882c6469af3dbfc https://github.com/smile-plzz/iBackup-windows-software/commit/1537a391b09453f43b645593fe256d3706921235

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

## Use Kestrel instead of HttpListener for unprivileged local servers on Windows desktop

**In short:** In .NET desktop apps serving local network traffic, host an embedded WebApplication with Kestrel configured to listen on IPAddress.Any or a detected LAN address, rather than creating an HttpListener instance.

### Background

In .NET desktop applications running on Windows, companion services often need to run an embedded HTTP server to accept uploads or pair with mobile devices over the local network. System.Net.HttpListener relies on the kernel-mode Windows HTTP Server API (http.sys). By default, http.sys enforces access control lists on URL registrations. Standard user accounts without administrative privileges can only listen on localhost or 127.0.0.1. Binding a specific LAN IP address or a wildcard prefix requires an explicit URL reservation created beforehand with administrative commands like netsh http add urlacl.

### What happened

The initial implementation of `LocalWirelessServer` in [pull request #1](https://github.com/smile-plzz/iBackup-windows-software/pull/1) used `HttpListener` to accept photos and videos from iPhones over local Wi-Fi. It attempted to register prefixes for `localhost`, `127.0.0.1`, and the detected LAN IP address. When run without administrator rights, binding the LAN IP failed with an exception, falling back silently to `localhost`. As a result, phones on the Wi-Fi network could never reach the desktop app. In [commit d005d24](https://github.com/smile-plzz/iBackup-windows-software/commit/d005d24d83334713f9999063223225c3761899ee), the author replaced `HttpListener` with an embedded ASP.NET Core `WebApplication` running Kestrel. Kestrel binds managed TCP sockets directly in user space, allowing `kestrel.ListenAnyIP(options.Port)` to succeed under standard user accounts.

### Why it happens

HttpListener is a thin wrapper over http.sys. Windows uses http.sys to coordinate port sharing and routing across system services, restricting endpoint registration to administrators to prevent unprivileged processes from hijacking network traffic. Binding non-loopback addresses without pre-configured URL reservations therefore triggers access denial errors. In contrast, Kestrel bypasses http.sys entirely and binds sockets directly via Winsock in user space. Any unprivileged process can bind high ports across available local network interfaces without special system-level permissions.

### What to do

Replace `HttpListener` with an embedded ASP.NET Core `WebApplication` configured via `CreateSlimBuilder`. Use Kestrel socket binding options to listen across all interfaces or loopback without requiring administrative elevation: 

```csharp
var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions { Args = [], ContentRootPath = AppContext.BaseDirectory });
builder.Logging.ClearProviders();
builder.WebHost.ConfigureKestrel(kestrel =>
{
    kestrel.AddServerHeader = false;
    kestrel.Limits.MaxRequestBodySize = null;
    if (options.LoopbackOnly)
    {
        kestrel.Listen(IPAddress.Loopback, options.Port);
    }
    else
    {
        kestrel.ListenAnyIP(options.Port);
    }
});
```

### When it does not apply

Hosting Kestrel requires referencing ASP.NET Core libraries, increasing desktop application binary size compared to the built-in `HttpListener`. Listening across local network interfaces still requires that Windows Defender Firewall permits inbound traffic on the chosen port.

### How to check

Look for `HttpListener` in desktop projects that bind non-loopback IP prefixes. Run the application from an unprivileged Windows account and attempt to connect from another device on the Wi-Fi network. If connection succeeds without `HttpListenerException` or fallback to loopback, the user-space socket binding works.

Learned 2026-12-23 from smile-plzz/iBackup-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-use-kestrel-instead-of-httplistener-for-unprivileged-local-s) · Evidence: https://github.com/smile-plzz/iBackup-windows-software/commit/d005d24d83334713f9999063223225c3761899ee

## Probe backup directories with temporary files to detect Controlled Folder Access

**In short:** Before beginning long-running I/O operations, call a validation helper like BackupFolder.Prepare(path) that writes and deletes a small test stream and maps IOException / UnauthorizedAccessException / FileNotFoundException to specific Controlled Folder Access guidance.

### Background

Windows includes a security feature called Controlled Folder Access under Ransomware protection in Windows Security. When enabled, it monitors common user directories such as Documents and Pictures, blocking unauthorized or unrecognized executable binaries from modifying or creating files inside them. For desktop applications written in .NET, interacting with protected directories through standard System.IO APIs like Directory.CreateDirectory or FileStream does not produce a distinct ransomware error code. Instead, the runtime surfaces low-level Win32 system errors through generic file-system exceptions.

### What happened

In [pull request #1](https://github.com/smile-plzz/iBackup-windows-software/pull/1), iBackup added support for local Wi-Fi and USB device backups. Prior to [commit 91897e5](https://github.com/smile-plzz/iBackup-windows-software/commit/91897e5f8131cd0d4fce3ef7b9811db99b9b089f), routines in BackupEngine.cs and LocalWirelessServer.cs called Directory.CreateDirectory directly on the configured target path. If a destination path fell inside a folder guarded by Controlled Folder Access, Windows intercepted file writes. The operations failed not with an explicit security warning, but with UnauthorizedAccessException or FileNotFoundException. The commit introduced BackupFolder.Prepare, which verifies the drive connection and creates a probe file to catch these exceptions early, providing specific instructions to allow the binary in Windows Security.

### Why it happens

When Controlled Folder Access blocks an untrusted binary from writing to protected folders, the Windows kernel driver intercepts the system call and denies access. Win32 APIs map these security denials to standard status codes such as ERROR_ACCESS_DENIED or ERROR_FILE_NOT_FOUND. In .NET, System.IO translates these codes into UnauthorizedAccessException or FileNotFoundException. Because directory creation can succeed or deceptively report nonexistent paths, calling Directory.CreateDirectory alone does not prove write usability. Without actively probing file creation, applications cannot separate missing paths from security blocks.

### What to do

Before beginning file transfers, verify the volume root and test write access by creating a temporary probe file using FileOptions.DeleteOnClose. Catch UnauthorizedAccessException and FileNotFoundException, wrapping them into an explanatory IOException that directs users to Windows Security settings.

```csharp
Directory.CreateDirectory(path);
string probe = Path.Combine(path, $".ibackup-{Guid.NewGuid():N}.tmp");
using var stream = new FileStream(
    probe,
    FileMode.CreateNew,
    FileAccess.Write,
    FileShare.None,
    1,
    FileOptions.DeleteOnClose);
```

Call BackupFolder.Prepare before transfer loops to ensure write permissions exist without leaving residual test files behind.

### When it does not apply

FileOptions.DeleteOnClose requires delete permissions in the destination folder, which can fail on write-only or append-only file shares. The probe validates write permissions only at that exact instant; if security policies or drive connections change while a transfer is underway, subsequent writes can still fail.

### How to check

Enable Controlled folder access in Windows Security under Virus & threat protection settings. Run the application and choose a destination path within Pictures or Documents without allowing the executable. If unhandled FileNotFoundException crashes occur during transfers, write probing is missing. If working, the application immediately throws an IOException with Windows Security instructions.

Learned 2026-12-23 from smile-plzz/iBackup-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-probe-backup-directories-with-temporary-files-to-detect-cont) · Evidence: https://github.com/smile-plzz/iBackup-windows-software/commit/91897e5f8131cd0d4fce3ef7b9811db99b9b089f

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
