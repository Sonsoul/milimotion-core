import test from 'node:test';
import assert from 'node:assert/strict';
import { checkTimes, reviewFrames, createMotionRecipe } from '../src/index.js';
const animation = { scenes: [{ duration: 5 }], timeline: createMotionRecipe('shape-morph') };
const rgba = (v) => new Uint8ClampedArray([v, 0, 0, 255]);
test('review beats include transitions and chapters, stay ordered and cap at eight', () => {
  const times = checkTimes({
    scenes: [{ duration: 3, transition: { duration: 0.8 } }, { duration: 4 }],
    chapters: [{ time: 1 }, { time: 3 }, { time: 4 }, { time: 5 }],
  });
  assert.equal(times.length, 8);
  assert.ok(times.includes(3.4) && times.includes(1.6));
  assert.ok(times.every((t, i) => t > 0 && t < 7 && (!i || t > times[i - 1])));
  assert.deepEqual(checkTimes({ scenes: [{ duration: 0.5 }] }), [0.125, 0.25, 0.375, 0.4]);
  assert.throws(() => checkTimes({ scenes: [] }));
  assert.throws(() => checkTimes({ scenes: [{ duration: NaN }] }));
});
test('an async renderer can reuse its own buffer and seek in reverse order', async () => {
  const calls = [],
    buffer = rgba(0);
  const result = await reviewFrames(animation, async (t) => {
    calls.push(t);
    buffer[0] = Math.round(t * 50);
    return buffer;
  });
  assert.deepEqual(result.findings, []);
  assert.equal(result.renders, 13);
  assert.deepEqual(calls.slice(0, 10), [...result.times, ...[...result.times].reverse()]);
  assert.equal(result.probes.length, 1);
});
test('static motion is flagged only on moving tracks, and holds are skipped', async () => {
  const result = await reviewFrames(animation, () => rgba(0));
  assert.deepEqual(result.findings, [
    { code: 'motion_static', ...result.probes[0], difference: 0 },
  ]);
  const held = structuredClone(animation);
  held.timeline.scenes[0].tracks[0].keys[1].ease = 'hold';
  const report = await reviewFrames(held, () => rgba(0));
  assert.deepEqual(report.probes, []);
  assert.deepEqual(report.findings, []);
});
test('reused RGBA data cannot hide mismatches, while small noise is tolerated', async () => {
  const buffer = rgba(0);
  const report = await reviewFrames(animation, (t) => {
    buffer[0] += 12;
    return buffer;
  });
  assert.equal(report.findings.length, report.times.length);
  assert.equal(report.findings[0].time, report.times.at(-1));
  assert.ok(report.findings.every((f) => f.code === 'seek_mismatch' && f.difference === 1));
  let n = 0;
  const fine = await reviewFrames(animation, (t) => rgba(t * 40 + (n++ % 2) * 3));
  assert.deepEqual(fine.findings, []);
});
test('bad buffers and render errors are surfaced instead of a false pass', async () => {
  for (const bad of [[], null, new Uint8Array(0), new Uint8Array(3)]) {
    await assert.rejects(
      reviewFrames(animation, () => bad),
      /RGBA/,
    );
  }
  let i = 0;
  await assert.rejects(
    reviewFrames(animation, () => new Uint8Array(4 * ++i)),
    /RGBA/,
  );
  await assert.rejects(
    reviewFrames(animation, () => {
      throw Error('lost context');
    }),
    /lost context/,
  );
});
