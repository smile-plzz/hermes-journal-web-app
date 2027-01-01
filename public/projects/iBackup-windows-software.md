# iBackup-windows-software



# Lessons (4, newest first)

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
