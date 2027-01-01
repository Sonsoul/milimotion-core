# Milimotion Core

A small JavaScript library for building, editing and testing motion graphics. Give it a JSON timeline and a time in seconds. It returns the values to draw at that instant, even if you seek backwards or jump straight to the middle.

**[Open the interactive demo](https://sonsoul.github.io/milimotion-core/)** · [Example code](examples/scenes.js) · [Engine history](HISTORY.md) · [Contribute](CONTRIBUTING.md) · [MIT](LICENSE)

[![Orbit demo with keyframe easing, a time scrubber and JSON export](examples/preview.png)](https://sonsoul.github.io/milimotion-core/)

## Quick start

Run the examples from a checkout with Node.js 22 or newer. No dependencies, API key or account required.

```sh
git clone https://github.com/Sonsoul/milimotion-core.git
cd milimotion-core
npm test
npm run example
npm start
```

Open [localhost on port 4178](http://127.0.0.1:4178). Choose Orbit, Ripple or Wave, press play and change the easing. Drag the playhead to pause on a frame. **Download JSON** saves the tracks for the selected scene. The drawing functions live in [examples/scenes.js](examples/scenes.js).

To use the library in your own project, install the tagged source from GitHub.

```sh
npm install github:Sonsoul/milimotion-core#v0.1.0
```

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
