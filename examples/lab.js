import { createMotionTools, reviewFrames, timelinePlayer, worldView } from '../src/index.js';

const { smooth, burst, morphPoints, spring } = createMotionTools();
const ink = '#13121a',
  orange = '#ff510c',
  lime = '#e0fb50',
  lilac = '#b5a3ff',
  paper = '#fff5df';
const tau = Math.PI * 2;

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}

function star(ctx, x, y, r, color, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(-r, -r * 0.122, 2 * r, 0.244 * r);
    ctx.rotate(tau / 12);
  }
  ctx.restore();
}

function morph(ctx, player, t) {
  const p = smooth(player.motionAt(0, 'polygon', t).reveal);
  const square = [
    { x: -0.32, y: -0.32 },
    { x: 0.32, y: -0.32 },
    { x: 0.32, y: 0.32 },
    { x: -0.32, y: 0.32 },
  ];
  const diamond = [
    { x: 0, y: -0.46 },
    { x: 0.46, y: 0 },
    { x: 0, y: 0.46 },
    { x: -0.46, y: 0 },
  ];
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.004;
  const points = morphPoints(square, diamond, p);
  for (let i = 0; i < 23; i++) {
    const u = i / 22;
    ctx.save();
    ctx.rotate(u * (0.34 + p * 1.3));
    ctx.beginPath();
    for (const [n, v] of points.entries()) {
      const s = 1 - u * 0.75;
      if (n) ctx.lineTo(v.x * s, v.y * s);
      else ctx.moveTo(v.x * s, v.y * s);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  disc(ctx, 0, 0, 0.082, orange);
}

function arcTravel(ctx, player, t, aspect, recipe) {
  const pose = (at) => player.motionAt(0, 'hero', at);
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const { x, y } = pose(recipe.duration * (0.06 + (0.5 * i) / 120));
    ctx.lineTo(x * aspect, y);
  }
  ctx.lineWidth = 0.004;
  ctx.strokeStyle = ink;
  ctx.setLineDash([0.008, 0.015]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const at of [0, recipe.duration]) {
    const { x, y } = pose(at);
    disc(ctx, x * aspect, y, 0.025, ink);
    disc(ctx, x * aspect, y, 0.012, paper);
  }
  const ball = pose(t);
  ctx.translate(ball.x * aspect, ball.y);
  ctx.rotate((ball.rotation * Math.PI) / 180 + ball.x * 7);
  disc(ctx, 0, 0, 0.118, orange);
  ctx.lineWidth = 0.006;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.032 * i, 0.117, 0, 0, tau);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 0.118, 0, tau);
  ctx.stroke();
}

function particles(ctx, player, t, aspect, recipe) {
  const p = player.motionAt(0, 'particles', t).reveal;
  const palette = [paper, lime, orange, lilac, '#81cfff'];
  const travel = 1 - (1 - p) ** 2;
  const dots = burst(recipe.count, recipe.seed, travel, 0, 1);
  for (const [i, dot] of dots.entries()) {
    const x = dot.x * Math.min(aspect * 1.67, 3.7),
      y = 1.65 * (dot.y - 0.09 * travel);
    const color = palette[i % palette.length];
    const radius = dot.r * 5 * (1 - 0.45 * p);
    ctx.globalAlpha = 1 - p ** 2;
    if (i % 4 === 0) star(ctx, x, y, 1.6 * radius, color, p * tau + i);
    else disc(ctx, x, y, radius, color);
  }
  ctx.globalAlpha = 1;
  star(ctx, 0, 0, 0.063 + 0.086 * spring(p * 2), lime, p * 1.2);
}

function camera(ctx, player, t, recipe) {
  const { width: w, height: h } = ctx.canvas;
  const view = worldView(recipe, w, h, player.cameraAt(0, t));
  ctx.translate(view.left, view.top);
  ctx.scale(view.zoom, view.zoom);
  const W = view.width,
    H = view.height;
  disc(ctx, W * 0.69, H * 0.34, H * 0.217, orange);
  // Each ridge occupies the full world, including the part outside the viewport.
  const ridge = (color, y, amp, phase) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i <= 180; i++) {
      const x = i / 180;
      const wave = Math.sin(x * 14 + phase) + 0.46 * Math.cos(x * 21 + phase * 2);
      ctx.lineTo(x * W, H * (y + amp * wave));
    }
    ctx.lineTo(W, H);
    ctx.fill();
  };
  ridge('#f6b3ce', 0.52, 0.113, 0);
  ridge('#9373ed', 0.64, 0.128, 2.6);
  ridge('#482c8c', 0.77, 0.082, 0.7);
  for (let i = 0; i < 26; i++) {
    const x = W * (0.014 + 0.039 * i);
    const y = H * (0.66 + 0.125 * Math.cos(i * 1.46));
    const size = H * (0.053 + 0.032 * Math.sin(i * 5));
    ctx.fillStyle = ink;
    ctx.fillRect(x - H * 0.004, y, H * 0.008, H - y);
    ctx.beginPath();
    ctx.ellipse(x, y, size * 0.38, size, 0, 0, tau);
    ctx.fill();
  }
  ridge(ink, 0.84, 0.065, 2);
}

function title(ctx, text, aspect, limit) {
  ctx.font = '900 100px "Helvetica Neue", Arial, sans-serif';
  const s = Math.min(limit / 100, (aspect * 0.81) / ctx.measureText(text).width);
  ctx.scale(s, s);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;
}

function stagger(ctx, player, t, aspect, recipe) {
  const letters = Array.from(recipe.text);
  title(ctx, recipe.text, aspect, 0.49);
  const widths = letters.map((c) => ctx.measureText(c).width);
  let x = -widths.reduce((a, b) => a + b, 0) / 2;
  for (const [i, c] of letters.entries()) {
    const p = player.motionAt(0, 'glyph-' + i, t).opacity;
    ctx.globalAlpha = p;
    ctx.fillStyle = ink;
    const y = 39 + 36 * (1 - smooth(p));
    ctx.fillText(c, x, y);
    if (c === 'I') disc(ctx, x + widths[i] / 2, y - 85, 9.7, i === 1 ? paper : lime);
    x += widths[i];
  }
}

function reveal(ctx, player, t, aspect) {
  const hero = player.motionAt(0, 'hero', t);
  const width = Math.min(aspect * 0.88, 1.9),
    x = -width / 2;
  ctx.translate(0, hero.y);
  ctx.beginPath();
  ctx.rect(x, -0.32, width * hero.reveal, 0.64);
  ctx.clip();
  ctx.fillStyle = ink;
  ctx.fillRect(x, -0.32, width, 0.64);
  const text = 'Reveal';
  star(ctx, x + width * 0.149, 0, width * 0.095, lime, (hero.reveal * tau) / 3);
  ctx.translate(x + 0.278 * width, 0);
  title(ctx, text, width * 0.84, 0.44);
  ctx.fillStyle = paper;
  ctx.fillText(text, 0, 35);
}

function product(ctx, player, t, aspect) {
  const p = player.motionAt(0, 'meter', t).reveal;
  const width = Math.min(1.6, aspect * 0.8);
  ctx.scale(width / 1000, width / 1000);
  ctx.font = 'bold 78px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = paper;
  ctx.fillText(p === 0 ? 'Choose file' : p < 1 ? 'Processing' : 'Ready', -500, -40);
  ctx.textAlign = 'right';
  ctx.fillStyle = lime;
  ctx.fillText(Math.round(p * 100) + '%', 500, -40);
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i < 36 * p ? lime : '#3b3848';
    ctx.fillRect((i * 1000) / 36 - 500, 25, 22, 103);
  }
}

const drawings = {
  'shape-morph': [lime, morph],
  'arc-travel': ['#a1d7ff', arcTravel],
  'particle-accent': [ink, particles],
  'camera-discovery': [paper, camera],
  'staggered-type': [orange, stagger],
  'layer-reveal': [lilac, reveal],
  'product-state': [ink, product],
};

export function drawRecipe(ctx, project, player, time) {
  const { width: w, height: h } = ctx.canvas;
  const { recipe } = project;
  const [background, draw] = drawings[recipe.id];
  ctx.save();
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, w, h);
  if (draw === camera) camera(ctx, player, time, recipe);
  else {
    ctx.translate(w / 2, h / 2);
    ctx.scale(h, h);
    draw(ctx, player, time, w / h, recipe);
  }
  ctx.restore();
}

// Use a separate, low-resolution canvas. The visible playhead never moves.
export function checkRecipe(project, aspect) {
  const surface = document.createElement('canvas');
  surface.height = 144;
  surface.width = Math.round(surface.height * aspect);
  const ctx = surface.getContext('2d', { willReadFrequently: true });
  const player = timelinePlayer(project);
  const animation = { scenes: [{ duration: project.recipe.duration }], timeline: project };
  return reviewFrames(animation, (t) => {
    drawRecipe(ctx, project, player, t);
    return ctx.getImageData(0, 0, surface.width, surface.height).data;
  });
}
