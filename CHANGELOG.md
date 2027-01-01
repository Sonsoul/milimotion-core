# Changelog

## 0.3.0

- Open seven [Motion Lab examples](https://sonsoul.github.io/milimotion-core/#shape-morph) with reusable keyframes and JSON downloads.
- Add `createMotionRecipe`, `createMotionTools` and `worldView` for motion timing, curves, seeded bursts, polygon morphs and camera framing.
- Bring Milimotion's frame checks into the library with `checkTimes` and `reviewFrames`. The Lab demo runs rewind and frozen-motion checks locally.
- Add tests for serialization, retiming, camera bounds, frame comparisons and the seven example renderers.

## 0.2.0

- Build editable Ink, Lift and Typewriter timelines with `createTextAnimation`.
- Animate one grapheme at a time, including Turkish characters and joined emoji.
- Edit a line, scrub through the result and download the timeline as JSON in the [playground](https://sonsoul.github.io/milimotion-core/#ink).
- Play One Dot and Make Room, two 12-second Milimotion films, and download their standalone Canvas source.
- Test text timing, seeking, input limits and serialization alongside the original engine tests.

## 0.1.0

First standalone release of Milimotion Core.

- Seek through keyframed layer and camera tracks with 11 easing functions.
- Validate JSON timelines and edit keyframes without overwriting the source.
- Retime scenes and adjust transitions, sound cue timestamps and cover frames.
- Compare RGBA frames and choose sample times for motion checks.
- Try Orbit, Ripple and Wave in the browser and download their keyframes.
