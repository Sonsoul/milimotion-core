import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTION_RECIPES,
  createMotionRecipe,
  timelinePlayer,
  validateTimeline,
  motionProbes,
} from '../src/index.js';
import { drawRecipe } from '../examples/lab.js';
import { recordFrame } from './fixtures/recordFrame.js';

for (const id of MOTION_RECIPES) {
  test(id + ' draws different poses and reproduces a saved frame after seeking', () => {
    const project = JSON.parse(JSON.stringify(createMotionRecipe(id)));
    const player = timelinePlayer(validateTimeline(project));
    const frame = (t) => recordFrame((ctx, time) => drawRecipe(ctx, project, player, time), t);
    const [{ from, to }] = motionProbes({ scenes: [{ duration: 5 }], timeline: project });
    const a = frame(from);
    assert.notDeepEqual(a, frame(to));
    frame(5);
    frame(0);
    assert.deepEqual(a, frame(from));
  });
}
