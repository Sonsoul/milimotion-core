import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialFilmEdits,
  validateFilmEdits,
  editedAnimation,
  layerDefaults,
  carryFilmEdits,
  layerTime,
  validateParams,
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
  scenes: [{ duration: 5, live: [{ id: 'spark', name: 'Spark', after: '', replaces: '' }] }],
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
test('layer timing is kept only when it differs from the original and stays inside the scene', () => {
  const doc = initialFilmEdits(motion);
  doc.layers.push(
    { ...layerDefaults(0, 'c'), delay: 1.25, speed: 2 },
    { ...layerDefaults(0, 'bg'), delay: 0, speed: 1 },
  );
  const clean = validateFilmEdits(doc, art, motion);
  assert.equal(clean.layers[0].delay, 1.25);
  assert.equal(clean.layers[0].speed, 2);
  assert.equal('delay' in clean.layers[1], false);
  assert.equal('speed' in clean.layers[1], false);
  for (const bad of [{ delay: 6 }, { delay: -5.5 }, { speed: 0.1 }, { speed: 5 }, { speed: NaN }]) {
    const d = initialFilmEdits(motion);
    d.layers.push({ ...layerDefaults(0, 'c'), ...bad });
    assert.throws(() => validateFilmEdits(d, art, motion));
  }
  assert.equal(layerTime({ delay: 1, speed: 2 }, 2, 5), 2);
  assert.equal(layerTime({ delay: 1 }, 0.5, 5), 0);
  assert.equal(layerTime({ speed: 4 }, 4, 5), 5);
  assert.equal(layerTime(null, 3, 5), 3);
});
test('controls keep plain named numbers, colors and words, and reach the renderer through the edited animation', () => {
  assert.deepEqual(
    validateParams({
      'Badge size': 0.123456,
      'Accent color': '#ff3355',
      Headline: 'See you there',
    }),
    { 'Badge size': 0.1235, 'Accent color': '#ff3355', Headline: 'See you there' },
  );
  for (const bad of [
    [],
    { ' padded': 1 },
    { x: Infinity },
    { x: 'two\nlines' },
    { x: {} },
    { x: true },
    Object.fromEntries(Array.from({ length: 61 }, (_, i) => ['p' + i, i])),
  ])
    assert.throws(() => validateParams(bad));
  const doc = initialFilmEdits(motion);
  doc.params = { Headline: 'Hello' };
  const clean = validateFilmEdits(doc, art, motion);
  assert.deepEqual(clean.params, { Headline: 'Hello' });
  assert.deepEqual(editedAnimation(motion, clean).editor.params, { Headline: 'Hello' });
  assert.deepEqual(initialFilmEdits(editedAnimation(motion, clean)).params, { Headline: 'Hello' });
  const empty = initialFilmEdits(motion);
  empty.params = {};
  assert.equal('params' in validateFilmEdits(empty, art, motion), false);
});
test('carried edits merge over the current document, skip layers that are gone and never take generated keys', () => {
  const earlier = initialFilmEdits(motion);
  earlier.layers.push(
    { ...layerDefaults(0, 'c'), color: '#ff0000', x: 0.1 },
    { ...layerDefaults(0, 'old-hero'), hidden: true },
  );
  earlier.overlays.scenes[0].tracks.push({
    layer: 'spark',
    prop: 'opacity',
    keys: [
      { t: 1, v: 0.5, ease: 'linear' },
      { t: 9, v: 1, ease: 'linear' },
    ],
  });
  earlier.timeline.scenes[0].tracks[0].keys[1].v = 2;
  earlier.params = { Headline: 'Old' };
  earlier.audio = { music: null, offset: 0, musicGain: 0.8, effectsGain: 1 };
  const current = initialFilmEdits(motion);
  current.layers.push({ ...layerDefaults(0, 'bg'), color: '#00ff00' });
  current.params = { Size: 2 };
  const { document, kept, dropped } = carryFilmEdits(earlier, art, motion, current);
  assert.equal(kept, 3);
  assert.deepEqual(dropped, ['old-hero']);
  assert.equal(document.layers.find((l) => l.layerId === 'bg').color, '#00ff00');
  assert.equal(document.layers.find((l) => l.layerId === 'c').color, '#ff0000');
  assert.deepEqual(
    document.overlays.scenes[0].tracks[0].keys.map((k) => k.t),
    [1],
  );
  assert.equal(document.timeline.scenes[0].tracks[0].keys[1].v, 1);
  assert.deepEqual(document.params, { Size: 2, Headline: 'Old' });
  assert.equal(document.audio.musicGain, 0.8);
});
