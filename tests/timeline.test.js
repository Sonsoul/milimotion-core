import test from 'node:test';
import assert from 'node:assert/strict';
import { timelinePlayer, EASINGS } from '../src/visuals/timelinePlayer.js';

const good = () => ({
  title: 'Spark in motion',
  javascript: '',
  scenes: [{ name: 'Spark', duration: 6, transition: { type: 'cut', duration: 0 }, live: [] }],
  timeline: {
    scenes: [
      {
        camera: [
          { t: 0, x: 0.25, y: 0.5, zoom: 1, ease: 'linear' },
          { t: 4, x: 0.7, y: 0.5, zoom: 1.2, ease: 'inOutCubic' },
        ],
        tracks: [
          {
            layer: 'spark',
            prop: 'x',
            keys: [
              { t: 0, v: -0.2, ease: 'linear' },
              { t: 3, v: 0.3, ease: 'outBack' },
            ],
          },
          {
            layer: 'wordmark',
            prop: 'opacity',
            keys: [
              { t: 3.1, v: 0, ease: 'linear' },
              { t: 3.6, v: 1, ease: 'outCubic' },
            ],
          },
        ],
      },
    ],
  },
});

test('the timeline player samples keys with the arriving easing and holds outside them', () => {
  const player = timelinePlayer(good().timeline);
  const keys = good().timeline.scenes[0].tracks[0].keys;
  assert.equal(player.sample(keys, -1), -0.2);
  assert.equal(player.sample(keys, 0), -0.2);
  assert.ok(Math.abs(player.sample(keys, 3) - 0.3) < 1e-9);
  assert.equal(player.sample(keys, 5), 0.3);
  assert.ok(player.sample(keys, 2.4) > 0.3, 'outBack overshoots before settling');
  assert.deepEqual(player.motionAt(0, 'spark', 0), { x: -0.2 });
  assert.deepEqual(player.motionAt(0, 'bg', 1), {});
  assert.deepEqual(player.cameraAt(0, 0), { x: 0.25, y: 0.5, zoom: 1 });
  for (const ease of EASINGS) {
    const k = [
      { t: 0, v: 0, ease: 'linear' },
      { t: 1, v: 1, ease },
    ];
    assert.ok(Math.abs(player.sample(k, 1) - 1) < 1e-9, ease);
  }
  assert.equal(
    player.sample(
      [
        { t: 0, v: 0, ease: 'linear' },
        { t: 1, v: 1, ease: 'hold' },
      ],
      0.99,
    ),
    0,
  );
});
