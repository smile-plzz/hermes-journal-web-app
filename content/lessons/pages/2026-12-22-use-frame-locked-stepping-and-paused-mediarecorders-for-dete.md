## Background

Browser video exports often capture HTML canvas frames using HTMLCanvasElement.captureStream() and MediaRecorder. When captureStream is initialized with a target frame rate, the browser automatically pushes frames based on real wall-clock time, and MediaRecorder records timestamps from the system clock while active. In WebGL mapping applications like MapLibre GL, rendering a frame requires updating camera angles, placing overlays, and waiting for vector or terrain elevation tiles to load. When loading and rendering exceed the nominal per-frame budget, such as 33.3 milliseconds for 30 frames per second, recording directly against wall-clock time causes significant duration inflation.

## What happened

In commit https://github.com/smile-plzz/trek-route-visualizer-web-app/commit/723f52dd5de3e453d0ecc2302f577c173a1e3a1f, the author resolved video duration inflation in trek route exports. Previously, recordTrekVideo relied on wall-clock pacing, using setTimeout sleeps to align frames to real time while awaiting waitForMapRender. When 3D map tiles loaded slowly or GPU rendering lagged, the export loop fell behind nominal intervals, causing exported video files to run approximately 1.4 times longer than configured. The commit introduced MediaRecorderSink and runFrameLoop in src/services/videoExporter.ts. The new architecture steps simulation time strictly by 1 / fps increments, keeps MediaRecorder paused while tiles load and MapLibre renders, and only unpauses the recorder for a single drift-compensated frame interval around a manual requestFrame call.

## Why it happens

MediaRecorder assigns container timestamps according to elapsed wall-clock time while actively recording. If the recorder stays in the recording state during asynchronous asset fetching or GPU tile drawing, the clock continues advancing regardless of the animation's logical timeline. When rendering stalls on the main thread, the recorder captures duplicate frames or stretches out timestamps across real-time delays. Pacing an export loop against wall-clock timers ensures that any render hiccup permanently lengthens the resulting video file. Virtual animation time and recording time must advance lockstep per frame rather than tracking the real-world clock.

## What to do

Capture the canvas stream with zero frames per second via canvas.captureStream(0) to enable manual frame submission. Keep the MediaRecorder paused during rendering passes, and unpause it only for the duration of a single frame with requestFrame():

```typescript
const target = (this.frame + 1) * interval;
const wait = Math.max(4, target - this.recordedMs);
const t0 = performance.now();
this.recorder.resume();
this.track.requestFrame!();
await sleep(wait);
if (this.recorder.state === 'recording') this.recorder.pause();
this.recordedMs += performance.now() - t0;
```

This guarantees each frame contributes exactly 1 / fps of media time, compensating for main-thread timer drift across iterations.

## When it does not apply

This technique relies on browser support for HTMLCanvasElement.captureStream(0) and MediaStreamTrack.requestFrame(). When requestFrame is not supported, MediaRecorderSink falls back to real-time clock pacing via captureStream(fps), where rendering stalls can still inflate output duration. Pausing and resuming for every frame also adds minor timer overhead per tick.

## How to check

Export a video with complex 3D terrain and measure the resulting media duration in a media player or metadata inspector. If a configured 30-second export runs 35 to 45 seconds under CPU throttling or slow network tile loading, wall-clock time is bleeding into the recording. After implementing paused frame-locked stepping, test that exported clip durations match totalFrames / fps within a fraction of a second.
