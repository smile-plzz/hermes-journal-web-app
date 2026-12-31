---
updated: '2026-12-31'
model: gemini-3.8-flash
basis: 6e14707606f0
---
NowShowing TV is a media discovery and playback application built for Android TV and Google TV by Ismail Hossain. It lets viewers browse curated films and series, track watchlists and watch history locally, connect personal Jellyfin media servers, and stream public domain titles or third-party web content using a remote control. The application targets Android 8.0 and above, and it is built with Kotlin, Jetpack Compose, Media3, Retrofit, OkHttp, Coil, and SQLite.

## The story so far

Development started modernizing the client in [Hardening the 10-Foot UI: Android TV Focus Contracts, Robolectric Concurrency, and Dual Research Milestones](/entries/2026-12-13). The team extracted the navigation graph to retain scroll and focus states across top-level tabs. They stabilized directional-pad (D-pad) navigation by indexing card focus keys to shelf and item identifiers, raised text contrast to meet accessibility standards, enforced HTTPS network policies, and switched Robolectric tests to native SQLite mode to prevent concurrent transaction locks.

Work continued in [Polishing the 10-Foot Canvas: Concurrency, Remote Contracts, and TV Power Hygiene](/entries/2026-12-14) by speeding up Home screen shelf loading with concurrent network queries and allowing users to reorder or hide shelves. To protect TV power usage, a composable lifecycle effect replaced an activity-level flag that previously prevented screens from sleeping. Card layouts and details components were consolidated, and remote key handling was updated so long-press actions consume their subsequent key-up events to prevent accidental clicks.

In [HaorBoard Discovery Platform Release, NowShowing v1.6.0 Finalize, and Profile Sync Auditing](/entries/2026-12-26), the project reached release version 1.6.0. The release finalized focus retention under heavy network activity, clarified OMDb authentication errors, and streamlined continuous integration release signing.

## Key decisions

- Using saveState and restoreState during top-level tab switches preserves lazy list scroll state and ViewModel data, avoiding UI resets at the cost of managing explicit back-stack configuration ([Enable saveState and restoreState on top-level TV navigation tab switches](/lessons/2026-12-13-enable-savestate-and-restorestate-on-top-level-tv-navigation)).
- Indexing TV cards by container and entity identifiers like '{shelfId}:{imdbId}' prevents focus restoration failures on duplicate titles or blank posters, replacing unstable presentation-based keys ([Use container-scoped entity identifiers for TV focus keys instead of presentation fields](/lessons/2026-12-13-use-container-scoped-entity-identifiers-for-tv-focus-keys-in)).
- Switching Robolectric test configuration to sqliteMode=NATIVE eliminated intermittent SQLiteBusyException errors in multithreaded coroutine tests by using native C locks instead of emulated SQLite ([Configure Robolectric sqliteMode=NATIVE for multi-threaded SQLite tests](/lessons/2026-12-13-configure-robolectric-sqlitemode-native-for-multi-threaded-s)).
- Tracking completed D-pad long presses to consume the following KeyUp event stopped accidental normal click triggers, requiring custom state tracking in remote key modifiers ([Consume KeyUp after firing D-pad long-press actions in Android TV](/lessons/2026-12-14-consume-keyup-after-firing-d-pad-long-press-actions-in-andro)).
- Restricting FLAG_KEEP_SCREEN_ON to active playback composables via DisposableEffect allows Android TV devices to sleep during idle navigation, replacing a blanket activity flag ([Scope FLAG_KEEP_SCREEN_ON to playback composables with DisposableEffect](/lessons/2026-12-14-scope-flag-keep-screen-on-to-playback-composables-with-dispo)).
- Directing focus entry to the active tab using focusProperties and focusGroup ensures predictable upward navigation from content rows rather than landing on arbitrary nearby tabs ([Redirect focus group entry to the active navigation item using focusProperties](/lessons/2026-12-14-redirect-focus-group-entry-to-the-active-navigation-item-usi)).

## Open threads

- On-device testing with a physical remote to validate D-pad pivot scrolling in NsShelf and verify whether WebView embeds load HTTP subresources under the cleartext network security policy.

