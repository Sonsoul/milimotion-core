import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTION_RECIPES,
  createMotionRecipe,
  validateTimeline,
  timelinePlayer,
  motionProbes,
  worldView,
} from '../src/index.js';

test('all seven motion recipes serialize as editable data with a moving interval', () => {
  assert.equal(new Set(MOTION_RECIPES).size, 7);
  for (const id of MOTION_RECIPES) {
    const project = createMotionRecipe(id);
    const decoded = JSON.parse(JSON.stringify(project));
    assert.deepEqual(decoded, project);
    assert.deepEqual(validateTimeline(decoded).scenes, project.scenes);
    assert.ok(!Object.hasOwn(project.recipe, 'javascript'));
    const probes = motionProbes({ scenes: [{ duration: 5 }], timeline: project });
    assert.equal(probes.length, 1, id);
    const p = timelinePlayer(project),
      group = project.scenes[0];
    const sample = (t) =>
      group.camera.length ? p.cameraAt(0, t) : p.motionAt(0, group.tracks[0].layer, t);
    assert.notDeepEqual(sample(probes[0].from), sample(probes[0].to), id);
  }
});
test('changing recipe duration scales all keys and creates independent projects', () => {
  for (const id of MOTION_RECIPES) {
    const original = createMotionRecipe(id);
    const fast = createMotionRecipe(id, { duration: 2.5 });
    const a = timelinePlayer(original),
      b = timelinePlayer(fast);
    for (const t of [0.1, 0.7, 1.3, 2.5, 5]) {
      for (const { layer } of original.scenes[0].tracks)
        assert.deepEqual(a.motionAt(0, layer, t), b.motionAt(0, layer, t / 2));
      assert.deepEqual(a.cameraAt(0, t), b.cameraAt(0, t / 2));
    }
    fast.scenes[0].tracks.length = 0;
    assert.deepEqual(original, createMotionRecipe(id));
  }
});
test('the archived arc, camera and stagger cues are preserved', () => {
  const p = timelinePlayer(createMotionRecipe('arc-travel'));
  assert.ok(Math.abs(p.motionAt(0, 'hero', 1.55).y + 0.22) < 1e-8);
  assert.deepEqual(p.motionAt(0, 'hero', 5), { x: 0.3, y: 0.1, rotation: 0 });
  const camera = createMotionRecipe('camera-discovery');
  assert.equal(worldView(camera.recipe, 320, 180, timelinePlayer(camera).cameraAt(0, 0)).left, 0);
  assert.equal(timelinePlayer(camera).cameraAt(0, 5).zoom, 1.15);
  const text = timelinePlayer(createMotionRecipe('staggered-type'));
  assert.ok(text.motionAt(0, 'glyph-0', 0.5).opacity > 0);
  assert.equal(text.motionAt(0, 'glyph-3', 0.5).opacity, 0);
});
test('invalid recipe names and durations fail before sampling', () => {
  for (const id of ['missing', 'constructor', null])
    assert.throws(() => createMotionRecipe(id), TypeError);
  for (const duration of [-1, 0.01, 121, NaN, Infinity])
    assert.throws(() => createMotionRecipe('arc-travel', { duration }), RangeError);
});
