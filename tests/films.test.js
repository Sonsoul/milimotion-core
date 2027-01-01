import test from 'node:test';
import assert from 'node:assert/strict';
import * as oneDot from '../examples/oneDot.js';
import * as makeRoom from '../examples/makeRoom.js';

import { recordFrame } from './fixtures/recordFrame.js';

for (const [name, film] of [
  ['One Dot', oneDot],
  ['Make Room', makeRoom],
]) {
  test(name + ' renders a 12-second film and supports random seeking', () => {
    assert.equal(film.duration, 12);
    const poster = recordFrame(film.drawFrame, 5.5);
    assert.ok(poster.some(([op]) => op === 'fillText'));
    for (let i = 0; i <= film.duration * 10; i++) recordFrame(film.drawFrame, i / 10);
    assert.notDeepEqual(recordFrame(film.drawFrame, 0), poster);
    assert.deepEqual(recordFrame(film.drawFrame, 5.5), poster);
    assert.deepEqual(recordFrame(film.drawFrame, 13), recordFrame(film.drawFrame, 12));
  });
}
