import { EASINGS } from './timelinePlayer.js';
import { validateTimeline } from './validation.js';

export const TEXT_PRESETS = Object.freeze(['ink', 'lift', 'typewriter']);

// The ink study ran for five seconds. Scale its camera, ink and impact cues
// together so a duration change never separates the dot from its landing.
const inkCamera = [
  [0, 0.21, 2.4, 'linear'],
  [0.8, 0.32, 1.8, 'linear'],
  [1.6, 0.5, 1.3, 'linear'],
  [2.8, 0.5, 1, 'outCubic'],
  [5, 0.5, 1, 'hold'],
];

function accentIndex(glyphs) {
  // In MILIMOTION the coral dot lands on the final I.
  const stem = glyphs.findLastIndex((c) => /^[iIı]$/u.test(c));
  return stem >= 0 ? stem : glyphs.findLastIndex((c) => c.trim());
}

function addInk(glyphs, track, ease) {
  const accent = accentIndex(glyphs);
  glyphs.forEach((_, i) => {
    const start = 0.04 + (1.78 * i) / Math.max(1, glyphs.length - 1);
    track(i, 'opacity', [
      [start, 0],
      [start + 0.5, 1, 'inOutCubic'],
    ]);
    track(i, 'reveal', [
      [start + 0.58, 0],
      [start + 1.03, 1, ease],
    ]);
  });
  track(accent, 'scaleY', [
    [3.4, 1],
    [3.46, 0.96, 'outCubic'],
    [3.6, 1, 'spring'],
    [3.72, 1],
    [3.76, 0.988, 'outCubic'],
    [3.88, 1, 'spring'],
  ]);
  track('dot', 'opacity', [
    [0, 0],
    [3, 1, 'hold'],
  ]);
  track('dot', 'y', [
    [3, -0.65],
    [3.4, 0, 'inCubic'],
    [3.48, 0],
    [3.58, -0.035, 'outCubic'],
    [3.72, 0, 'inCubic'],
  ]);
  track('dot', 'scaleX', [
    [3, 1],
    [3.399, 0.94, 'inCubic'],
    [3.43, 1.35, 'outCubic'],
    [3.48, 1, 'inOutCubic'],
    [3.72, 1],
    [3.75, 1.1, 'outCubic'],
    [3.9, 1, 'inOutCubic'],
  ]);
  track('dot', 'scaleY', [
    [3, 1],
    [3.399, 1.12, 'inCubic'],
    [3.43, 0.7, 'outCubic'],
    [3.48, 1, 'inOutCubic'],
    [3.72, 1],
    [3.75, 0.92, 'outCubic'],
    [3.9, 1, 'inOutCubic'],
  ]);
  return accent;
}

function addLift(glyphs, track, ease) {
  glyphs.forEach((_, i) => {
    const start = 0.08 + (1.5 * i) / Math.max(1, glyphs.length - 1);
    track(i, 'y', [
      [start, 1.12],
      [start + 0.88, 0, ease],
    ]);
    track(i, 'rotation', [
      [start, 12],
      [start + 0.88, 0, ease],
    ]);
    track(i, 'opacity', [
      [start, 0],
      [start + 0.37, 1, 'outCubic'],
    ]);
  });
}

function addTypewriter(glyphs, track) {
  // The pause follows the punctuation. Keep arrival instants strictly increasing.
  const weights = glyphs.map(
    (c, i) => 1 + (/[.,!?:;…]/u.test(glyphs[i - 1]) ? 2.2 : 0) + (c === ' ' ? 0.25 : 0),
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let elapsed = 0;
  glyphs.forEach((_, i) => {
    elapsed += weights[i];
    const t = 0.12 + (3.1 * (elapsed - 1)) / Math.max(1, total - 1);
    track(i, 'opacity', [
      [0, 0],
      [t, 1, 'hold'],
    ]);
  });
  track('cursor', 'opacity', [
    [0, 1],
    [3.55, 0, 'hold'],
    [3.88, 1, 'hold'],
    [4.21, 0, 'hold'],
    [4.54, 1, 'hold'],
    [4.87, 0, 'hold'],
  ]);
}

/**
 * Build a single-scene text timeline. Pass the result straight to timelinePlayer.
 * Keep the typography field alongside the tracks for layout and text content.
 */
export function createTextAnimation(
  text,
  { preset = 'ink', duration = 5, ease = 'outCubic' } = {},
) {
  if (
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 2048 ||
    /[\u0000-\u001f\u007f\u2028\u2029]/u.test(text)
  ) {
    throw new TypeError('Expected one non-empty line of text');
  }
  if (!TEXT_PRESETS.includes(preset)) throw new TypeError('Unknown text preset');
  if (!EASINGS.includes(ease)) throw new TypeError('Unknown easing');
  if (!Number.isFinite(duration) || duration < 0.5 || duration > 120)
    throw new RangeError('Duration must be 0.5 to 120 seconds');
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const glyphs = Array.from(segmenter.segment(text), (part) => part.segment);
  if (glyphs.length > 64) throw new RangeError('Text exceeds 64 graphemes');
  const toTime = (t) => (t * duration) / 5;
  const tracks = [];
  function track(id, prop, keys) {
    tracks.push({
      layer: typeof id === 'number' ? 'glyph-' + id : id,
      prop,
      keys: keys.map(([t, v, curve = 'linear']) => ({ t: toTime(t), v, ease: curve })),
    });
  }
  let camera = [],
    accent = null;
  if (preset === 'ink') {
    camera = inkCamera.map(([t, x, zoom, ease]) => ({ t: toTime(t), x, y: 0.5, zoom, ease }));
    accent = addInk(glyphs, track, ease);
  } else if (preset === 'lift') {
    addLift(glyphs, track, ease);
  } else {
    addTypewriter(glyphs, track);
  }
  const timeline = validateTimeline({ scenes: [{ camera, tracks }] });
  return { ...timeline, typography: { version: 1, preset, duration, text, glyphs, accent } };
}
