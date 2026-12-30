# Maps and routes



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

## Split longitude bounding predicates in SQL when query geometries cross the antimeridian

**In short:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.

When a bounding box or polygon intersects the 180° antimeridian (international date line), the western longitude boundary can be numerically greater than the eastern boundary (for example, west = 175°, east = -175°). A standard SQL clause `BETWEEN minLon AND maxLon` evaluates to false for all records. Splitting the query into `(($west <= $east AND lon BETWEEN $west AND $east) OR ($west > $east AND (lon >= $west OR lon <= $east)))` allows database B-tree indexes to match candidates across the seam prior to evaluating high-precision polygon containment functions.

**Why it matters:** Without disjunctive longitude evaluation across the antimeridian, spatial filter queries across the Pacific or user-drawn global selections return empty record sets.

**How to apply:** In SQLite or relational query builders dealing with geographic coordinates, check whether bounds.MinLon > bounds.MaxLon. Use a compound WHERE clause handling both standard and wrapped intervals before dispatching candidate coordinates to UDF ray-casting checks.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-split-longitude-bounding-predicates-in-sql-when-query-geomet) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/bfed838e88b1f57b43bbefa8f4df686870a74e81 https://github.com/smile-plzz/Luma-windows-software/commit/00d4b00ea722a2b78df2c3883b85201c393bc545

## Enforce coordinate uniqueness across gazetteer entities to prevent occluded map markers

**In short:** In test suites for map data, assert that `new Set(places.map(p => `${p.lat},${p.lng}`)).size === places.length`, and model multi-event sites under a single shared place ID.

In web map engines without runtime spiderfying or physics-based decluttering, assigning identical lat/lng coordinates to distinct place markers causes DOM elements to stack directly atop one another, making the underlying entity impossible to hover, click, or inspect. Adding a build-time test that checks for duplicate lat/lng strings across place records forces shared locations to map to a single place container holding multiple events.

**Why it matters:** Occluded markers silently hide historical events and break click-driven drawer navigation.

**How to apply:** In test suites for map data, assert that `new Set(places.map(p => `${p.lat},${p.lng}`)).size === places.length`, and model multi-event sites under a single shared place ID.

Learned 2026-12-24 from smile-plzz/bangla-archive-map-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-24-enforce-coordinate-uniqueness-across-gazetteer-entities-to-p) · Evidence: https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49

## Use frame-locked stepping and paused MediaRecorders for deterministic WebGL video export

**In short:** In canvas recording services, implement an explicit frame loop where mediaSec = frameIndex / fps. Call canvas.captureStream(0), invoke requestFrame() on the video track, and temporarily pause the MediaRecorder between render passes until all required assets or WebGL tiles are confirmed loaded.

Pacing canvas recording against wall-clock time causes video duration inflation whenever 3D tile loading or canvas rendering stutters. Stepping the simulation state by exactly 1/fps increments while keeping MediaRecorder paused—resuming it only during requestFrame() when tiles are loaded—guarantees exact video output length regardless of machine speed.

**Why it matters:** Exported animations stretch unpredictably (often 20–40% longer than configured) if frame rendering times exceed the nominal frame budget.

**How to apply:** In canvas recording services, implement an explicit frame loop where mediaSec = frameIndex / fps. Call canvas.captureStream(0), invoke requestFrame() on the video track, and temporarily pause the MediaRecorder between render passes until all required assets or WebGL tiles are confirmed loaded.

Learned 2026-12-22 from smile-plzz/trek-route-visualizer-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-use-frame-locked-stepping-and-paused-mediarecorders-for-dete) · Evidence: https://github.com/smile-plzz/trek-route-visualizer-web-app/commit/723f52dd5de3e453d0ecc2302f577c173a1e3a1f

## Decouple immutable source point metadata from mutable user waypoint edits

**In short:** In spatial and track processors, treat parsed points (RawPoint/TrekPoint) as read-only. Store user customisations (labels, categories, priority) in a separate WaypointMetaMap dictionary keyed by point ID, and merge them on demand via pure selector functions (e.g. buildWaypointViews).

Storing user-edited display names or categories directly on raw trackpoint objects corrupts original EXIF filenames and breaks point matching during recalculations. Maintaining an independent metadata map keyed by point ID preserves original filenames, descriptions, and timestamps intact for round-trip GPX/EXIF exports.

**Why it matters:** Modifying raw point models prevents re-exporting original file metadata and causes silent identifier mismatch bugs during route recalculations.

**How to apply:** In spatial and track processors, treat parsed points (RawPoint/TrekPoint) as read-only. Store user customisations (labels, categories, priority) in a separate WaypointMetaMap dictionary keyed by point ID, and merge them on demand via pure selector functions (e.g. buildWaypointViews).

Learned 2026-12-22 from smile-plzz/trek-route-visualizer-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-22-decouple-immutable-source-point-metadata-from-mutable-user-w) · Evidence: https://github.com/smile-plzz/trek-route-visualizer-web-app/commit/bdae3e02a5f7e55c298492844c82c6e061a65426

## Interpolate boundary points during privacy trims on sparse routes

**In short:** Check whether remaining real points fall below a safe threshold after applying distance filters, and explicitly interpolate synthetic boundary points at the trim limits.

When privacy trimming removes track segments near trailheads, sparse photo datasets risk falling back to exposing original start and end coordinates. Inserting synthetic interpolated boundary points guarantees complete coordinate masking.

**Why it matters:** Failing to mask boundary points on sparse routes compromises user location privacy by leaking exact trailheads and campsites.

**How to apply:** Check whether remaining real points fall below a safe threshold after applying distance filters, and explicitly interpolate synthetic boundary points at the trim limits.

Learned 2026-12-15 from smile-plzz/trek-route-visualizer-web-app. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-15-interpolate-boundary-points-during-privacy-trims-on-sparse-r) · Evidence: https://github.com/smile-plzz/trek-route-visualizer-web-app/commit/9b64db08986191d0228d7ee2dd954a9d10b435b6
