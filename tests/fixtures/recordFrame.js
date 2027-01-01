import assert from 'node:assert/strict';

// Record Canvas commands without requiring a DOM or native graphics dependencies.
export function recordFrame(draw, time) {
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
  draw(ctx, time);
  assert.equal(depth, 0);
  assert.ok(ops.some(([op]) => op === 'fillRect'));
  return ops;
}
