import { frameDifference, motionProbes } from './frameDiagnostics.js';

// Keep the original review order when selecting up to eight timestamps.
// An outgoing transition plays at the beginning of the next shot.
export function checkTimes(animation) {
  let total = 0;
  const transitions = [];
  if (!Array.isArray(animation?.scenes) || !animation.scenes.length)
    throw new TypeError('Expected scenes with durations');
  for (const [index, scene] of animation.scenes.entries()) {
    if (!Number.isFinite(scene?.duration) || scene.duration <= 0)
      throw new RangeError('Invalid scene duration');
    total += scene.duration;
    if (index < animation.scenes.length - 1 && scene.transition?.duration > 0)
      transitions.push(total + scene.transition.duration / 2);
  }
  const chapterTimes = (animation.chapters ?? []).map((c) => c.time + 0.6);
  const priority = [
    0.4,
    total - 0.25,
    ...transitions,
    ...chapterTimes,
    total * 0.5,
    total * 0.25,
    total * 0.75,
  ];
  const times = priority
    .filter(Number.isFinite)
    .map((t) => Math.round(t * 1000) / 1000)
    .filter((t) => t > 0 && t < total);
  return times.length ? [...new Set(times)].slice(0, 8).sort((a, b) => a - b) : [total / 2];
}

// render(seconds) supplies a small, fixed-size RGBA snapshot. Copy its bytes
// before each subsequent call because renderers often reuse their buffers.
export async function reviewFrames(animation, render) {
  const times = checkTimes(animation);
  const probes = motionProbes(animation);
  let length,
    renders = 0;
  async function snapshot(time) {
    const data = await render(time);
    if (
      !(data instanceof Uint8ClampedArray || data instanceof Uint8Array) ||
      !data.length ||
      data.length % 4 ||
      (length !== undefined && data.length !== length)
    )
      throw new TypeError('Expected equally sized RGBA byte arrays');
    length = data.length;
    renders++;
    return new Uint8ClampedArray(data);
  }
  const findings = [],
    firstPass = [];
  for (const time of times) firstPass.push(await snapshot(time));
  for (let i = times.length - 1; i >= 0; i--) {
    const difference = frameDifference(firstPass[i], await snapshot(times[i]));
    if (difference > 0.002) findings.push({ code: 'seek_mismatch', time: times[i], difference });
  }
  for (const { from, to } of probes) {
    const first = await snapshot(from);
    const mid = await snapshot((from + to) / 2);
    const last = await snapshot(to);
    const difference = Math.max(frameDifference(first, mid), frameDifference(first, last));
    if (difference < 0.0001) findings.push({ code: 'motion_static', from, to, difference });
  }
  return { times, probes, renders, findings };
}
