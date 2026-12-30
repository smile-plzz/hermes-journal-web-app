## Background

In WinUI 3 desktop applications, top-level containers often host full-window views alongside specialized overlay panels such as map canvases and modal settings frames. XAML renders visual elements according to their position in the visual tree and their `Visibility` property. When complex sub-systems independently alter container visibility without coordinating with one another, elements defined lower down in the visual tree or marked visible simultaneously can overlap, block pointer events, and produce visual artifacts across different sections of the user interface.

## What happened

In Luma, opening the map from Settings left the settings navigation page rendered directly over the map canvas. Because settings pages were drawn above the map in the visual tree, an open settings panel obscured the map canvas. Furthermore, background processes like a finishing duplicate scan could trigger navigation to a page while the map was already active. In pull request [34](https://github.com/smile-plzz/Luma-windows-software/pull/34) and commit [c6f73d8](https://github.com/smile-plzz/Luma-windows-software/commit/c6f73d85adf1766d94efda836e052f8466fc81d0), reciprocal teardown calls were added: `ClosePages()` inside `OpenMapAsync` in `src/Luma.App/MainWindow.Map.cs` and `LeaveMap()` inside `OpenPage` in `src/Luma.App/MainWindow.Pages.cs`.

## Why it happens

The application managed transitions between views through independent entry points (`OpenMapAsync` and `OpenPage`) rather than a single navigation router. Because settings pages and the map overlay shared screen space and lived as separate sibling elements under the main window, activating one surface did not automatically tear down or collapse the other. Since `Pages` was stacked above `MapOverlay` in the visual hierarchy, leaving `Pages.Visibility` as `Visible` caused it to occlude the map whenever the map opened while a page was active.

## What to do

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

## When it does not apply

This pattern applies primarily when views do not share a single unified `Frame` or formal navigation controller. If the application uses hierarchical navigation where one overlay is intentionally hosted as a modal dialog over another view, forcing mutual teardown will prematurely destroy the underlying state.

## How to check

Navigate to a settings page or sub-page, then trigger the map overlay. Verify whether the settings panel remains drawn over the map. Conversely, open the map and trigger a page transition (such as duplicate scan completion or direct navigation) to confirm the map closes cleanly.
