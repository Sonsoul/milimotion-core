import test from 'node:test';
import assert from 'node:assert/strict';
import * as oneDot from '../examples/oneDot.js';
import * as makeRoom from '../examples/makeRoom.js';

// Record Canvas commands without requiring a DOM or native graphics dependencies.
function frame(film, time) {
  const ops = [];
  let depth = 0;
  const ctx = new Proxy(
    {
      canvas: { width: 960, height: 540 },
      measureText(text) {
        return { width: text.length * 78 };
      },
    },
    {
      get(target, key) {
        if (key in target) return target[key];
        return (...args) => {
          if (key === 'save') depth++;
          if (key === 'restore') assert.ok(--depth >= 0);
          for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v));
          ops.push([key, ...args]);
        };
      },
      set(target, key, value) {
        ops.push([key, value]);
        return Reflect.set(target, key, value);
      },
    },
  );
  film.drawFrame(ctx, time);
  assert.equal(depth, 0);
  assert.ok(ops.some(([op]) => op === 'fillRect'));
  return ops;
}
for (const [name, film] of [
  ['One Dot', oneDot],
  ['Make Room', makeRoom],
]) {
  test(name + ' renders a 12-second film and supports random seeking', () => {
    assert.equal(film.duration, 12);
    const poster = frame(film, 5.5);
    assert.ok(poster.some(([op]) => op === 'fillText'));
    for (let i = 0; i <= film.duration * 10; i++) frame(film, i / 10);
    assert.notDeepEqual(frame(film, 0), poster);
    assert.deepEqual(frame(film, 5.5), poster);
    assert.deepEqual(frame(film, 13), frame(film, 12));
  });
}
