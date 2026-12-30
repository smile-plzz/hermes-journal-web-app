## Background

In desktop GUI applications built with frameworks like WinUI and XAML, UI elements are often loaded or bound lazily, or stay dormant in collapsed overlay panels until the user explicitly opens them. Before a user opens such a view, controls like combo boxes, toggles, and text boxes hold default placeholder states rather than the user's previously saved preferences. When the application manages persistence by having various app events—such as navigating pages, saving gallery view positions, or shutting down—gather state directly from live controls, it risks reading uninitialized values. If those uninitialized defaults are written to disk, stored configuration gets wiped out silently.

## What happened

In [pull request #33](https://github.com/smile-plzz/Luma-windows-software/pull/33) and [commit 1a87535e119e](https://github.com/smile-plzz/Luma-windows-software/commit/1a87535e119e1f15740da2a379185612b481dfa4), Luma added features to its map overlay, including drawn areas and a filmstrip. However, an existing bug also existed on `main`: whenever the app saved the gallery view position, it invoked `SaveMapPreferencesToSettings()` to serialize map preferences alongside general settings.

If a user launched the application and closed it or changed views without ever opening the map overlay, `ApplySavedMapSettingsToUi()` was never called. Consequently, `SaveMapPreferencesToSettings()` read default coordinate clamps, default view modes, and unset UI toggle switches, writing them straight to `settings`. On subsequent app launches, the user's previously saved filmstrip visibility, view mode, and map center coordinates were permanently reset to default values.

## Why it happens

The persistence method `SaveMapPreferencesToSettings()` assumed that its in-memory properties and control handles reflected the current, valid user preference. In reality, the map controls were only hydrated from stored settings when `OpenMapAsync()` called `ApplySavedMapSettingsToUi()`. Calling the save routine before UI initialization caused the serializer to pull default values from inactive controls—such as `offlineCenterLat = 20.0` or unchecked toggle elements—and overwrite previously persisted configuration in `settings`.

## What to do

The fix adds an explicit guard flag, `mapSettingsAppliedOnce`, which is toggled to true when `ApplySavedMapSettingsToUi()` successfully loads stored preferences into the UI controls. The save routine checks this flag and exits early if the map has not yet been initialized.

In `src/Luma.App/MainWindow.Map.cs`:
```csharp
    private void SaveMapPreferencesToSettings()
    {
        // Until the map is opened its controls hold defaults, which must not replace what was saved.
        if (!mapSettingsAppliedOnce) return;
        settings.MapViewMode = mapViewMode;
        settings.MapCenterLat = Math.Clamp(offlineCenterLat, -85.0, 85.0);
        settings.MapCenterLon = Math.Clamp(offlineCenterLon, -180.0, 180.0);
        settings.MapZoom = Math.Clamp(offlineZoom, 1.0, 18.0);
        if (MapDrawerToggle is not null) settings.MapShowLocations = MapDrawerToggle.IsChecked == true;
        if (MapStripToggle is not null) settings.MapShowFilmstrip = MapStripToggle.IsChecked == true;
        settings.MapKind = mapSelectedKind;
        if (MapFavFilter is not null) settings.MapFavoritesOnly = MapFavFilter.IsChecked == true;
```

## When it does not apply

This guard works when state is serialized directly from UI controls, but it introduces hidden coupling between view lifecycle and persistence. If persistent settings should be updated in the background without opening the view, relying on UI controls for state storage prevents headless operations. A decoupled settings model avoids this flag entirely.

## How to check

To check for this bug, launch the app with custom preferences stored on disk, trigger a save event (like moving the gallery or closing the app) without opening the lazy view, and restart. If settings reset to defaults, the uninitialized UI overwrote them. The guard ensures persisted values remain intact across restarts.
