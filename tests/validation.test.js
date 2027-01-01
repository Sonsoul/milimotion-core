import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateTimeline,
  timelinePlayer,
  setSceneTiming,
  initialFilmEdits,
  validateFilmEdits,
} from '../src/index.js';
import { multiSceneFilm } from './fixtures/film-editor-multi.js';

test('a validated copy survives serialization, strips unknown fields and supports seeking', () => {
  const { animation } = multiSceneFilm();
  const source = animation.timeline;
  source.scenes[0].tracks[0].extra = true;
  const clean = validateTimeline(JSON.parse(JSON.stringify(source)));
  source.scenes[0].tracks[0].keys[0].v = 0;
  assert.equal(clean.scenes[0].tracks[0].extra, undefined);
  const player = timelinePlayer(clean);
  assert.equal(player.motionAt(0, 'title', 0).y, 0.08);
  const before = player.motionAt(0, 'title', 0.4);
  player.motionAt(1, 'sun', 3);
  assert.deepEqual(player.motionAt(0, 'title', 0.4), before);
});
test('invalid times, properties, camera values and duplicate tracks fail with a location', () => {
  for (const mutate of [
    (s) => s.tracks.push(s.tracks[0]),
    (s) => (s.tracks[0].keys[1].t = 0),
    (s) => (s.tracks[0].keys[1].v = NaN),
    (s) => (s.tracks[0].prop = 'unknown'),
    (s) => (s.tracks[0].keys[0].ease = 'fast'),
    (s) => (s.tracks[0].keys = []),
    (s) => (s.camera = [{ t: 0, x: 1, y: 0.5, zoom: 10, ease: 'linear' }]),
  ]) {
    const { animation } = multiSceneFilm();
    mutate(animation.timeline.scenes[0]);
    assert.throws(() => validateTimeline(animation.timeline), /scenes\[0\]\./);
  }
});
test('shortening a shot rounds transitions down to the nearest allowed millisecond', () => {
  const { animation, artwork } = multiSceneFilm();
  const doc = setSceneTiming(initialFilmEdits(animation), animation, 1, { duration: 1.1 });
  assert.equal(doc.scenes[0].transition.duration, 0.366);
  assert.doesNotThrow(() => validateFilmEdits(doc, artwork, animation));
});
