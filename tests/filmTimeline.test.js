import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialFilmEdits,
  validateFilmEdits,
  editedAnimation,
  filmTiming,
  setSceneTiming,
  retimeFilmTime,
  setCameraKey,
  deleteCameraKey,
  cameraAt,
  filmLayers,
  moveFilmKeys,
  deleteFilmKeys,
  copyFilmKeys,
  pasteFilmKeys,
  setFilmKey,
} from '../src/filmEdits.js';
import { multiSceneFilm } from './fixtures/film-editor-multi.js';
const film = multiSceneFilm(),
  { artwork, animation } = film;
test('scene lengths and transitions stay inside the generator’s limits and drop out when back to the original', () => {
  let doc = setSceneTiming(initialFilmEdits(animation), animation, 0, { duration: 6 });
  assert.deepEqual(
    doc.scenes.map((s) => s.duration),
    [6, 4, 3],
  );
  assert.equal(filmTiming(animation, doc).total, 13);
  assert.deepEqual(filmTiming(animation, doc).starts, [0, 6, 10]);
  doc = setSceneTiming(doc, animation, 1, { duration: 1 });
  assert.equal(doc.scenes[1].duration, 1);
  // A shorter neighbour shrinks both transitions that touch it (a third of 1 s).
  assert.ok(doc.scenes[0].transition.duration <= 1 / 3 + 1e-9);
  assert.ok(doc.scenes[1].transition.duration <= 1 / 3 + 1e-9);
  doc = setSceneTiming(doc, animation, 0, { duration: 100 });
  assert.equal(doc.scenes[0].duration, 12);
  doc = setSceneTiming(doc, animation, 2, { transition: { type: 'crossfade', duration: 0.5 } });
  assert.deepEqual(doc.scenes[2].transition, { type: 'cut', duration: 0 });
  assert.deepEqual(validateFilmEdits(doc, artwork, animation).scenes, doc.scenes);
  let back = setSceneTiming(doc, animation, 0, { duration: 3 });
  back = setSceneTiming(back, animation, 1, { duration: 4, transition: { duration: 0.5 } });
  back = setSceneTiming(back, animation, 0, { transition: { duration: 0.6 } });
  assert.equal('scenes' in back, false);
  for (const bad of [
    [{ duration: 3 }],
    animation.scenes.map((s, i) => ({ duration: i ? s.duration : 0.2, transition: s.transition })),
    animation.scenes.map((s, i) => ({
      duration: s.duration,
      transition: i === 2 ? { type: 'crossfade', duration: 0.3 } : s.transition,
    })),
    animation.scenes.map((s, i) => ({
      duration: s.duration,
      transition: i === 0 ? { type: 'crossfade', duration: 2 } : s.transition,
    })),
    animation.scenes.map((s) => ({
      duration: s.duration,
      transition: { type: 'spin', duration: 0 },
    })),
  ]) {
    const d = initialFilmEdits(animation);
    d.scenes = bad;
    assert.throws(() => validateFilmEdits(d, artwork, animation));
  }
});
test('a retimed film carries its sound cues and cover frame with their scene and remembers the generated timing', () => {
  const withSound = {
    ...animation,
    poster: 8.5,
    sound: {
      cues: [
        { t: 1.5, kind: 'pop', level: 0.7, pitch: 0, length: 0.1 },
        { t: 5, kind: 'whoosh', level: 0.7, pitch: 0, length: 0.3 },
      ],
    },
  };
  const doc = setSceneTiming(initialFilmEdits(withSound), withSound, 0, { duration: 6 });
  const out = editedAnimation(withSound, doc);
  assert.deepEqual(
    out.scenes.map((s) => s.duration),
    [6, 4, 3],
  );
  assert.deepEqual(
    out.editor.source.scenes.map((s) => s.duration),
    [3, 4, 3],
  );
  assert.deepEqual(
    out.sound.cues.map((c) => c.t),
    [3, 8],
  );
  assert.equal(out.poster, 11.5);
  assert.equal(retimeFilmTime(animation.scenes, out.scenes, 10), 13);
  assert.equal(retimeFilmTime(animation.scenes, out.scenes, 0), 0);
  assert.equal(editedAnimation(withSound, initialFilmEdits(withSound)).scenes, withSound.scenes);
});
test('camera keys are editable only on wide-world films, within the camera’s range', () => {
  let doc = setCameraKey(initialFilmEdits(animation), 1, {
    t: 2,
    x: 0.5,
    y: 0.4,
    zoom: 2,
    ease: 'outCubic',
  });
  assert.deepEqual(
    doc.timeline.scenes[1].camera.map((k) => k.t),
    [0, 2, 4],
  );
  assert.deepEqual(
    validateFilmEdits(doc, artwork, animation).timeline.scenes[1].camera,
    doc.timeline.scenes[1].camera,
  );
  assert.equal(cameraAt(doc, 1, 2).zoom, 2);
  doc = setCameraKey(doc, 1, { t: 2.5, x: 3, y: -1, zoom: 9, ease: 'linear' }, 2);
  assert.deepEqual(doc.timeline.scenes[1].camera[1], {
    t: 2.5,
    x: 1,
    y: 0,
    zoom: 4,
    ease: 'linear',
  });
  assert.deepEqual(
    deleteCameraKey(doc, 1, 2.5).timeline.scenes[1].camera.map((k) => k.t),
    [0, 4],
  );
  assert.throws(() => validateFilmEdits(doc, { ...artwork, format: undefined }, animation));
  const forged = structuredClone(doc);
  forged.timeline.scenes[1].camera[1].zoom = 12;
  assert.throws(() => validateFilmEdits(forged, artwork, animation));
});
test('several keys move as a block inside the scene, delete together and paste at the playhead', () => {
  const layers = filmLayers(artwork, animation, 0);
  const picks = [
    { layer: 'title', prop: 'y', t: 0.9 },
    { layer: 'card', prop: 'scaleX', t: 1.4 },
  ];
  const moved = moveFilmKeys(initialFilmEdits(animation), 0, layers, picks, 5, 3);
  assert.equal(moved.shift, 1.6);
  assert.deepEqual(
    moved.picks.map((p) => p.t),
    [2.5, 3],
  );
  const tracks = moved.document.timeline.scenes[0].tracks;
  assert.deepEqual(
    tracks.find((t) => t.layer === 'title' && t.prop === 'y').keys.map((k) => k.t),
    [0, 2.5],
  );
  const gone = deleteFilmKeys(moved.document, 0, layers, moved.picks);
  assert.deepEqual(
    gone.timeline.scenes[0].tracks
      .find((t) => t.layer === 'title' && t.prop === 'y')
      .keys.map((k) => k.t),
    [0],
  );
  const clip = copyFilmKeys(initialFilmEdits(animation), 0, layers, [
    { layer: 'title', prop: 'opacity', t: 0 },
    { layer: 'title', prop: 'opacity', t: 0.7 },
  ]);
  const card = layers.find((l) => l.id === 'card'),
    pasted = pasteFilmKeys(initialFilmEdits(animation), 0, layers, clip, 2, card, 3);
  assert.deepEqual(pasted.picks, [
    { layer: 'card', prop: 'opacity', t: 2 },
    { layer: 'card', prop: 'opacity', t: 2.7 },
  ]);
  assert.deepEqual(validateFilmEdits(pasted.document, artwork, animation), pasted.document);
  // Live layers only take the editor's own properties.
  const live = filmLayers(artwork, animation, 2),
    badge = live.find((l) => l.id === 'badge');
  const reveal = {
    keys: [{ layer: 'x', prop: 'reveal', dt: 0, key: { t: 0, v: 1, ease: 'linear' } }],
  };
  assert.equal(
    pasteFilmKeys(initialFilmEdits(animation), 2, live, reveal, 0, badge, 3).picks.length,
    0,
  );
  assert.equal(
    setFilmKey(initialFilmEdits(animation), 2, badge, 'x', { t: 1, v: 0.1, ease: 'linear' })
      .overlays.scenes[2].tracks.length,
    1,
  );
});
import { applyMotionPreset, MOTION_PRESETS } from '../src/filmEdits.js';
test('quick motions land at the playhead, end on the layer’s own value and stay inside the scene', () => {
  const layers = filmLayers(artwork, animation, 0),
    card = layers.find((l) => l.id === 'card'),
    title = layers.find((l) => l.id === 'title');
  const pop = applyMotionPreset(initialFilmEdits(animation), 0, card, 'popIn', 2.8, 3);
  const scale = pop.document.timeline.scenes[0].tracks.find(
    (t) => t.layer === 'card' && t.prop === 'scaleX',
  ).keys;
  assert.deepEqual(
    scale.slice(-2).map((k) => [k.t, k.v, k.ease]),
    [
      [2.55, 0.6, 'linear'],
      [3, 1, 'outBack'],
    ],
  );
  assert.equal(pop.keys.length, 6);
  assert.deepEqual(validateFilmEdits(pop.document, artwork, animation), pop.document);
  const slide = applyMotionPreset(
    initialFilmEdits(animation),
    0,
    title,
    'slideUp',
    1,
    3,
  ).document.timeline.scenes[0].tracks.find((t) => t.layer === 'title' && t.prop === 'y').keys;
  assert.deepEqual(
    slide.filter((k) => k.t >= 1).map((k) => [k.t, k.v]),
    [
      [1, 0.08],
      [1.6, 0],
    ],
  );
  const live = filmLayers(artwork, animation, 2).find((l) => l.id === 'badge'),
    out = applyMotionPreset(initialFilmEdits(animation), 2, live, 'fadeOut', 1, 3).document;
  assert.deepEqual(
    out.overlays.scenes[2].tracks[0].keys.map((k) => [k.t, k.v]),
    [
      [1, 1],
      [1.5, 0],
    ],
  );
  for (const id of Object.keys(MOTION_PRESETS))
    assert.doesNotThrow(() =>
      validateFilmEdits(
        applyMotionPreset(initialFilmEdits(animation), 0, card, id, 0, 3).document,
        artwork,
        animation,
      ),
    );
});
