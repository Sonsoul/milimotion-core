import { timelinePlayer, validateTimeline } from '../src/index.js';

const timeline = validateTimeline({
  scenes: [
    {
      camera: [],
      tracks: [
        {
          layer: 'dot',
          prop: 'x',
          keys: [
            { t: 0, v: 0, ease: 'linear' },
            { t: 2, v: 1, ease: 'inOutCubic' },
          ],
        },
      ],
    },
  ],
});

const player = timelinePlayer(timeline);
for (const time of [0, 0.5, 1, 1.5, 2]) {
  console.log(time, player.motionAt(0, 'dot', time));
}
