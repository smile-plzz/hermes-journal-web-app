# Windows desktop



# Lessons (9, newest first)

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

## Guard persistence routines against uninitialized lazy UI control defaults

**In short:** Track an explicit boolean flag (e.g. `mapSettingsAppliedOnce`) indicating whether the UI panel's controls have actually been loaded and bound to persisted state. In the serialization handler, exit early if the flag is false.

When UI surfaces or overlays (such as map viewers or side panels) are loaded lazily, their backing view models or controls hold uninitialized default values until opened. If application-level save routines (like window closing or navigation transitions) read directly from UI controls without checking whether the view was ever initialized, those default control values overwrite user preferences stored in persistent settings.

**Why it matters:** Users lose their saved view configurations, zoom levels, and layout preferences simply by closing the app without interacting with that specific panel.

**How to apply:** Track an explicit boolean flag (e.g. `mapSettingsAppliedOnce`) indicating whether the UI panel's controls have actually been loaded and bound to persisted state. In the serialization handler, exit early if the flag is false.

Learned 2026-12-28 from smile-plzz/Luma-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-28-guard-persistence-routines-against-uninitialized-lazy-ui-con) · Evidence: https://github.com/smile-plzz/Luma-windows-software/commit/1a87535e119e1f15740da2a379185612b481dfa4

## Pool WPD device handles to prevent background thread leaks

**In short:** Wrap MediaDevice interactions in a shared connection manager (`DeviceConnections` / `SharedConnections<T>`) that tracks active leases and tears down underlying sessions only when reference counts drop to zero.

MediaDevices enumeration instantiates objects that own active threads until explicitly disposed. Frequent background polling without proper cleanup triggers severe resource exhaustion; using a reference-counted shared connection pool ensures handles are only opened when actively scanned or transferred and safely released afterward.

**Why it matters:** Unmanaged COM objects and unreleased threads accumulate over time, degrading application responsiveness and eventually freezing background device monitors.

**How to apply:** Wrap MediaDevice interactions in a shared connection manager (`DeviceConnections` / `SharedConnections<T>`) that tracks active leases and tears down underlying sessions only when reference counts drop to zero.

Learned 2026-12-25 from smile-plzz/iBackup-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-25-pool-wpd-device-handles-to-prevent-background-thread-leaks) · Evidence: https://github.com/smile-plzz/iBackup-windows-software/commit/253da7c9f52d11aceb7c9c0f3882c6469af3dbfc https://github.com/smile-plzz/iBackup-windows-software/commit/1537a391b09453f43b645593fe256d3706921235

## Compare file contents rather than relying solely on path metadata during duplicate identification

**In short:** Group candidate files by size first, compute deterministic content hashes, and require explicit user confirmation before moving redundant copies to the Recycle Bin.

Relying on file paths or timestamps alone when cleaning up duplicates can result in data loss if files are renamed or relocated. Verifying cryptographic hashes (`SHA-256`) and checking file sizes prior to recycling guarantees safe deduplication.

**Why it matters:** False-positive duplicate detection can permanently destroy distinct user files if they happen to share naming conventions across different source directories.

**How to apply:** Group candidate files by size first, compute deterministic content hashes, and require explicit user confirmation before moving redundant copies to the Recycle Bin.

Learned 2026-12-25 from smile-plzz/iBackup-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-25-compare-file-contents-rather-than-relying-solely-on-path-met) · Evidence: https://github.com/smile-plzz/iBackup-windows-software/commit/253da7c9f52d11aceb7c9c0f3882c6469af3dbfc https://github.com/smile-plzz/iBackup-windows-software/commit/2497ae4b77308db3cfaa3f12c2d003b2994c51f6

## Use Kestrel instead of HttpListener for unprivileged local servers on Windows desktop

**In short:** In .NET desktop apps serving local network traffic, host an embedded WebApplication with Kestrel configured to listen on IPAddress.Any or a detected LAN address, rather than creating an HttpListener instance.

System.Net.HttpListener delegates socket binding to http.sys, which requires administrative URL reservation (netsh http add urlacl) whenever binding to non-localhost addresses or custom high ports under standard user accounts. This caused Wi-Fi backup pairing to fail silently or throw Access Denied on client machines. ASP.NET Core Kestrel binds managed TCP sockets directly in user space without requiring http.sys ACLs or administrative elevation.

**Why it matters:** Using HttpListener forces desktop utilities to require Administrator privileges just to accept local LAN connections from mobile devices.

**How to apply:** In .NET desktop apps serving local network traffic, host an embedded WebApplication with Kestrel configured to listen on IPAddress.Any or a detected LAN address, rather than creating an HttpListener instance.

Learned 2026-12-23 from smile-plzz/iBackup-windows-software. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-23-use-kestrel-instead-of-httplistener-for-unprivileged-local-s) · Evidence: https://github.com/smile-plzz/iBackup-windows-software/commit/d005d24d83334713f9999063223225c3761899ee

## Probe backup directories with temporary files to detect Controlled Folder Access

**In short:** Before beginning long-running I/O operations, call a validation helper like BackupFolder.Prepare(path) that writes and deletes a small test stream and maps IOException / UnauthorizedAccessException / FileNotFoundException to specific Controlled Folder Access guidance.

Windows Defender Controlled Folder Access (Ransomware protection) guards standard user folders like Pictures and Documents. When an untrusted desktop binary attempts to create directories or files in these locations, the Windows API frequently surfaces this not as an explicit permission error, but as a misleading FileNotFoundException or UnauthorizedAccessException. Probing target directories with a probe file opened using FileOptions.DeleteOnClose allows the app to trap these specific exceptions before starting transfers and explain how to allow the executable in Windows Security.

**Why it matters:** Users see obscure file-missing crashes after long scans instead of being told their ransomware settings blocked the app.

**How to apply:** Before beginning long-running I/O operations, call a validation helper like BackupFolder.Prepare(path) that writes and deletes a small test stream and maps IOException / UnauthorizedAccessException / FileNotFoundException to specific Controlled Folder Access guidance.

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
