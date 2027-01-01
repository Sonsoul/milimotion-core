# Animation engine history

Milimotion Core began as part of Milimotion. The table follows the engine from its first timeline player to editable live layers. Follow a change to see its diff.

These changes were authored in September 2026 and imported after the [first standalone release](https://github.com/Sonsoul/milimotion-core/releases/tag/v0.1.0). Author dates reflect the original work. Commit dates record the import.

## Changes in development order

| Original date | Change | Tests passed at import |
| --- | --- | ---: |
| 2026-09-26 | [Sample keyframed layers and camera tracks with easing](https://github.com/Sonsoul/milimotion-core/commit/e706054dd1fa8eaf042e2fc18800929c05dc3e7d) | 1 |
| 2026-09-26 | [Share the timeline player across runtimes](https://github.com/Sonsoul/milimotion-core/commit/9c103301984abfc8907645b9551406738db67136) | 1 |
| 2026-09-26 | [Support reveal angles and define the editor font list](https://github.com/Sonsoul/milimotion-core/commit/ea436f507c002b745cb911b86653fd435b3f563d) | 1 |
| 2026-09-26 | [Edit layer keys and validate timeline and canvas adjustments](https://github.com/Sonsoul/milimotion-core/commit/4aafaa9c6b9a6a797f23ceee826f0163dd6e8e17) | 6 |
| 2026-09-26 | [Keep audio offsets and mix levels with a film edit](https://github.com/Sonsoul/milimotion-core/commit/2b1c8c1718e539e792a5fd60353e0e2e14e0f9f0) | 6 |
| 2026-09-27 | [Validate narration timing, levels and music ducking](https://github.com/Sonsoul/milimotion-core/commit/76957bd56790b821e64e6a0a3328d62fa461b6c6) | 6 |
| 2026-09-27 | [Measure frame differences and select intervals for motion checks](https://github.com/Sonsoul/milimotion-core/commit/1347552deb5649a554ca8a749cd1605c375e47b1) | 9 |
| 2026-09-27 | [Add tilt and depth to tracks and layer edits](https://github.com/Sonsoul/milimotion-core/commit/f61bbc1ac5d71aa82446e173fe592638a07042b7) | 9 |
| 2026-09-27 | [Validate editable layer text replacements](https://github.com/Sonsoul/milimotion-core/commit/ddc7813e975e5fb7c7d908b7d310e0409b80cea0) | 9 |
| 2026-09-27 | [Recognize hidden model parts in frame diagnostics](https://github.com/Sonsoul/milimotion-core/commit/a0fc818d219fc0f84b794016df00849a19c8fe4e) | 9 |
| 2026-09-29 | [Add a three-scene test fixture with transitions and camera motion](https://github.com/Sonsoul/milimotion-core/commit/b8a8c0be90e0781164aa970d602e208a2afb4f0a) | 9 |
| 2026-09-29 | [Keep layer timing and parameter edits across new animations](https://github.com/Sonsoul/milimotion-core/commit/1bed75c40d6eb2e117f39e2d89214e00bdb0c7a3) | 12 |
| 2026-09-29 | [Retime scenes, edit camera paths and move groups of keys](https://github.com/Sonsoul/milimotion-core/commit/ad1f6b902858af5c376821823c46cc2051882f47) | 16 |
| 2026-09-29 | [Add editable text and image layers with custom pivots](https://github.com/Sonsoul/milimotion-core/commit/c82633e5fceb9f8b1cf59506af6feff7edf5067e) | 18 |
| 2026-09-29 | [Apply motion presets at the playhead](https://github.com/Sonsoul/milimotion-core/commit/bdef6b9a179ed652e0786ebed436415157c6fb4b) | 19 |
| 2026-09-30 | [Expose live layer motion as editable native keyframes](https://github.com/Sonsoul/milimotion-core/commit/967cc46dbb7adc1a60189eb6480ffb1b21f999f2) | 19 |

## Scope and verification

Each commit on [the history branch](https://github.com/Sonsoul/milimotion-core/commits/history/animation-engine/) corresponds to one original change affecting the standalone code. The export keeps the timeline player, layer editor, font list, frame diagnostics and their independent tests. Paths, formatting and commit summaries were adapted for this repository. Changes confined to the host application were omitted, so the imported commit IDs differ from the originals.

To inspect a snapshot in a separate working directory, use Node.js 24 and replace the example hash with any commit from the table.

```sh
git worktree add --detach ../milimotion-snapshot 967cc46dbb7a
cd ../milimotion-snapshot
node --test tests/*.test.js
```

The snapshots predate the standalone package and browser examples. Use [the current version](README.md#quick-start) for new work.
