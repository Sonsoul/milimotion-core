import { createMotionRecipe, createTextAnimation, timelinePlayer } from '../src/index.js';
import { drawRecipe, checkRecipe } from './lab.js';
import { drawScene, duration as shapesDuration, sceneTimeline } from './scenes.js';
import { drawText } from './textRenderer.js';
import * as oneDot from './oneDot.js';
import * as makeRoom from './makeRoom.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const byId = (id) => document.getElementById(id);
const check = byId('check'),
  report = byId('report');
const [scene, copy, ease, play, loop, time, counter, download, issue] = [
  'scene',
  'copy',
  'ease',
  'play',
  'loop',
  'time',
  'counter',
  'download',
  'issue',
].map(byId);
const examples = [
  { id: 'ink', label: 'Ink', mode: 'text', poster: 3.55 },
  { id: 'lift', label: 'Lift', mode: 'text', poster: 2.5 },
  { id: 'typewriter', label: 'Typewriter', mode: 'text', poster: 3.35 },
  {
    id: 'one-dot',
    label: 'One Dot',
    mode: 'films',
    poster: 5.35,
    film: oneDot,
    source: 'oneDot.js',
  },
  {
    id: 'make-room',
    label: 'Make Room',
    mode: 'films',
    poster: 3.1,
    film: makeRoom,
    source: 'makeRoom.js',
  },
  ...['Orbit', 'Ripple', 'Wave'].map((label) => ({
    id: label.toLowerCase(),
    label,
    mode: 'shapes',
    poster: 2,
  })),
  ...[
    ['shape-morph', 'Morph', 1.64],
    ['arc-travel', 'Arc travel', 1.52],
    ['particle-accent', 'Burst', 1.24],
    ['camera-discovery', 'Camera', 1.61],
    ['staggered-type', 'Stagger', 1.32],
    ['layer-reveal', 'Reveal', 1.2],
    ['product-state', 'Progress', 1.87],
  ].map(([id, label, poster]) => ({ id, label, poster, mode: 'lab' })),
];
const curves = { text: 'outCubic', shapes: 'inOutCubic' };
const display = (t) => t.toFixed(2).padStart(5, '0');
let current, position, duration, timeline, player, frameId, start;
let playing = false,
  poster = true;

function draw() {
  if (current.film) current.film.drawFrame(ctx, position);
  else if (current.mode === 'lab') drawRecipe(ctx, timeline, player, position);
  else if (current.mode === 'text') drawText(ctx, timeline, player, position);
  else drawScene(ctx, current.label, player, position);
  time.value = position;
  counter.textContent = display(position) + ' / ' + display(duration);
}

function update() {
  issue.hidden = true;
  copy.removeAttribute('aria-invalid');
  download.disabled = false;
  let project;
  const text = copy.value.trim() ? copy.value : copy.placeholder;
  if (current.mode === 'text') {
    try {
      project = createTextAnimation(text, { preset: current.id, ease: ease.value });
    } catch (error) {
      if (!(error instanceof RangeError || error instanceof TypeError)) throw error;
      issue.textContent = 'Use one line of up to 64 characters.';
      issue.hidden = false;
      copy.setAttribute('aria-invalid', 'true');
      download.disabled = true;
      // Show a valid sample without exporting it as the user’s own text.
      project = createTextAnimation(copy.placeholder, { preset: current.id, ease: ease.value });
    }
  } else if (current.mode === 'lab') {
    project = createMotionRecipe(current.id);
  } else if (!current.film) {
    project = sceneTimeline(current.label, ease.value);
  }
  timeline = project;
  player = timelinePlayer(timeline);
  duration =
    current.film?.duration ??
    timeline?.recipe?.duration ??
    timeline?.typography?.duration ??
    shapesDuration;
  time.max = duration;
  canvas.setAttribute(
    'aria-label',
    current.label + ' animation' + (timeline?.typography ? ' of ' + timeline.typography.text : ''),
  );
  draw();
}

function showExample() {
  current = examples.find(({ id }) => id === location.hash.slice(1)) ?? examples[0];
  const { mode, id, film } = current;
  document.body.dataset.mode = mode;
  for (const link of document.querySelectorAll('#modes a')) {
    if (link.dataset.mode === mode) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  scene.replaceChildren(
    ...examples.filter((s) => s.mode === mode).map((s) => new Option(s.label, s.id)),
  );
  scene.value = id;
  if (curves[mode]) ease.value = curves[mode];
  copy.hidden = mode !== 'text';
  check.hidden = mode !== 'lab';
  report.hidden = true;
  ease.parentElement.hidden = ease.labels[0].hidden =
    Boolean(film) || mode === 'lab' || id === 'typewriter';
  download.querySelector('span').textContent = film ? 'Download JS' : 'Download JSON';
  poster = !playing;
  position = playing ? 0 : current.poster;
  update();
  setPlayback(playing);
}
function resize() {
  const pixelRatio = Math.min(Math.max(2, devicePixelRatio), 3);
  const bounds = canvas.getBoundingClientRect();
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  report.hidden = true;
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
    if (poster || position >= duration) position = 0;
    poster = false;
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
  poster = false;
  position = Number(time.value);
  draw();
});
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.repeat && e.target === document.body) {
    e.preventDefault();
    setPlayback(!playing);
  }
});
scene.addEventListener('change', () => {
  location.hash = scene.value;
});
window.addEventListener('hashchange', showExample);
ease.addEventListener('change', () => {
  curves[current.mode] = ease.value;
  update();
});
copy.addEventListener('input', () => {
  setPlayback(false);
  poster = true;
  position = current.poster;
  update();
});
copy.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && !download.disabled) {
    position = 0;
    setPlayback(true);
  }
});

check.addEventListener('click', async () => {
  const project = timeline;
  check.disabled = true;
  try {
    const { times, probes, findings } = await checkRecipe(project, canvas.width / canvas.height);
    if (project !== timeline) return;
    const rewind = findings.find((f) => f.code === 'seek_mismatch');
    const frozen = findings.find((f) => f.code === 'motion_static');
    const seekMessage = rewind
      ? 'Frame changed on rewind at ' + rewind.time + ' s.'
      : times.length + ' frames matched on rewind.';
    const motionMessage = frozen
      ? 'No movement detected from ' +
        frozen.from.toFixed(2) +
        ' to ' +
        frozen.to.toFixed(2) +
        ' s.'
      : probes.length
        ? 'Motion detected from ' +
          probes[0].from.toFixed(2) +
          ' to ' +
          probes[0].to.toFixed(2) +
          ' s.'
        : 'No moving interval to check.';
    report.textContent = seekMessage + ' ' + motionMessage;
  } catch {
    report.textContent =
      'Could not read the test frames. Try again in a browser with Canvas enabled.';
  } finally {
    check.disabled = false;
    if (project === timeline) report.hidden = false;
  }
});
download.addEventListener('click', () => {
  const link = document.createElement('a');
  if (current.film) {
    link.href = new URL(current.source, import.meta.url).href;
    link.download = current.source;
  } else {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(timeline, null, 2) + '\n'], { type: 'application/json' }),
    );
    link.href = url;
    link.download = current.id + (ease.parentElement.hidden ? '' : '-' + ease.value) + '.json';
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  link.click();
});
showExample();
new ResizeObserver(resize).observe(canvas);
