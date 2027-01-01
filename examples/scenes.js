import { validateTimeline } from '../src/index.js';

export const duration = 6;

// Each row is a layer, a property and four values two seconds apart.
// The final key returns to the initial pose, including full revolutions.
const scores = {
  Orbit: [
    ['rings', 'rotation', -53, 7, 67, 127],
    ['rings', 'scaleY', 1.8, 1, 0.55, 1.8],
    ['sun', 'rotation', -160, -40, 80, 200],
    ['moon', 'rotation', 255, 135, 15, -105],
  ],
  Ripple: [
    ['rings', 'x', -0.19, 0.16, 0, -0.19],
    ['rings', 'scaleX', 0.52, 1, 0.7, 0.52],
    ['dot', 'rotation', -45, 75, 195, 315],
  ],
  Wave: [
    ['bars', 'rotation', 0, 120, 240, 360],
    ['bars', 'scaleY', 0.5, 0.95, 0.7, 0.5],
    ['dot', 'x', -0.35, 0, 0.35, -0.35],
  ],
};

export function sceneTimeline(name, ease) {
  const tracks = scores[name].map(([layer, prop, ...values]) => ({
    layer,
    prop,
    keys: values.map((v, i) => ({ t: i * 2, v, ease: i ? ease : 'linear' })),
  }));
  return validateTimeline({ scenes: [{ camera: [], tracks }] });
}

// The renderer interprets normalized offsets and degrees at the edge of the app.
// Seeking uses only the sampled values. Previous frames never affect a drawing.
export function drawScene(ctx, name, player, time) {
  const { width: w, height: h } = ctx.canvas;
  const unit = Math.min(h, w);
  const state = (id) => player.motionAt(0, id, time);
  const angle = (degrees) => (degrees * Math.PI) / 180;
  const ink = '#0a0a08',
    red = '#ff4e00';
  function disc(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function orbit(a, dist, r, color) {
    disc(Math.cos(angle(a)) * dist, Math.sin(angle(a)) * dist, r, color);
  }
  ctx.fillStyle = { Orbit: '#fff4b5', Ripple: '#d6d0ff', Wave: '#c0e5fc' }[name];
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(unit, unit);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.00255;
  if (name === 'Orbit') {
    const rings = state('rings');
    for (let i = 0; i < 15; i++) {
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        0.486,
        0.097 * rings.scaleY,
        angle(rings.rotation + 12 * i),
        0,
        2 * Math.PI,
      );
      ctx.stroke();
    }
    orbit(state('sun').rotation, 0.335, 0.105, red);
    orbit(state('moon').rotation, 0.478, 0.019, ink);
  } else if (name === 'Ripple') {
    const rings = state('rings');
    const offset = ((rings.x * w) / unit) * 0.8;
    for (let i = 1; i <= 26; i++) {
      const t = i / 26;
      ctx.beginPath();
      ctx.ellipse(offset * (1 - t), 0, 0.46 * t * rings.scaleX, 0.46 * t, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
    orbit(state('dot').rotation, 0.34, 0.075, ink);
    disc(offset, 0, 0.043, red);
  } else {
    const bars = state('bars');
    ctx.fillStyle = ink;
    for (let i = -18; i <= 18; i++) {
      const t = i / 18;
      const y = Math.sin(t * 5 + angle(bars.rotation)) * 0.24 * bars.scaleY;
      const height = 0.08 + 0.35 * Math.cos(t * 1.5);
      ctx.fillRect(((t * w) / unit) * 0.43 - 0.005, y - height / 2, 0.01, height);
    }
    disc((state('dot').x * w) / unit, -0.14, 0.07, red);
  }
  ctx.restore();
}
