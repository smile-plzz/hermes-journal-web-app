# Windows desktop



# Lessons (9, newest first)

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
