# trek-route-visualizer-web-app



# Lessons (3, newest first)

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
