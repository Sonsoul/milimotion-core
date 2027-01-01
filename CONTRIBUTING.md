# Contributing to Milimotion Core

The easiest first contribution is a small timeline that exposes a bug. Include the layer ID, the time in seconds, the observed value and the expected value. Use synthetic artwork. Please leave private project files out of issues and pull requests.

1. Fork the repository and clone your fork. Use Node.js 22 or later.
2. Run `npm test` to check the baseline. The project has no install step.
3. Add a focused test under `tests/` and make the smallest change that fixes it.
4. For demo changes, run `npm start` and try playback, scrubbing, changing curves and downloading JSON on both narrow and wide screens.
5. Open a pull request with the reason for the change and how you verified it. Include a compatibility note if saved timelines would behave differently.

Keep the core independent of the DOM. Put renderer and browser code in `examples/`. The library accepts data and must never evaluate strings from a timeline as code.

By submitting a contribution you agree to license it under the project's [MIT license](LICENSE).
