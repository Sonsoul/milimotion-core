import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timelinePlayer, validateTimeline, EASINGS } from '../src/index.js';
import { sceneTimeline, duration } from '../examples/scenes.js';

for (const name of ['Orbit', 'Ripple', 'Wave']) {
  test(name + ' exports a portable timeline with finite values for every easing', () => {
    for (const ease of EASINGS) {
      const timeline = sceneTimeline(name, ease);
      const clean = validateTimeline(JSON.parse(JSON.stringify(timeline)));
      assert.deepEqual(clean, timeline);
      const player = timelinePlayer(clean);
      for (const { layer, prop } of clean.scenes[0].tracks) {
        for (let frame = 0; frame <= duration * 30; frame++) {
          assert.ok(Number.isFinite(player.motionAt(0, layer, frame / 30)[prop]));
        }
      }
    }
  });
}
