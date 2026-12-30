## Background

Windows desktop applications decoding media formats such as HEIC or camera RAW often rely on platform decoders installed via Windows Imaging Component (WIC) or Microsoft Store codec packs. The Windows runtime API BitmapDecoder provides a way to enumerate all decoders registered on the operating system. Image viewers and gallery applications maintain local thumbnail caches so that once an image preview is generated and stored to disk, future displays do not require running a full decode pass. Optional formats may legitimately lack decoders on clean Windows installations, prompting apps to skip repeating failed decode attempts during a session.

## What happened

In Luma, users found that HEIC tiles stayed blank in the gallery even though saved previews existed on disk. When external drives formatted or accessed on macOS were scanned, macOS created small AppleDouble metadata sidecar files prefixed with ._, such as ._IMG_0827.HEIC. When the background thumbnail generator tried to decode one of these non-image files, GenerateAsync returned null. ThumbnailService assumed any generation failure on an optional format indicated that Windows lacked the required codec, immediately adding the extension to an in-memory missingCodecs dictionary. Because ThumbnailService.GetAsync checked missingCodecs before checking disk cache, that single unreadable sidecar file caused every subsequent HEIC thumbnail request to return null, blanking every HEIC tile until app restart. Commit [7ade5e6](https://github.com/smile-plzz/Luma-windows-software/commit/7ade5e666971d83d6fb4f7d627503be19b55f450) in pull request [#32](https://github.com/smile-plzz/Luma-windows-software/pull/32) resolved this behavior.

## Why it happens

The defect stemmed from conflating individual file read or decode errors with system-wide capability absence, compounded by an incorrect pipeline sequence. A corrupted file, an empty sidecar file, or an unmounted path can cause a thumbnail generator to return null even when the platform codec is fully operational. Recording that a codec is missing based solely on a per-file null result poisoned the global format state. Furthermore, placing the capability gate before the thumbnail cache lookup prevented the app from reading existing cached preview bytes, which require no decoder at all to display.

## What to do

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

## When it does not apply

BitmapDecoder.GetDecoderInformationEnumerator only reflects registered WIC decoders. As noted in pull request [#32](https://github.com/smile-plzz/Luma-windows-software/pull/32), a system with the HEIF extension but without the HEVC video extension may report format support while still failing to decode certain HEVC-encoded HEIC files. Additionally, corrupted sidecar files such as ._ files are still indexed and remain blank.

## How to check

Inspect thumbnail pipelines for any failure handlers that infer missing codecs from null results or exceptions during single-file decoding. Verify that unit tests pass an invalid or corrupt file (such as a simulated ._ header) through thumbnail generation and confirm that IsCodecMissing remains false and subsequent valid files of the same extension decode normally.
