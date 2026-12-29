## Background

On Android TV, user interactions are driven by remote control hardware keys, such as D-pad directional arrows and select buttons (like DpadCenter, Enter, or game controller Button A). In Jetpack Compose, the standard clickable modifier registers an activation when it observes a key release (KeyUp) that matches a preceding key press (KeyDown). When building custom remote control key listeners using key event modifiers, developers can intercept hardware key events before or after other event handlers inspect them.

## What happened

In pull request [#29](https://github.com/smile-plzz/NowShowing-Stream-android-app-TV/pull/29), cards gained contextual actions, such as removing a title from a watchlist via a remote Menu key or a long-press on the Select key. Originally, `Modifier.tvKeys` listened for `KeyDown` events where the native repeat count hit a long-press threshold and fired `TvKey.LongSelect`. However, when the user released the select button after triggering the long-press, the subsequent `KeyUp` event was not consumed. As a result, the standard `clickable` modifier underneath still received the `KeyUp` event and triggered the normal item click action immediately after the contextual action completed.

## Why it happens

Android TV dispatchers send repeated `KeyDown` events while a button is held, followed by a single `KeyUp` event upon release. Standard Compose click listeners rely on that final `KeyUp` to register a completed click gesture. If a custom modifier intercepts and consumes the `KeyDown` event when `repeatCount` exceeds the long-press threshold but does not track that a long-press fired, the trailing `KeyUp` passes unconsumed through the modifier chain. Downstream modifiers interpret that `KeyUp` as the release of a normal selection gesture, firing primary click handlers such as opening details or starting playback.

## What to do

Use `Modifier.composed` to remember a state flag (`longFired`) indicating that a long-press was triggered during a `KeyDown` sequence. When the subsequent `KeyUp` event arrives for that select key, reset the flag and return `true` to consume the event, preventing downstream click modifiers from executing.

## When it does not apply

This applies to Jetpack Compose key modifiers intercepting select keys on focusable elements that also have click listeners. It does not apply to non-clickable components or elements that rely entirely on native View click handling.

## How to check

On an Android TV device or emulator running tests with D-pad input, hold down the select key on an item with both a click listener and a long-press action. If the click action triggers as soon as the button is released, the `KeyUp` event is not being consumed after the long-press.
