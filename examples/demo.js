import { timelinePlayer } from '../src/index.js';
import { drawScene, duration, sceneTimeline } from './scenes.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const byId = (id) => document.getElementById(id);
const [scene, ease, play, loop, time, counter, download] = [
  'scene',
  'ease',
  'play',
  'loop',
  'time',
  'counter',
  'download',
].map(byId);
let position = Number(time.value),
  timeline,
  player,
  frameId,
  start;
let playing = false;
const display = (t) => t.toFixed(2).padStart(5, '0');

function draw() {
  drawScene(ctx, scene.value, player, position);
  time.value = position;
  counter.textContent = display(position) + ' / ' + display(duration);
}
function refresh() {
  timeline = sceneTimeline(scene.value, ease.value);
  player = timelinePlayer(timeline);
  canvas.setAttribute('aria-label', scene.value + ' animation');
  draw();
}
function resize() {
  const pixelRatio = Math.min(Math.max(2, devicePixelRatio), 3);
  const bounds = canvas.getBoundingClientRect();
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  draw();
}

function playFrame(now) {
  const elapsed = Math.max(0, (now - start) / 1000);
  if (elapsed >= duration && loop.getAttribute('aria-pressed') === 'false') {
    position = duration;
    draw();
    setPlayback(false);
    return;
  }
  position = elapsed % duration;
  draw();
  frameId = requestAnimationFrame(playFrame);
}
function setPlayback(enabled) {
  cancelAnimationFrame(frameId);
  playing = enabled;
  const label = playing ? 'Pause' : 'Play';
  play.setAttribute('aria-label', label);
  play.title = label + ' (Space)';
  play.classList.toggle('playing', playing);
  if (playing) {
    if (position >= duration) position = 0;
    start = performance.now() - position * 1000;
    frameId = requestAnimationFrame(playFrame);
  }
}
play.addEventListener('click', () => setPlayback(!playing));
loop.addEventListener('click', () =>
  loop.setAttribute('aria-pressed', String(loop.getAttribute('aria-pressed') !== 'true')),
);
time.addEventListener('input', () => {
  setPlayback(false);
  position = Number(time.value);
  draw();
});
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.repeat && e.target === document.body) {
    e.preventDefault();
    setPlayback(!playing);
  }
});
scene.addEventListener('change', refresh);
ease.addEventListener('change', refresh);
download.addEventListener('click', () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(timeline, null, 2) + '\n'], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = scene.value.toLowerCase() + '-' + ease.value + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
refresh();
new ResizeObserver(resize).observe(canvas);
