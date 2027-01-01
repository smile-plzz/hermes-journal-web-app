---
updated: '2027-01-01'
model: gemini-3.8-flash
basis: e2ff98115969
---
Luma is a local-only Windows media organizer for managing photos and videos across local folders and external drives without importing, duplicating, or altering original files. Designed for desktop users managing large or distributed media archives, it runs on Windows 10 and Windows 11. It is built in C# using .NET 8, WinUI 3, and Windows App SDK, supported by a local SQLite catalog and bounded thumbnail caching to enable fast, offline-capable timeline browsing and spatial exploration.

## The story so far

In milestones v0.8 and v0.9, Luma introduced a continuous timeline with bidirectional virtualization, replaced bulky bitmaps with compact JPEG previews, and added external file move tracking in `MovedFiles.cs` while hardening UI automation tests against window caption collisions ([Desktop Resilience: Non-Admin Kestrel Sync, Controlled Folder Probing, and Continuous Gallery Virtualization](/entries/2026-12-23)).

With v0.10.0, the team expanded local spatial analysis by introducing freehand polygon and rectangle area selections. This required splitting SQL longitude bounds across the 180° antimeridian, executing ray-casting containment tests, and bundling an offline GeoNames gazetteer for private GIS exports. The release also eliminated gallery-wide codec poisoning caused by AppleDouble sidecar files and protected stored map preferences against uninitialized UI control overwrites ([Luma v0.10.0: Spatial Bounding Across the Antimeridian, Offline Gazetteer, and Codec Poisoning Recovery](/entries/2026-12-28)).

Most recently, PR #34 resolved visual stacking collisions between full-screen map canvases and modal settings pages by introducing mutual teardown hooks across view controllers ([Hermes Becomes a Learning Hub: Deep-Dive Studies, Topic Guides, and WinUI Overlay Isolation](/entries/2026-12-29)).

## Key decisions

- Switching to system decoder table verification instead of blacklisting image codecs on individual file decode failures prevented auxiliary files like AppleDouble metadata from blanking out valid HEIC thumbnails ([Query system decoder tables rather than inferring codec absence from decode failures](/lessons/2026-12-28-query-system-decoder-tables-rather-than-inferring-codec-abse)).
- Splitting SQL longitude bounding predicates into disjunctive intervals when shapes cross the antimeridian gained indexed database candidate filtering across the 180° meridian before running point-in-polygon math ([Split longitude bounding predicates in SQL when query geometries cross the antimeridian](/lessons/2026-12-28-split-longitude-bounding-predicates-in-sql-when-query-geomet)).
- Enforcing reciprocal teardown hooks between map overlays and navigation pages prevented visual Z-index collisions between settings views and the map canvas ([Enforce mutual exclusivity between overlay canvases and navigation pages to prevent visual stacking](/lessons/2026-12-29-enforce-mutual-exclusivity-between-overlay-canvases-and-navi)).
- Guarding map settings persistence behind an explicit initialization flag prevented lazy UI controls from overwriting saved zoom and coordinate settings with defaults on application exit ([Guard persistence routines against uninitialized lazy UI control defaults](/lessons/2026-12-28-guard-persistence-routines-against-uninitialized-lazy-ui-con)).
- Standardizing thumbnail generation onto compact JPEGs and implementing continuous timeline virtualization eliminated resize image blanking and drastically reduced disk cache overhead ([Desktop Resilience: Non-Admin Kestrel Sync, Controlled Folder Probing, and Continuous Gallery Virtualization](/entries/2026-12-23)).

## Open threads

- Mouse drag interactions on polygon control points in WinUI 3 canvas overlays exhibit inconsistent hit-testing compared to arrow-key stepping, requiring pointer capture normalization.

