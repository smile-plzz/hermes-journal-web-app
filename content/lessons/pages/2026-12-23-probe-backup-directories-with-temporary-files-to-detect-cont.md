## Background

Windows includes a security feature called Controlled Folder Access under Ransomware protection in Windows Security. When enabled, it monitors common user directories such as Documents and Pictures, blocking unauthorized or unrecognized executable binaries from modifying or creating files inside them. For desktop applications written in .NET, interacting with protected directories through standard System.IO APIs like Directory.CreateDirectory or FileStream does not produce a distinct ransomware error code. Instead, the runtime surfaces low-level Win32 system errors through generic file-system exceptions.

## What happened

In [pull request #1](https://github.com/smile-plzz/iBackup-windows-software/pull/1), iBackup added support for local Wi-Fi and USB device backups. Prior to [commit 91897e5](https://github.com/smile-plzz/iBackup-windows-software/commit/91897e5f8131cd0d4fce3ef7b9811db99b9b089f), routines in BackupEngine.cs and LocalWirelessServer.cs called Directory.CreateDirectory directly on the configured target path. If a destination path fell inside a folder guarded by Controlled Folder Access, Windows intercepted file writes. The operations failed not with an explicit security warning, but with UnauthorizedAccessException or FileNotFoundException. The commit introduced BackupFolder.Prepare, which verifies the drive connection and creates a probe file to catch these exceptions early, providing specific instructions to allow the binary in Windows Security.

## Why it happens

When Controlled Folder Access blocks an untrusted binary from writing to protected folders, the Windows kernel driver intercepts the system call and denies access. Win32 APIs map these security denials to standard status codes such as ERROR_ACCESS_DENIED or ERROR_FILE_NOT_FOUND. In .NET, System.IO translates these codes into UnauthorizedAccessException or FileNotFoundException. Because directory creation can succeed or deceptively report nonexistent paths, calling Directory.CreateDirectory alone does not prove write usability. Without actively probing file creation, applications cannot separate missing paths from security blocks.

## What to do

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

## When it does not apply

FileOptions.DeleteOnClose requires delete permissions in the destination folder, which can fail on write-only or append-only file shares. The probe validates write permissions only at that exact instant; if security policies or drive connections change while a transfer is underway, subsequent writes can still fail.

## How to check

Enable Controlled folder access in Windows Security under Virus & threat protection settings. Run the application and choose a destination path within Pictures or Documents without allowing the executable. If unhandled FileNotFoundException crashes occur during transfers, write probing is missing. If working, the application immediately throws an IOException with Windows Security instructions.
