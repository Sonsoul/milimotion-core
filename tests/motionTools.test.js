import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotionTools, worldView } from '../src/index.js';
test('motion helper output is repeatable across arbitrary seeks, bounded, and has correct endpoints', () => {
  const tool = createMotionTools();
  const first = tool.burst(48, 31, 1, 0.5, 2);
  tool.burst(120, 88, 4, 0, 5);
  assert.deepEqual(tool.burst(48, 31, 1, 0.5, 2), first);
  assert.equal(tool.burst(1000, 1, 1, 0, 2).length, 120);
  assert.ok(tool.burst(4, 1, -1, 0, 2).every((p) => p.alpha === 0));
  assert.ok(tool.burst(4, 1, 3, 0, 2).every((p) => p.alpha === 0));
  const a = { x: 0, y: 1 },
    b = { x: 1, y: 1 },
    c = { x: 0.5, y: 0 };
  assert.deepEqual(tool.arc(a, b, c, 0), a);
  assert.deepEqual(tool.arc(a, b, c, 1), b);
  assert.deepEqual(tool.arc(a, b, c, 0.5), { x: 0.5, y: 0.5 });
  assert.deepEqual(tool.morphPoints([a], [b], 1), [b]);
  assert.equal(tool.progress(-1, 0, 1), 0);
  assert.equal(tool.progress(2, 0, 1), 1);
});
test('geometry helpers interpolate without changing the control points', () => {
  const tools = createMotionTools();
  const a = Object.freeze({ x: 0, y: 0 }),
    b = Object.freeze({ x: 2, y: 0 });
  const c = { x: 0, y: 2 },
    d = { x: 2, y: 2 };
  assert.deepEqual(tools.bezier(a, c, d, b, 0), a);
  assert.deepEqual(tools.bezier(a, c, d, b, 1), b);
  assert.deepEqual(tools.bezier(a, c, d, b, 0.5), { x: 1, y: 1.5 });
  assert.deepEqual(tools.morphPoints([a, b], [c, d], 0.5), [
    { x: 0, y: 1 },
    { x: 2, y: 1 },
  ]);
  assert.throws(() => tools.morphPoints([a], [], 0.1), RangeError);
  assert.equal(tools.smooth(0.5), 0.5);
  assert.equal(tools.spring(0), 0);
  assert.ok(tools.spring(0.27) > 1);
  assert.ok(Math.abs(tools.spring(8) - 1) < 1e-10);
  assert.ok(Number.isFinite(tools.spring(0.5, 0)));
});
test('seed changes affect the burst, including when seeking backwards', () => {
  const { burst } = createMotionTools();
  assert.notDeepEqual(burst(2, 31, 1, 0.5, 2), burst(2, 33, 1, 0.5, 2));
  assert.equal(burst(-4, 31, 1, 0.5, 2).length, 0);
  assert.ok(burst(8, 31, 1.5, 0.5, 2).every((dot) => dot.alpha === 0.25));
});
test('a camera pans across a double-width world and respects its edges', () => {
  const s = { world: { width: 2, height: 1 }, framing: { x: 0.25, y: 0.5, zoom: 1 } };
  assert.deepEqual(worldView(s, 1280, 720), { width: 2560, height: 720, zoom: 1, left: 0, top: 0 });
  assert.deepEqual(worldView(s, 1280, 720, undefined, true), {
    width: 2560,
    height: 720,
    zoom: 0.5,
    left: 0,
    top: 180,
  });
  assert.equal(worldView(s, 1280, 720, { x: 0.75, y: 0.5, zoom: 1 }).left, -1280);
  assert.equal(worldView(s, 1280, 720, { x: 1, y: 0, zoom: 0.1 }).left, -1280);
  const portrait = worldView(s, 720, 1280, { x: 0.75, y: 0.5, zoom: 1 });
  assert.equal(portrait.left, -720);
  assert.equal(portrait.top, 0);
  assert.throws(() => worldView(s, 1280, 720, { x: NaN }), /Invalid camera/);
  assert.throws(() => worldView(s, 0, 720), /Invalid viewport/);
  assert.throws(() => worldView({ world: { width: 2, height: 2 } }, 720, 720), /Invalid world/);
});
