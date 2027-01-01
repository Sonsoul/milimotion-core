import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filmLayers,
  initialFilmEdits,
  setFilmKey,
  deleteFilmKey,
  keyValue,
  validateFilmEdits,
  editedAnimation,
  layerDefaults,
  moveFilmLayer,
  offsetFilmLayer,
} from '../src/filmEdits.js';
const art = {
  scenes: [
    {
      layers: [
        { id: 'c', name: 'C' },
        { id: 'bg', name: 'Background' },
      ],
    },
  ],
};
const motion = {
  scenes: [{ duration: 5, live: [] }],
  timeline: {
    scenes: [
      {
        camera: [],
        tracks: [
          {
            layer: 'c',
            prop: 'x',
            keys: [
              { t: 0, v: 0, ease: 'linear' },
              { t: 5, v: 1, ease: 'linear' },
            ],
          },
        ],
      },
    ],
  },
};
const layer = filmLayers(art, motion, 0)[0];
test('moving a key replaces collisions, stays sorted, and leaves original generation untouched', () => {
  const original = initialFilmEdits(motion),
    moved = setFilmKey(original, 0, layer, 'x', { t: 2, v: 0.5, ease: 'outCubic' }, 5);
  assert.deepEqual(
    moved.timeline.scenes[0].tracks[0].keys.map((k) => k.t),
    [0, 2],
  );
  assert.equal(original.timeline.scenes[0].tracks[0].keys[1].t, 5);
  const collision = setFilmKey(moved, 0, layer, 'x', { t: 0, v: 0.2, ease: 'linear' }, 2);
  assert.equal(collision.timeline.scenes[0].tracks[0].keys.length, 1);
  assert.equal(keyValue(moved, 0, layer, 'x', 2), 0.5);
  assert.equal(deleteFilmKey(collision, 0, layer, 'x', 0).timeline.scenes[0].tracks.length, 0);
  assert.equal(motion.timeline.scenes[0].tracks[0].keys[1].t, 5);
});
test('validation rejects forged layers, timing, values, duplicate tracks and camera changes', () => {
  const doc = initialFilmEdits(motion);
  assert.deepEqual(validateFilmEdits(doc, art, motion), doc);
  const invalid = [
    (d) => (d.timeline.scenes[0].tracks[0].keys[0].t = -1),
    (d) => (d.timeline.scenes[0].tracks[0].keys[1].t = 6),
    (d) => (d.timeline.scenes[0].tracks[0].keys[1].t = 0),
    (d) => (d.timeline.scenes[0].tracks[0].keys[1].v = Infinity),
    (d) => (d.timeline.scenes[0].tracks[0].layer = 'foreign'),
    (d) => (d.timeline.scenes[0].tracks[0].prop = 'constructor'),
    (d) => d.timeline.scenes[0].tracks.push(d.timeline.scenes[0].tracks[0]),
    (d) => (d.timeline.scenes[0].camera = [{ t: 0, x: 0.1, y: 0, zoom: 1, ease: 'linear' }]),
    (d) => (d.layers = [{ ...layerDefaults(0, 'c'), color: 'url(evil)' }]),
  ];
  for (const mutate of invalid) {
    const d = structuredClone(doc);
    mutate(d);
    assert.throws(() => validateFilmEdits(d, art, motion), /invalid_film_edits/);
  }
});
test('live and legacy motion use additive tracks; export carries the same edits as preview', () => {
  const live = {
    ...motion,
    scenes: [
      {
        duration: 5,
        live: [
          { id: 'live-c', name: 'C', replaces: 'c' },
          { id: 'spark', name: 'Spark' },
        ],
      },
    ],
  };
  const layers = filmLayers(art, live, 0);
  assert.equal(layers.length, 3);
  assert.equal(layers[0].live, true);
  let doc = setFilmKey(initialFilmEdits(live), 0, layers[0], 'rotation', {
    t: 1,
    v: 30,
    ease: 'linear',
  });
  doc.layers = [{ ...layerDefaults(0, 'c'), color: '#ffaa00' }];
  const validated = validateFilmEdits(doc, art, live);
  assert.equal(validated.overlays.scenes[0].tracks[0].keys[0].v, 30);
  assert.equal(validated.timeline.scenes[0].tracks.length, 1);
  assert.deepEqual(editedAnimation(live, validated).editor.layers, doc.layers);
  const legacy = { ...motion, timeline: undefined };
  const legacyDoc = setFilmKey(initialFilmEdits(legacy), 0, layer, 'x', {
    t: 0,
    v: 0.2,
    ease: 'linear',
  });
  assert.equal(validateFilmEdits(legacyDoc, art, legacy).overlays.scenes[0].tracks.length, 1);
});
test('canvas movement preserves existing easing, seeds new channels and supports live motion', () => {
  const original = initialFilmEdits(motion),
    moved = moveFilmLayer(original, 0, layer, 2, { x: 0.1, y: 0.2 });
  assert.equal(keyValue(moved, 0, layer, 'x', 2), 0.5);
  assert.equal(keyValue(moved, 0, layer, 'y', 0), 0);
  assert.equal(keyValue(moved, 0, layer, 'y', 2), 0.2);
  assert.equal(original.timeline.scenes[0].tracks.length, 1);
  assert.deepEqual(validateFilmEdits(moved, art, motion), moved);
  const existing = moveFilmLayer(original, 0, layer, 5, { x: 0.1, y: 0 });
  assert.equal(existing.timeline.scenes[0].tracks[0].keys.at(-1).ease, 'linear');
  const live = { ...motion, scenes: [{ duration: 5, live: [{ id: 'live-c', replaces: 'c' }] }] },
    liveLayer = filmLayers(art, live, 0)[0],
    liveDocument = moveFilmLayer(initialFilmEdits(live), 0, liveLayer, 2, { x: 0.3, y: 0.1 });
  assert.equal(liveDocument.overlays.scenes[0].tracks.length, 2);
  assert.deepEqual(liveDocument.timeline, motion.timeline);
  assert.equal(keyValue(liveDocument, 0, liveLayer, 'x', 0), 0);
});

test('auto-key off preserves all tracks and existing appearance settings', () => {
  const original = initialFilmEdits(motion);
  original.layers = [{ ...layerDefaults(0, 'c'), color: '#22cc88', x: 0.1, rotation: 30 }];
  const offset = offsetFilmLayer(original, 0, layer, { x: 0.2, y: -0.1 });
  assert.deepEqual(offset.timeline, original.timeline);
  assert.deepEqual(offset.overlays, original.overlays);
  assert.equal(offset.layers[0].rotation, 30);
  assert.equal(offset.layers[0].color, '#22cc88');
  assert.ok(Math.abs(offset.layers[0].x - 0.3) < 0.00001);
  assert.equal(offset.layers[0].y, -0.1);
  assert.equal(original.layers[0].x, 0.1);
  assert.deepEqual(validateFilmEdits(offset, art, motion), offset);
});
