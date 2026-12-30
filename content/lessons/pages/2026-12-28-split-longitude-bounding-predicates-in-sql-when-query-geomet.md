## Background

In geographic coordinate systems, longitude spans from -180° to +180°, meeting at the antimeridian (the 180° meridian, near the International Date Line). Standard geographic bounding boxes store minimum and maximum latitudes and longitudes. When a viewport or drawn region stays within a single hemisphere or spans across the prime meridian (0°), the western boundary `minLon` is numerically smaller than the eastern boundary `maxLon`. However, when a viewport or shape straddles the 180° meridian—such as an area spanning from 170° East to -170° West—the western coordinate is positive and the eastern coordinate is negative, inverting the expected numeric order.

## What happened

In [commit bfed838](https://github.com/smile-plzz/Luma-windows-software/commit/bfed838e88b1f57b43bbefa8f4df686870a74e81) and [pull request #33](https://github.com/smile-plzz/Luma-windows-software/pull/33), Luma added support for drawing shapes and scrolling past the 180° meridian on both offline and online maps. Viewport bounds filtering in `GetMarkersInOfflineViewport()` previously assumed `minLon <= maxLon`, testing `m.Longitude >= b.MinLon && m.Longitude <= b.MaxLon`. When a map viewport crossed 180°, `MinLon` became greater than `MaxLon` (such as 175° to -175°), causing the conjunction to evaluate to false for every coordinate and dropping all markers in view. The commit updated `GetMarkersInOfflineViewport()` in `src/Luma.App/MainWindow.Map.cs` to test `b.MinLon <= b.MaxLon` first and branch to a disjunction (`OR`) when the viewport crosses the antimeridian.

## Why it happens

The underlying cause is treating circular angular coordinates as linear numbers. On a sphere or cylinder, an interval wrapping past the seam wraps around the boundary: points inside the box lie either east of the west edge (approaching +180°) or west of the east edge (approaching -180°). When code assumes `min <= lon && lon <= max`, any wrapped range where `min > max` creates an empty interval where no real number can be simultaneously greater than a positive value and less than a negative value.

## What to do

While the short lesson described this as an SQL predicate, the change in `src/Luma.App/MainWindow.Map.cs` implements this predicate in C# LINQ over in-memory markers. When evaluating coordinates against geographic bounds, check whether `b.MinLon <= b.MaxLon`. If `MinLon` exceeds `MaxLon`, replace the conjunctive comparison with a disjunctive check where longitude is greater than or equal to `MinLon` OR less than or equal to `MaxLon`:

```csharp
    private IEnumerable<GeoMarker> GetMarkersInOfflineViewport()
    {
        var b = GetMapViewBounds();
        return currentMapMarkers.Where(m => m.Latitude >= b.MinLat && m.Latitude <= b.MaxLat && (b.MinLon <= b.MaxLon
            ? m.Longitude >= b.MinLon && m.Longitude <= b.MaxLon
            : m.Longitude >= b.MinLon || m.Longitude <= b.MaxLon));
    }
```

## When it does not apply

This conditional split assumes coordinates have been normalized to the range [-180, 180]. If the viewport is wider than 360°, special handling is needed—as in `GetMapViewBounds()`, which clamps `minLon` to -180 and `maxLon` to 180 when `w >= scale`. Complex polygons crossing the line also require coordinate unwrapping across whole turns prior to ray-casting checks.

## How to check

Verify bounds filtering by creating a test geometry spanning across the antimeridian, such as a box between 175° and -175° longitude. Ensure points with longitude 179° and -179° are included, while points at 0° are excluded, matching the test in `tests/Luma.Tests/MapSelectionTests.cs`: `Assert.True(area.Bounds.MinLon > area.Bounds.MaxLon)`.
