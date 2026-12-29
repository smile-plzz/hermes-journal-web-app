## Background

Windows desktop apps using WinRT imaging APIs such as Windows.Graphics.Imaging.BitmapDecoder rely on platform codecs installed on the machine, such as Microsoft Store extensions for HEIC/HEIF or RAW formats (.cr2, .nef, .arw). To avoid repeated, wasteful decode attempts when a required codec is missing, an application may track unsupported file extensions in memory. If an image decode returns null or fails, a media pipeline might be tempted to assume the operating system lacks the necessary codec. However, file decoding can fail for many reasons besides missing codecs, including invalid headers, macOS sidecar files, or corrupted payloads.

## What happened

In [pull request #32](https://github.com/smile-plzz/Luma-windows-software/pull/32) ([commit 7ade5e6](https://github.com/smile-plzz/Luma-windows-software/commit/7ade5e666971d83d6fb4f7d627503be19b55f450)), HEIC tiles in Luma went blank across the gallery. When drives used with macOS were indexed, AppleDouble sidecar files like ._IMG_0827.HEIC (small metadata files created next to real pictures) were indexed as images. When WindowsThumbnailGenerator attempted to decode one of these ._ files, thumbnail generation returned null. ThumbnailService interpreted any null result for formats like .heic as proof that the codec was missing, adding .heic to an in-memory missingCodecs dictionary. Because this check executed before inspecting the disk cache, all valid HEIC tiles became blank until restart. The commits read saved previews first and query BitmapDecoder to confirm the OS actually lacks a decoder before marking an extension missing.

## Why it happens

The defect stemmed from conflating file-level decode failure with platform-level codec absence. When macOS writes AppleDouble resource files sharing the same extension as the image, their bytes do not conform to the image container format. Inferring global capability from individual item outcomes poisoned the application's session state. Furthermore, ordering the missing-codec check before the disk cache lookup prevented Luma from serving existing, pre-rendered thumbnails that required no runtime decoding at all. Only the operating system's registered codec table can authoritatively state whether a decoder exists for a file format.

## What to do

Check the disk thumbnail cache before testing codec absence, and query BitmapDecoder.GetDecoderInformationEnumerator() through an IThumbnailGenerator.CanDecode(extension) method rather than treating null decoded bytes as an uninstalled codec:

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

In ThumbnailService, only record a format as missing when decoding returns null and CanDecode confirms no decoder is registered.

## When it does not apply

Querying BitmapDecoder.GetDecoderInformationEnumerator() checks if a decoder registered for that extension exists, but does not guarantee the file itself is valid or that split codecs (like having HEIF support without the HEVC video extension) will successfully unpack every stream. In those cases, background jobs must handle individual decode failures without blacklisting the format globally.

## How to check

Inspect media pipeline failure handlers to ensure a single failed decode does not append extensions to global exclusion collections. Test by placing a malformed file or a macOS ._ sidecar alongside valid images: valid files must continue rendering and existing cached thumbnails must load even when decoders fail on broken peers.
