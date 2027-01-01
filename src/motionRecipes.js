import { validateTimeline } from './validation.js';

// The original motion studies use a five-second clock. Only numeric tracks
// travel with a project. The matching Canvas drawings live in examples/.
export const MOTION_RECIPES = Object.freeze([
  'shape-morph',
  'arc-travel',
  'particle-accent',
  'camera-discovery',
  'staggered-type',
  'layer-reveal',
  'product-state',
]);

export function createMotionRecipe(id, { duration = 5 } = {}) {
  if (!MOTION_RECIPES.includes(id)) throw new TypeError('Unknown motion recipe');
  if (!Number.isFinite(duration) || duration < 0.5 || duration > 120)
    throw new RangeError('Duration must be 0.5 to 120 seconds');
  const seconds = (t) => (t / 5) * duration;
  const tracks = [],
    camera = [];
  function track(layer, prop, ...pairs) {
    tracks.push({
      layer,
      prop,
      keys: pairs.map(([t, v, ease = 'outCubic']) => ({ t: seconds(t), v, ease })),
    });
  }
  const recipe = { id, duration };
  switch (id) {
    case 'shape-morph':
      track('polygon', 'reveal', [0.4, 0], [2.4, 1, 'linear']);
      break;
    case 'arc-travel':
      track('hero', 'x', [0.3, -0.35, 'linear'], [2.8, 0.3, 'inOutCubic'], [5, 0.3, 'hold']);
      track(
        'hero',
        'y',
        [0.3, 0.2, 'linear'],
        [1.55, -0.22, 'outCubic'],
        [2.8, 0.1, 'inCubic'],
        [5, 0.1, 'hold'],
      );
      track('hero', 'rotation', [0.3, -12, 'linear'], [2.8, 0, 'outBack'], [5, 0, 'hold']);
      break;
    case 'particle-accent':
      recipe.count = 48;
      recipe.seed = 31;
      track('particles', 'reveal', [0.5, 0], [2.5, 1, 'linear']);
      break;
    case 'camera-discovery':
      recipe.world = { width: 2, height: 1 };
      camera.push(
        { t: 0, x: 0.25, y: 0.5, zoom: 1, ease: 'linear' },
        { t: seconds(2.6), x: 0.75, y: 0.5, zoom: 1.15, ease: 'inOutCubic' },
        { t: duration, x: 0.75, y: 0.5, zoom: 1.15, ease: 'hold' },
      );
      break;
    case 'staggered-type':
      recipe.text = 'MILI';
      Array.from(recipe.text).forEach((_, i) => {
        const start = 0.25 + i * 0.12;
        track('glyph-' + i, 'opacity', [start, 0], [start + 0.8, 1, 'linear']);
      });
      break;
    case 'layer-reveal':
      track('hero', 'reveal', [0, 0], [1.2, 1], [5, 1, 'hold']);
      track('hero', 'y', [0, 0.12], [1.2, 0], [5, 0, 'hold']);
      break;
    case 'product-state':
      track('meter', 'reveal', [0.8, 0], [2.4, 1, 'linear']);
      break;
  }
  return { ...validateTimeline({ scenes: [{ tracks, camera }] }), recipe };
}
