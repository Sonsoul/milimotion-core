import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialFilmEdits,
  validateFilmEdits,
  editedAnimation,
  filmLayers,
  layerDefaults,
  carryFilmEdits,
  validateAdded,
  setFilmKey,
} from '../src/filmEdits.js';
const art = { scenes: [{ layers: [{ id: 'bg', name: 'Background' }] }] };
const motion = {
  scenes: [{ duration: 5, transition: { type: 'cut', duration: 0 }, live: [] }],
  timeline: { scenes: [{ camera: [], tracks: [] }] },
};
const text = {
  id: 'added-t1',
  scene: 0,
  kind: 'text',
  name: 'Title',
  text: 'Hello',
  font: 'Anton',
  weight: 700,
  size: 0.1,
  color: '#ff3355',
  align: 'center',
  x: 0.5,
  y: 0.4,
};
const image = {
  id: 'added-i1',
  scene: 0,
  kind: 'image',
  name: 'Logo',
  src: 'data:image/png;base64,iVBORw0KGgo=',
  width: 0.2,
  aspect: 0.5,
  x: 0.8,
  y: 0.2,
};
test('added text and image layers are plain validated data that join the scene as editable layers', () => {
  const doc = { ...initialFilmEdits(motion), added: [text, image] };
  const clean = validateFilmEdits(doc, art, motion);
  assert.deepEqual(clean.added, [text, image]);
  assert.deepEqual(
    filmLayers(art, motion, 0, clean).map((l) => [l.id, !!l.live, l.added]),
    [
      ['bg', false, undefined],
      ['added-t1', true, 'text'],
      ['added-i1', true, 'image'],
    ],
  );
  // Their keys and adjustments live in the overlays, like any live layer.
  const keyed = setFilmKey(clean, 0, filmLayers(art, motion, 0, clean)[1], 'opacity', {
    t: 0,
    v: 0,
    ease: 'linear',
  });
  keyed.layers.push({
    ...layerDefaults(0, 'added-t1'),
    scaleX: 2,
    scaleY: 2,
    pivotX: 0.5,
    pivotY: 0.4,
  });
  const again = validateFilmEdits(keyed, art, motion);
  assert.equal(again.overlays.scenes[0].tracks[0].layer, 'added-t1');
  assert.equal(again.layers[0].pivotY, 0.4);
  assert.equal('pivotX' in again.layers[0], false);
  assert.deepEqual(editedAnimation(motion, again).editor.added, [text, image]);
  assert.deepEqual(initialFilmEdits(editedAnimation(motion, again)).added, [text, image]);
  for (const bad of [
    { ...text, id: 'bg' },
    { ...text, font: 'Comic Sans' },
    { ...text, text: '' },
    { ...text, text: 'two\nlines' },
    { ...text, size: 0.9 },
    { ...text, color: 'red' },
    { ...text, scene: 3 },
    { ...image, src: 'https://example.com/x.png' },
    { ...image, src: 'data:image/svg+xml;base64,PHN2Zz4=' },
    { ...image, src: 'data:image/png;base64,' + 'A'.repeat(240001) },
    { ...text, kind: 'video' },
  ])
    assert.throws(() => validateAdded([bad], motion));
  assert.throws(() => validateAdded([text, { ...text }], motion));
  assert.throws(() =>
    validateAdded(
      Array.from({ length: 13 }, (_, i) => ({ ...text, id: 'added-n' + i })),
      motion,
    ),
  );
  // A key on an added layer that was deleted is refused.
  const orphan = structuredClone(again);
  delete orphan.added;
  assert.throws(() => validateFilmEdits(orphan, art, motion));
});
test('added layers travel with carried edits', () => {
  const earlier = { ...initialFilmEdits(motion), added: [text] };
  earlier.layers.push({ ...layerDefaults(0, 'added-t1'), x: 0.1 });
  const { document, kept } = carryFilmEdits(earlier, art, motion);
  assert.equal(kept, 2);
  assert.deepEqual(document.added, [text]);
  assert.equal(document.layers[0].x, 0.1);
});
