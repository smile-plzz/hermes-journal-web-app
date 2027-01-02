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
