## Background

In media backup and synchronization tools like `iBackup`, identifying whether an incoming photo or local copy already exists is critical for preventing bloat while avoiding data loss. Mobile file systems like iOS frequently reuse camera roll naming conventions (`IMG_0001.JPG`) across directories, convert formats during transmission (such as HEIC to JPEG), or transfer files with missing or altered creation timestamps. When users reorganize their local backup folders, relocate files, or run deduplication tools, matching solely on relative paths, file names, or dates is unreliable. Safe deduplication requires treating path metadata as tentative and verifying byte contents directly.

## What happened

When backing up or syncing files across USB, Wi-Fi, and multiple device IDs, relying on path metadata created risks of false duplicate matches or re-copying unchanged files. Devices could assign the same path to completely different photos over time, while real duplicates might reside under different filenames or folders. In pull request [PR #2](https://github.com/smile-plzz/iBackup-windows-software/pull/2) and commits [2497ae4](https://github.com/smile-plzz/iBackup-windows-software/commit/2497ae4b77308db3cfaa3f12c2d003b2994c51f6) and [253da7c](https://github.com/smile-plzz/iBackup-windows-software/commit/253da7c9f52d11aceb7c9c0f3882c6469af3dbfc), the developers added duplicate review and robust matching services. In `DuplicateFinder`, candidate files were grouped by size before hashing. In `DuplicatesViewModel`, the UI presented duplicate groups with explicit user-selected retention and moved rejected copies to the Windows Recycle Bin rather than permanently deleting them. Similarly, `SecondCopier` and `BackupEngine` verified file length and computed SHA-256 hashes to detect existing or modified copies even if filenames changed or the manifest database was lost.

## Why it happens

Paths and timestamps are mutable metadata, not file identities. On mobile devices, file paths get recycled after folder roll-overs or resets, and timestamp precision varies between camera metadata, filesystem attributes, and transfer protocols. Conversely, if a user renames a photo on their PC or imports it via both Wi-Fi and USB, metadata comparisons treat identical files as distinct. In a destructive deduplication or backup pruning flow, treating mismatched paths as separate or matching paths as identical without verifying content hashes causes either catastrophic data overwrites or rampant file duplication.

## What to do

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

## When it does not apply

Hashing full files requires reading them from disk, which adds I/O overhead on large libraries or mechanical drives. Pre-filtering by file size avoids hashing files that cannot be duplicates. For large video files, hashing large streams also requires cancellation tokens and asynchronous streams to keep desktop UIs responsive.

## How to check

Check whether your deduplication logic checks `FileInfo.Length` before opening file streams, and verifies SHA-256 hashes before marking files identical or recycling them. Run unit tests where two distinct files share the same filename and timestamp, and verify both copies are preserved.
