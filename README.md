# Milimotion Core

A small JavaScript library for building, editing and testing motion graphics. Give it a JSON timeline and a time in seconds. It returns the values to draw at that instant, even if you seek backwards or jump straight to the middle.

**[Open Motion Lab](https://sonsoul.github.io/milimotion-core/#shape-morph)** · [Animate text](https://sonsoul.github.io/milimotion-core/#ink) · [Films](https://sonsoul.github.io/milimotion-core/#one-dot) · [Shapes](https://sonsoul.github.io/milimotion-core/#orbit) · [Engine history](HISTORY.md) · [Contribute](CONTRIBUTING.md) · [MIT](LICENSE)

[![Ink fills the letters of MILIMOTION, Lift reveals “a small idea.” and Typewriter spells out “give it a push.”](examples/typography.gif)](https://sonsoul.github.io/milimotion-core/#ink)

## Quick start

Run the examples from a checkout with Node.js 22 or newer. No dependencies, API key or account required.

```sh
git clone https://github.com/Sonsoul/milimotion-core.git
cd milimotion-core
npm test
npm run example
npm start
```

Open [localhost on port 4178](http://127.0.0.1:4178). Replace MILIMOTION with a line of your own and press Enter to play. Drag the playhead to inspect a frame. **Download JSON** saves the text and its tracks. Text stays in the browser and out of the URL.

The [Shapes tab](https://sonsoul.github.io/milimotion-core/#orbit) still has Orbit, Ripple and Wave. Change the easing and export their tracks as JSON. See the [shape renderer](examples/scenes.js) and [Orbit preview](examples/preview.png).

To use the library in your own project, install the tagged source from GitHub.

```sh
npm install github:Sonsoul/milimotion-core#v0.3.0
```

## Motion Lab

These seven examples adapt the motion studies used inside Milimotion in September 2026. The original timings now live in [editable tracks](src/motionRecipes.js). The [Canvas artwork](examples/lab.js) was drawn for this release. Choose any example, scrub through it, then use **Download JSON** to save the tracks and the `recipe` settings.

| Try it | Recipe ID | What to change |
| --- | --- | --- |
| [Morph](https://sonsoul.github.io/milimotion-core/#shape-morph) | `shape-morph` | Change the polygon's `reveal` keys to time the change from a square to a diamond. |
| [Arc travel](https://sonsoul.github.io/milimotion-core/#arc-travel) | `arc-travel` | Change the middle `y` key to raise or lower the ball. |
| [Burst](https://sonsoul.github.io/milimotion-core/#particle-accent) | `particle-accent` | Set `recipe.seed` to change the pattern or `recipe.count` to change the number of particles. |
| [Camera](https://sonsoul.github.io/milimotion-core/#camera-discovery) | `camera-discovery` | Adjust `x` and `zoom` to frame a landscape twice the width of the screen. |
| [Stagger](https://sonsoul.github.io/milimotion-core/#staggered-type) | `staggered-type` | Change each letter's opacity keys to delay its arrival. |
| [Reveal](https://sonsoul.github.io/milimotion-core/#layer-reveal) | `layer-reveal` | Time a wipe independently of vertical motion. |
| [Progress](https://sonsoul.github.io/milimotion-core/#product-state) | `product-state` | Change the meter's keys to adjust the processing interval. |

```js
import { createMotionRecipe, timelinePlayer } from 'milimotion-core';

const project = createMotionRecipe('arc-travel', { duration: 5 });
const player = timelinePlayer(project);
const ball = player.motionAt(0, 'hero', 1.55);
console.log(ball.y.toFixed(2)); // -0.22
```

Set `duration` between 0.5 and 120 seconds to retime all keys together. Keep the complete project when saving. In a browser checkout, import `drawRecipe` from `./examples/lab.js` and call `drawRecipe(ctx, project, player, seconds)` on a Canvas 2D context. The package ships the engine. The drawings live in the repository.

[createMotionTools()](src/motionTools.js) provides time progress, smoothstep interpolation, a damped spring, quadratic arcs, cubic Bézier curves, seeded particle bursts and interpolation between equal-length point arrays. [worldView](src/worldView.js) calculates camera translation and zoom in pixels while keeping the shot within its world.

### Check motion locally

In Lab, **Check motion** compares five sampled frames with the same frames drawn in reverse order. It also compares three poses in a moving interval. The check uses a separate canvas and keeps all pixels in the browser.

To check your own renderer, pass scene durations and a timeline to [reviewFrames](src/reviewFrames.js). The callback can be async and must return equally sized RGBA byte arrays. This example uses the project above and a small offscreen canvas in a browser checkout.

```js
import { reviewFrames } from './src/index.js';
import { drawRecipe } from './examples/lab.js';

const ctx = new OffscreenCanvas(256, 144).getContext('2d', { willReadFrequently: true });
const film = { scenes: [{ duration: project.recipe.duration }], timeline: project };
const report = await reviewFrames(film, (seconds) => {
  drawRecipe(ctx, project, player, seconds);
  return ctx.getImageData(0, 0, 256, 144).data;
});
console.log(report.findings); // []
```

For longer films, `checkTimes` picks up to eight timestamps and `motionProbes` selects up to six intervals. A `seek_mismatch` means more than 0.2% of pixels changed on rewind. A `motion_static` finding means fewer than 0.01% changed across the sampled poses. Inspect the reported times before changing your animation. Sampling can miss brief movement, and antialiasing can vary between graphics backends.

## Animate a line of text

```js
import { createTextAnimation, timelinePlayer } from 'milimotion-core';

const project = createTextAnimation('İyi ki', {
  preset: 'ink',
  duration: 5,
  ease: 'outCubic'
});
const player = timelinePlayer(project);
console.log(project.typography.glyphs); // ['İ', 'y', 'i', ' ', 'k', 'i']
console.log(player.motionAt(0, 'glyph-0', 1.5).reveal); // 1
```

| Preset | What moves | Tracks to sample |
| --- | --- | --- |
| [Ink](https://sonsoul.github.io/milimotion-core/#ink) | The camera pulls back as the letters fill. A coral dot bounces into place. | `cameraAt`, glyph `opacity` for outline progress, `reveal` for fill, `dot` for impact |
| [Lift](https://sonsoul.github.io/milimotion-core/#lift) | Letters rise through a mask one at a time. | Glyph `y` in em units, `rotation` in degrees and `opacity` |
| [Typewriter](https://sonsoul.github.io/milimotion-core/#typewriter) | The cursor pauses after punctuation and blinks at the end. | Glyph and `cursor` opacity use discrete steps, independent of easing |

`createTextAnimation(text, options)` accepts a single nonblank line of up to 64 graphemes and 2,048 UTF-16 code units. It uses `Intl.Segmenter` so combining marks and joined emoji move together. The example above shows the defaults. Set the duration between 0.5 and 120 seconds.

Each layer is named `glyph-0`, `glyph-1` and so on, including spaces. Keep the `typography` metadata with the project when saving it. `validateTimeline` returns just the numeric timeline. The [Canvas renderer](examples/textRenderer.js) demonstrates how to draw a frame with `drawText(ctx, project, player, seconds)` from a repository checkout.

## Two short films

[One Dot](https://sonsoul.github.io/milimotion-core/#one-dot) and [Make Room](https://sonsoul.github.io/milimotion-core/#make-room) are 12-second, fixed-copy studies from Milimotion's September 2026 experiments. **Download JS** saves a standalone module. It draws the film with Canvas 2D and system fonts. Font metrics can vary by platform.

```js
// Run from a module script next to the downloaded file.
import { drawFrame } from './oneDot.js';

const canvas = document.createElement('canvas');
canvas.width = 960;
canvas.height = 540;
document.body.append(canvas);
drawFrame(canvas.getContext('2d'), 5.35);
```

See [oneDot.js](examples/oneDot.js) and [makeRoom.js](examples/makeRoom.js) for the full compositions. Ink adapts a third study, *The Ink Draws Itself*, for editable text. Lift and Typewriter are new presets. The package includes the engine. The films and renderers live in the repository's examples folder.

## Sample a layer

```js
import { timelinePlayer, validateTimeline } from 'milimotion-core';

const timeline = validateTimeline({
  scenes: [{
    camera: [],
    tracks: [{
      layer: 'dot',
      prop: 'x',
      keys: [
        { t: 0, v: 0, ease: 'linear' },
        { t: 2, v: 1, ease: 'inOutCubic' }
      ]
    }]
  }]
});

const player = timelinePlayer(timeline);
console.log(player.motionAt(0, 'dot', 1)); // { x: 0.5 }
```

Use `./src/index.js` as the import path when running from the repository root. The same module works in a modern browser. Your renderer decides how a layer looks. For example, multiply a normalized `x` offset by the canvas width to get pixels.

## Edit without losing the original

This snippet continues the example above. It inserts a key into a new document, validates it against the original artwork and restores the animation structure for export.

```js
import {
  initialFilmEdits, setFilmKey, validateFilmEdits, editedAnimation
} from 'milimotion-core';

const dot = { id: 'dot', name: 'Dot' };
const artwork = { scenes: [{ layers: [dot] }] };
const animation = {
  scenes: [{ duration: 2, transition: { type: 'cut', duration: 0 }, live: [] }],
  timeline
};
const draft = setFilmKey(initialFilmEdits(animation), 0, dot, 'x',
  { t: 1, v: 0.8, ease: 'outCubic' });
const clean = validateFilmEdits(draft, artwork, animation);
const result = editedAnimation(animation, clean);
console.log(timelinePlayer(result.timeline).motionAt(0, 'dot', 1)); // { x: 0.8 }
console.log(player.motionAt(0, 'dot', 1)); // { x: 0.5 }
```

## Timeline guide

- Scene indexes start at zero. Each scene has `tracks` and `camera` arrays. A track addresses one layer and one property. Times are local to the scene and must increase strictly.
- Each key has a time `t`, value `v` and easing name `ease`. The key you arrive at sets the curve. Outside the key range, sampling holds the nearest value. Back and spring curves may overshoot between keys.
- Camera keys have `t`, `x`, `y`, `zoom` and `ease`. Call `player.cameraAt(sceneIndex, seconds)` to sample them. Missing layers and cameras return an empty object.
- [TRACK_PROPS and EASINGS](src/timelinePlayer.js) list every supported property with its minimum, maximum and default, plus all 11 curves. Rotation uses degrees. Opacity ranges from zero to one.
- [validateTimeline](src/validation.js) copies recognized fields and throws a TypeError with a path on bad input. It accepts up to 128 scenes, 512 tracks per scene, 500 keys per channel and 50,000 keys overall. Bound the size of external data before parsing it.

## A workflow for editors and agents

An editor or agent can propose a list of keyframes as JSON. Validate the data, sample specific frames and keep the edits reviewable in a pull request. The library never executes a string from a timeline.

| Task | Functions |
| --- | --- |
| Move, copy or remove keys | `moveFilmKeys`, `copyFilmKeys`, `pasteFilmKeys`, `deleteFilmKeys` |
| Adjust shot lengths and cues | `setSceneTiming`, `filmTiming`, `retimeFilmTime` |
| Choose moving intervals | `motionProbes(animation)` returns up to six pairs of times to compare |
| Detect unexpected frame changes | `frameDifference(a, b)` returns the fraction of RGBA pixels where a channel differs by more than 8 |

For a reproducible check, render a frame at time T, seek elsewhere, then render T again. Compare the two equal-sized RGBA buffers. A nonzero difference can reveal a renderer that depends on playback history. See the [diagnostic tests](tests/frameDiagnostics.test.js) and the [three-scene example](tests/fixtures/film-editor-multi.js).

## Scope

This is the standalone timeline and editing library extracted from Milimotion. The examples use Canvas 2D. Applications supply their own artwork, fonts, renderer and media handling. Hosted generation, accounts, billing and video encoding are outside this package.

Maintained by [Can İpekli](https://github.com/Sonsoul). [Release notes](CHANGELOG.md) · [Report a bug](https://github.com/Sonsoul/milimotion-core/issues)
