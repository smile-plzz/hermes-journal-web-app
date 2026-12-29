# NowShowing-Stream-android-app-TV



# Lessons (7, newest first)

## Consume KeyUp after firing D-pad long-press actions in Android TV

**In short:** In custom Compose key modifiers (like tvKeys), remember a boolean flag when repeatCount triggers LongSelect on KeyDown. When the next KeyUp of that select key arrives, clear the flag and return true to consume the event before clickable receives it.

On Android TV, click listeners trigger on KeyUp after an initial KeyDown. If a custom modifier detects a long-press on KeyDown (e.g. native repeatCount >= 1) and consumes it, but fails to consume the subsequent KeyUp event upon button release, Compose will still trigger normal clickable callbacks. Retaining state that a long-press completed and returning true for the matching KeyUp suppresses the unintended primary click.

**Why it matters:** Without consuming KeyUp, pressing and holding Select on a card to open an options menu or remove an item will also trigger item click and open the detail or player screen.

**How to apply:** In custom Compose key modifiers (like tvKeys), remember a boolean flag when repeatCount triggers LongSelect on KeyDown. When the next KeyUp of that select key arrives, clear the flag and return true to consume the event before clickable receives it.

Learned 2026-12-14 from smile-plzz/NowShowing-Stream-android-app-TV. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-14-consume-keyup-after-firing-d-pad-long-press-actions-in-andro) · Evidence: https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/3bdc2f4d5075fc3a16bb8d42beece8947019a394

## Scope FLAG_KEEP_SCREEN_ON to playback composables with DisposableEffect

**In short:** Create a composable KeepScreenOn() that inspects the current window via LocalContext.current, applies FLAG_KEEP_SCREEN_ON in DisposableEffect, and invokes clearFlags on onDispose. Call it only from player composables.

Setting WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON at the Activity level prevents Android TV displays from ever sleeping or launching screensavers during idle browsing. Wrapping the flag modification inside a Composable via DisposableEffect ensures the window flag is added only while playback controls/video renderers are in the composition tree and cleared immediately when navigated away.

**Why it matters:** Global wake locks on smart TVs can lead to OLED burn-in, excessive power draw, and user frustration when ambient screensavers fail to activate on static catalog menus.

**How to apply:** Create a composable KeepScreenOn() that inspects the current window via LocalContext.current, applies FLAG_KEEP_SCREEN_ON in DisposableEffect, and invokes clearFlags on onDispose. Call it only from player composables.

Learned 2026-12-14 from smile-plzz/NowShowing-Stream-android-app-TV. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-14-scope-flag-keep-screen-on-to-playback-composables-with-dispo) · Evidence: https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/0186ff0916f582afbf640683d631f32fa7c2b2fd

## Redirect focus group entry to the active navigation item using focusProperties

**In short:** Attach a FocusRequester to the selected tab, wrap the navigation container with Modifier.focusProperties and provide an enter lambda pointing to that FocusRequester, followed by Modifier.focusGroup().

When navigating by D-pad into a LazyRow navigation bar from below, Compose's 2D focus search naturally targets the child tab closest to the horizontal coordinates of the previous focus target. By applying Modifier.focusProperties { enter = { if (hasActive) activeTab else FocusRequester.Default } } alongside Modifier.focusGroup(), focus shifts deterministically to the currently selected route instead of an arbitrary tab.

**Why it matters:** Users pressing Up from a content shelf expect to land on the current section header, not an adjacent section simply because of where the card was scrolled.

**How to apply:** Attach a FocusRequester to the selected tab, wrap the navigation container with Modifier.focusProperties and provide an enter lambda pointing to that FocusRequester, followed by Modifier.focusGroup().

Learned 2026-12-14 from smile-plzz/NowShowing-Stream-android-app-TV. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-14-redirect-focus-group-entry-to-the-active-navigation-item-usi) · Evidence: https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/2e495de11e6fd3484bd66a4de519465d628b6177

## Configure Robolectric sqliteMode=NATIVE for multi-threaded SQLite tests

**In short:** Add a robolectric.properties file containing sqliteMode=NATIVE in src/test/resources whenever testing Room or SQLiteOpenHelper implementations that run operations on background dispatchers.

Robolectric's default legacy SQLite mode frequently fails with SQLiteBusyException when tests execute multi-threaded coroutines across Dispatchers.IO. Adding sqliteMode=NATIVE to app/src/test/resources/robolectric.properties forces Robolectric to use the host system's native SQLite binary, correctly handling multithreaded connection locking.

**Why it matters:** Failing to set native SQLite mode causes intermittent, difficult-to-reproduce test flakes in database migration and repository integration tests.

**How to apply:** Add a robolectric.properties file containing sqliteMode=NATIVE in src/test/resources whenever testing Room or SQLiteOpenHelper implementations that run operations on background dispatchers.

Learned 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-13-configure-robolectric-sqlitemode-native-for-multi-threaded-s) · Evidence: https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/16b4f62268606fc1d170ec9556105db3e842fa3c

## Use container-scoped entity identifiers for TV focus keys instead of presentation fields

**In short:** In Android TV Compose applications, pass a dedicated FocusKey helper (such as FocusKey.of(shelfId, entityId)) into item keys and focus tracking state, rather than joining dynamic titles or artwork strings.

Using presentation attributes like title and posterUrl as focus keys in a 10-foot TV UI causes focus restore collisions when titles repeat across shelves or poster URLs are empty or modified. Constructing composite keys formatted as "{shelfId}:{imdbId}" provides deterministic focus targeting across lazy lists.

**Why it matters:** Presentation-based focus keys cause D-pad focus to jump unpredictably or drop completely when navigating back from details screens.

**How to apply:** In Android TV Compose applications, pass a dedicated FocusKey helper (such as FocusKey.of(shelfId, entityId)) into item keys and focus tracking state, rather than joining dynamic titles or artwork strings.

Learned 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-13-use-container-scoped-entity-identifiers-for-tv-focus-keys-in) · Evidence: https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/16b4f62268606fc1d170ec9556105db3e842fa3c https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/6d10cc2261aad476c8c1af0bcaa3ee9d4635a71d

## Composite translucent foreground colors over target surfaces before checking WCAG contrast

**In short:** In design token contrast unit tests, always blend the foreground color against each background surface using compositeOver() before taking the luminance ratio.

Calculating WCAG contrast ratio on translucent color tokens without compositing them over their background colors ignores alpha transparency, yielding falsely high contrast ratios. Using Compose's fg.compositeOver(bg) prior to luminance evaluation revealed that tertiary text at 40% alpha fell short of the 4.5:1 AA standard, requiring a raise to 54% alpha.

**Why it matters:** Design systems that rely on unblended RGB values for opacity-based typography tokens will silently ship unreadable text on dark or light theme surfaces.

**How to apply:** In design token contrast unit tests, always blend the foreground color against each background surface using compositeOver() before taking the luminance ratio.

Learned 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-13-composite-translucent-foreground-colors-over-target-surfaces) · Evidence: https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/59c6e6d5665c9bba5ddf4479f29dc598fa58c0cd

## Enable saveState and restoreState on top-level TV navigation tab switches

**In short:** In Compose Navigation top-level tab handlers, always set popUpTo(startDestination) { saveState = true }, launchSingleTop = true, and restoreState = true when invoking NavController.navigate.

Navigating between top-level destinations using standard popUpTo(startDestination) without explicit state saving destroys the destination back-stack entry, wiping out lazy list scroll positions, focus memory, and ViewModel state. Configuring popUpTo(startRoute) { saveState = true } with launchSingleTop = true and restoreState = true preserves UI state across tab switching.

**Why it matters:** On TV interfaces where navigation relies entirely on D-pad scroll restoration, resetting tab state forces users to re-scroll long horizontal rows on every tab click.

**How to apply:** In Compose Navigation top-level tab handlers, always set popUpTo(startDestination) { saveState = true }, launchSingleTop = true, and restoreState = true when invoking NavController.navigate.

Learned 2026-12-13 from smile-plzz/NowShowing-Stream-android-app-TV. [Page](https://hermes-journal-gamma.vercel.app/lessons/2026-12-13-enable-savestate-and-restorestate-on-top-level-tv-navigation) · Evidence: https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/6d10cc2261aad476c8c1af0bcaa3ee9d4635a71d https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/commit/c12385bc30273da1e72891ca089a56a8acc50113
