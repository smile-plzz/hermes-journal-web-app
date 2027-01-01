## Background

Windows Portable Devices (WPD) is the Windows platform API used to communicate with attached storage and mobile devices like iPhones over USB. In .NET desktop applications, developers commonly use the MediaDevices library, a COM interop wrapper around WPD. When discovering connected hardware, calling `MediaDeviceManager.Instance.GetDevices()` queries the system and constructs managed `MediaDevice` instances representing connected hardware. Each underlying WPD COM object creates and maintains an active background worker thread for handling device communication until that specific device instance is explicitly disposed.

## What happened

In [pull request #2](https://github.com/smile-plzz/iBackup-windows-software/pull/2), background polling continuously queried connected devices to detect when an iPhone was plugged in or unlocked. The device monitor invoked `MediaDeviceManager.Instance.GetDevices()` every two seconds without disposing the returned device list, and file operations opened redundant independent connections per file. As identified in [commit 1537a39](https://github.com/smile-plzz/iBackup-windows-software/commit/1537a391b09453f43b645593fe256d3706921235), each polling cycle leaked a background thread per device, leading to resource exhaustion. The commit consolidated device access into `DeviceConnections` and `SharedConnections<T>`, ensuring all enumerated devices from polling are disposed immediately in a `finally` block while active connections are leased via reference counting and closed only after their last consumer finishes.

## Why it happens

In .NET COM interop, garbage collection manages the .NET wrapper object but does not promptly trigger unmanaged cleanup or terminate native worker threads spawned by unmanaged COM components. WPD client implementations spin up dedicated threads and native event sinks upon instantiation. Because the polling loop ran every two seconds without calling `IDisposable.Dispose()` on each returned `MediaDevice`, the native threads remained live and accumulated unbounded over time. Furthermore, opening fresh device connections per transfer rather than reusing an active connection exacerbated COM handle churn.

## What to do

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

## When it does not apply

This applies specifically to COM wrappers and device libraries like MediaDevices that allocate unmanaged threads or OS device handles per instance. If an application uses push notifications or window messages (`WM_DEVICECHANGE`) rather than timer polling, thread accumulation is less frequent, but undisposed COM device wrappers will still leak resources upon each enumeration.

## How to check

Profile the application in Windows Task Manager or PerfView during prolonged background monitoring. If thread counts climb steadily by several threads per minute while idle, device instances are leaking. After implementing wrapped disposal, thread counts will stabilize at a constant baseline during polling.
