import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEXT_PRESETS,
  EASINGS,
  createTextAnimation,
  timelinePlayer,
  validateTimeline,
} from '../src/index.js';

test('one track group per grapheme, including Turkish letters and emoji', () => {
  const { typography } = createTextAnimation('İş ığ👨‍👩‍👧‍👦');
  assert.deepEqual(typography.glyphs, ['İ', 'ş', ' ', 'ı', 'ğ', '👨‍👩‍👧‍👦']);
  assert.equal(typography.glyphs.join(''), typography.text);
  assert.equal(typography.accent, 3);
});
test('ink follows the original camera and lands on the final I', () => {
  const project = createTextAnimation('MILIMOTION');
  assert.equal(project.typography.accent, 7);
  const p = timelinePlayer(project);
  assert.deepEqual(p.cameraAt(0, 0), { x: 0.21, y: 0.5, zoom: 2.4 });
  assert.equal(p.cameraAt(0, 2.8).zoom, 1);
  assert.equal(p.motionAt(0, 'dot', 2.99).opacity, 0);
  assert.equal(p.motionAt(0, 'dot', 3.4).y, 0);
  assert.equal(p.motionAt(0, 'dot', 3.43).scaleY, 0.7);
  assert.equal(p.motionAt(0, 'glyph-7', 3.46).scaleY, 0.96);
  assert.equal(p.motionAt(0, 'glyph-9', 3).reveal, 1);
  assert.equal(p.motionAt(0, 'dot', 5).scaleX, 1);
});
test('typewriter steps over a whole grapheme and pauses after punctuation', () => {
  const project = createTextAnimation('A.Bc', { preset: 'typewriter' });
  const [a, dot, b, c] = project.scenes[0].tracks.map((t) => t.keys[1].t);
  assert.ok(b - dot > c - b && b - dot > dot - a);
  const p = timelinePlayer(project);
  assert.equal(p.motionAt(0, 'glyph-2', b - 0.01).opacity, 0);
  assert.equal(p.motionAt(0, 'glyph-2', b).opacity, 1);
  assert.equal(p.motionAt(0, 'cursor', 5).opacity, 0);
});
test('all presets round trip as data, stay finite and respect duration', () => {
  for (const preset of TEXT_PRESETS)
    for (const ease of EASINGS)
      for (const duration of [0.5, 5, 120]) {
        const project = createTextAnimation('A'.repeat(64), { preset, ease, duration });
        const decoded = JSON.parse(JSON.stringify(project));
        assert.deepEqual(validateTimeline(decoded).scenes, project.scenes);
        const player = timelinePlayer(decoded);
        for (const track of decoded.scenes[0].tracks) {
          assert.ok(track.keys.at(-1).t <= duration);
          assert.ok(Number.isFinite(player.motionAt(0, track.layer, duration / 3)[track.prop]));
        }
      }
});
test('changing duration preserves the composition at equal relative times', () => {
  for (const preset of TEXT_PRESETS) {
    const a = timelinePlayer(createTextAnimation('Can', { preset }));
    const b = timelinePlayer(createTextAnimation('Can', { preset, duration: 10 }));
    for (const time of [0.5, 1, 2.6, 3.43, 4.9]) {
      for (const id of ['glyph-1', 'dot', 'cursor'])
        assert.deepEqual(a.motionAt(0, id, time), b.motionAt(0, id, time * 2));
      assert.deepEqual(a.cameraAt(0, time), b.cameraAt(0, time * 2));
    }
  }
});
test('text settings reject invalid inputs and handle a single glyph', () => {
  for (const value of ['', ' \t ', 'a\nb', null, 22, 'x'.repeat(65)])
    assert.throws(() => createTextAnimation(value));
  for (const opts of [
    { duration: 0 },
    { duration: Infinity },
    { duration: 121 },
    { ease: 'weird' },
    { preset: 'none' },
  ])
    assert.throws(() => createTextAnimation('hi', opts));
  for (const preset of TEXT_PRESETS)
    assert.doesNotThrow(() => createTextAnimation('🙂', { preset }));
});
