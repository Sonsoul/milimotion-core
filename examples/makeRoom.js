// Make Room · Milimotion Motion Lab, September 2026 · MIT
// Render one frame in seconds on a 16:9 Canvas 2D context. No external assets.
export const duration = 12;
const LAV = '#B49CF3',
  INK = '#111111',
  LIME = '#DCF65C',
  CORAL = '#FF7A59';
function cl(x, a, b) {
  return x < a ? a : x > b ? b : x;
}
function pr(t, s, d) {
  return cl((t - s) / d, 0, 1);
}
function lp(a, b, p) {
  return a + (b - a) * p;
}
function eInQuad(p) {
  return p * p;
}
function eOutSine(p) {
  return Math.sin((p * Math.PI) / 2);
}
function eInOutSine(p) {
  return 0.5 - 0.5 * Math.cos(Math.PI * p);
}
function eOutCubic(p) {
  return 1 - Math.pow(1 - p, 3);
}
function eInCubic(p) {
  return p * p * p;
}
function eInOutCubic(p) {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}
function eOutQuart(p) {
  return 1 - Math.pow(1 - p, 4);
}
function eInOutQuart(p) {
  return p < 0.5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2;
}
function eOutBack(p, s) {
  const q = p - 1;
  return 1 + (s + 1) * q * q * q + s * q * q;
}
function hash(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
function hexRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function mix(a, b, p) {
  const A = hexRgb(a),
    B = hexRgb(b);
  return (
    'rgb(' +
    Math.round(lp(A[0], B[0], p)) +
    ',' +
    Math.round(lp(A[1], B[1], p)) +
    ',' +
    Math.round(lp(A[2], B[2], p)) +
    ')'
  );
}
function springRise(e) {
  if (e <= 0) return 0;
  const w = 17.89,
    z = 0.447,
    wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * e) * (Math.cos(wd * e) + ((z * w) / wd) * Math.sin(wd * e));
}
function splitOff(e) {
  if (e <= 0) return 0;
  if (e < 0.55) return 222 * eInOutCubic(e / 0.55);
  const k = e - 0.55;
  return 216 + 6 * Math.exp(-k * 7) * Math.cos(k * 16);
}
function breath(t) {
  return 0.5 - 0.5 * Math.cos((2 * Math.PI * (t - 5.15)) / 2);
}
function dotSize(t) {
  if (t < 0.3) return 64;
  if (t < 0.55) return 64 - 12 * eInQuad(pr(t, 0.3, 0.25));
  if (t < 0.95) return 52 + 72 * eOutBack(pr(t, 0.55, 0.4), 1.6);
  if (t < 1.1) return 124 - 12 * eOutSine(pr(t, 0.95, 0.15));
  if (t < 1.25) return 112;
  if (t < 2.05) return 112 + 48 * eOutCubic(pr(t, 1.25, 0.8));
  if (t < 4.3) return 160;
  if (t < 4.95) return 160 + 440 * eOutBack(pr(t, 4.3, 0.65), 1.3);
  if (t < 5.15) return 600 - 40 * eInOutSine(pr(t, 4.95, 0.2));
  if (t < 7.2) return 560 + 12 * breath(t);
  if (t < 7.45) return lp(560 + 12 * breath(7.2), 520, eInOutSine(pr(t, 7.2, 0.25)));
  return 520 - 296 * eInOutCubic(pr(t, 7.45, 1.15));
}
function dotState(t) {
  const d = dotSize(t);
  const x =
    960 +
    620 * eOutCubic(pr(t, 1.95, 0.8)) -
    240 * eOutCubic(pr(t, 4.3, 0.65)) +
    40 * eInOutCubic(pr(t, 7.45, 1.15));
  const y =
    540 -
    24 * eOutSine(pr(t, 3.7, 0.5)) +
    24 * eOutCubic(pr(t, 4.3, 0.65)) -
    10 * eInOutCubic(pr(t, 7.45, 1.15)) +
    10 * eOutBack(pr(t, 8.6, 0.25), 1.4);
  let sx = 1,
    sy = 1;
  const b1 = Math.sin(Math.PI * pr(t, 2.65, 0.3));
  sx *= 1 - 0.06 * b1;
  sy *= 1 + 0.03 * b1;
  const b2 = Math.sin(Math.PI * pr(t, 4.2, 0.2));
  sx *= 1 - 0.1 * b2;
  sy *= 1 + 0.04 * b2;
  const b3 = Math.sin(Math.PI * pr(t, 8.6, 0.25));
  sx *= 1 + 0.04 * b3;
  sy *= 1 - 0.04 * b3;
  return { x: x, y: y, d: d, sx: sx, sy: sy, col: mix(CORAL, LIME, pr(t, 4.3, 0.4)) };
}
const CORALS = [3 * 17 + 10, 3 * 17 + 12, 5 * 17 + 9, 5 * 17 + 11, 5 * 17 + 13];
const ADJ = { '1,0': 1, '2,0': 1, '3,1': 1, '3,2': 1, '1,3': 1, '2,3': 1, '0,2': 1 };
const FLIGHT = (function () {
  const top = [
    [1, 0],
    [2, 0],
    [3, 0],
    [3, 1],
    [4, 0],
    [4, 1],
    [4, 2],
  ];
  const bot = [
    [0, 2],
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 2],
    [3, 3],
    [4, 3],
  ];
  const arr = [];
  for (let j = 0; j < 7; j++) {
    arr.push({ c: 8 + j, r: 3, tc: top[j][0], tr: top[j][1] });
    arr.push({ c: 8 + j, r: 5, tc: bot[j][0], tr: bot[j][1] });
  }
  for (const a of arr) {
    const sx = a.c * 120,
      sy = a.r === 3 ? 120 : 960;
    const tx = 1200 + 120 * a.tc,
      ty = 360 + 120 * a.tr;
    a.dist = Math.hypot(tx - sx, ty - sy);
    a.mem = a.tc === 3 && a.tr === 1;
    a.special = a.tc === 4 && a.tr === 0;
  }
  arr.sort(function (p, q) {
    return p.dist - q.dist;
  });
  const map = {};
  arr.forEach(function (a, k) {
    a.k = k;
    map[a.r * 17 + a.c] = a;
  });
  return map;
})();
function tileBase(c, r, t, S) {
  let x = c * 120,
    y = 540 + (r - 4) * 120,
    rot = 0,
    sx = 1,
    sy = 1;
  const dx0 = x - 960,
    dy0 = y - 540,
    d0 = Math.hypot(dx0, dy0) || 1;
  const ux = dx0 / d0,
    uy = dy0 / d0;
  if (d0 < 121) {
    const pin = 4 * (1 - eInOutSine(pr(t, 0.7, 0.25)));
    const tr =
      t < 0.4
        ? 1.5 * Math.exp(-t * 5) * (1 - pr(t, 0.2, 0.15)) * Math.sin(2 * Math.PI * 14 * t)
        : 0;
    x += ux * (tr - pin);
    y += uy * (tr - pin);
  }
  if (d0 < 600 && t > 0.78) {
    const f = 1 - d0 / 600,
      s = springRise(t - 0.78),
      fd = 1 - eInOutCubic(pr(t, 1.25, 0.8));
    const disp = 14 * f * s * fd;
    x += ux * disp;
    y += uy * disp;
    const cmp = 0.08 * f * cl(s, 0, 1.2) * fd;
    sx -= cmp * Math.abs(ux);
    sy -= cmp * Math.abs(uy);
  }
  const ba = eInOutSine(pr(t, 2.75, 0.5)) * (1 - eInOutSine(pr(t, 4.2, 0.3)));
  const bw = 3 * Math.sin((2 * Math.PI * (t - 2.75)) / 2.4) * ba;
  if (r < 4) {
    y +=
      -splitOff(t - (1.25 + (3 - r) * 0.045)) -
      84 * eOutCubic(pr(t, 4.25, 0.6)) -
      460 * eInCubic(pr(t, 7.3 + r * 0.04, 0.55)) +
      bw;
  } else if (r > 4) {
    y +=
      splitOff(t - (1.25 + (r - 5) * 0.045)) +
      84 * eOutCubic(pr(t, 4.25, 0.6)) +
      460 * eInCubic(pr(t, 7.3 + (8 - r) * 0.04, 0.55)) -
      bw;
  } else {
    const st = 1.3 + Math.abs(c - 8) * 0.03;
    x += Math.sign(c - 8) * 1100 * eInCubic(pr(t, st, 0.45));
  }
  if (t > 4.25 && r !== 4) {
    const dx = x - S.cx,
      dy = y - S.cy;
    const d = Math.hypot(dx, dy) || 1;
    const R = S.R;
    const fo = cl(1 - (d - R) / 250, 0, 1);
    if (fo > 0) {
      const i = r * 17 + c;
      const push = 90 * fo + hash(i) * 24 * fo + 6 * S.br * fo - 10 * S.rl * fo;
      x += (dx / d) * push;
      y += (dy / d) * push;
      const prox = cl(1 - (d - R) / 300, 0, 1);
      let tr = Math.atan2(dy, dx) + Math.PI / 2;
      tr = tr - (Math.PI / 2) * Math.round(tr / (Math.PI / 2));
      const lim = (22 * Math.PI) / 180;
      tr = cl(tr, -lim, lim);
      rot = (tr + (hash(i + 57) - 0.5) * 0.16) * prox * (1 - 0.3 * S.rl);
    }
  }
  return { x: x, y: y, rot: rot, sx: sx, sy: sy };
}
function tileState(c, r, t, S) {
  const i = r * 17 + c;
  let cp = 0;
  const ci = CORALS.indexOf(i);
  if (ci >= 0) cp = pr(t, 4.5 + ci * 0.05, 0.1);
  const f = FLIGHT[i];
  if (f) {
    const ts = 7.45 + f.k * 0.035;
    if (t >= ts) {
      const b = tileBase(c, r, ts, S.lagAt(ts));
      const tx = 1200 + 120 * f.tc,
        ty = 360 + 120 * f.tr;
      const e = eInOutQuart(pr(t, ts, 0.7));
      const vx = tx - b.x,
        vy = ty - b.y,
        L = Math.hypot(vx, vy) || 1;
      const mx = (b.x + tx) / 2 + (-vy / L) * 120,
        my = (b.y + ty) / 2 + (vx / L) * 120;
      const u = 1 - e;
      let x = u * u * b.x + 2 * u * e * mx + e * e * tx,
        y = u * u * b.y + 2 * u * e * my + e * e * ty;
      const el = t - ts - 0.7;
      if (el > 0) {
        const o = 5 * Math.sin(el * 16) * Math.exp(-el * 9);
        x += (vx / L) * o;
        y += (vy / L) * o;
      }
      const rot = lp(b.rot, f.mem ? Math.PI / 4 : 0, e);
      let sc = f.mem ? lp(1, 0.85, e) : 1;
      if (ADJ[f.tc + ',' + f.tr]) sc *= 1 - 0.03 * Math.sin(Math.PI * pr(t, 8.6, 0.25));
      if (!f.special) cp *= 1 - pr(t, ts, 0.35);
      return { x: x, y: y, rot: rot, sx: lp(b.sx, sc, e), sy: lp(b.sy, sc, e), cp: cp };
    }
  }
  const b = tileBase(c, r, t, S);
  b.cp = cp;
  return b;
}
function rr(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function makeS(t) {
  const L = dotState(Math.max(0, t - 0.06));
  return {
    cx: L.x,
    cy: L.y,
    R: L.d / 2,
    br: t > 5.15 ? breath(Math.min(t, 7.2)) : 0,
    rl: eInOutSine(pr(t, 7.2, 0.25)),
  };
}
function drawTiles(ctx, t) {
  const S = makeS(t);
  S.lagAt = function (ts) {
    const s = makeS(ts);
    s.lagAt = S.lagAt;
    return s;
  };
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 17; c++) {
      if (r === 4 && c === 8) continue;
      const s = tileState(c, r, t, S);
      if (s.x < -130 || s.x > 2050 || s.y < -130 || s.y > 1210) continue;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.scale(s.sx, s.sy);
      ctx.fillStyle = s.cp > 0.001 ? mix(INK, CORAL, s.cp) : INK;
      ctx.beginPath();
      rr(ctx, -52, -52, 104, 104, 10);
      ctx.fill();
      ctx.restore();
    }
  }
}
function drawDot(ctx, t) {
  const d = dotState(t);
  ctx.save();
  ctx.fillStyle = d.col;
  ctx.beginPath();
  ctx.ellipse(d.x, d.y, (d.d / 2) * d.sx, (d.d / 2) * d.sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawCopy1(ctx, t) {
  if (t < 2.05 || t >= 4.7) return;
  const size = 168,
    base = 600;
  ctx.save();
  ctx.font = '700 ' + size + 'px Inter, "Helvetica Neue", Arial, sans-serif';
  ctx.letterSpacing = -0.045 * size + 'px';
  ctx.fillStyle = INK;
  ctx.textBaseline = 'alphabetic';
  ctx.beginPath();
  ctx.rect(100, base - size * 1.05, 1300, size * 1.35);
  ctx.clip();
  const wm = ctx.measureText('make ').width;
  const words = [
    ['make', 0, 2.05, 4.2],
    ['room.', wm, 2.17, 4.26],
  ];
  const H = size * 1.1;
  for (const w of words) {
    const oy = H * (1 - eOutQuart(pr(t, w[2], 0.55))) - H * eInCubic(pr(t, w[3], 0.35));
    ctx.fillText(w[0], 160 + w[1], base + oy);
  }
  ctx.restore();
}
function drawCopy2(ctx, t) {
  if (t < 4.55 || t >= 7.95) return;
  const size = 132;
  const lines = [
    ['for what\u2019s', 500, 4.55, 7.4],
    ['next.', 622, 4.67, 7.45],
  ];
  for (const l of lines) {
    ctx.save();
    ctx.font = '700 ' + size + 'px Inter, "Helvetica Neue", Arial, sans-serif';
    ctx.letterSpacing = -0.04 * size + 'px';
    ctx.fillStyle = INK;
    ctx.textBaseline = 'alphabetic';
    ctx.beginPath();
    ctx.rect(120, l[1] - size * 1.05, 1180, size * 1.35);
    ctx.clip();
    const ex = eInCubic(pr(t, l[3], 0.4));
    const oy = size * 1.1 * (1 - eOutQuart(pr(t, l[2], 0.6)));
    ctx.globalAlpha = 1 - ex;
    ctx.fillText(l[0], 160 - 320 * ex, l[1] + oy);
    ctx.restore();
  }
}
function drawWordmark(ctx, t) {
  if (t < 9.2) return;
  const word = 'milimotion';
  const base = 600;
  ctx.save();
  let size = 160;
  ctx.font = '700 ' + size + 'px Inter, "Helvetica Neue", Arial, sans-serif';
  ctx.letterSpacing = -0.045 * size + 'px';
  let w = ctx.measureText(word + '.').width;
  if (w > 930) {
    size = (size * 930) / w;
    ctx.font = '700 ' + size + 'px Inter, "Helvetica Neue", Arial, sans-serif';
    ctx.letterSpacing = -0.045 * size + 'px';
  }
  ctx.fillStyle = INK;
  ctx.textBaseline = 'alphabetic';
  ctx.beginPath();
  ctx.rect(100, base - size * 1.3, 1000, size * 1.6);
  ctx.clip();
  const H = size * 1.15;
  for (let i = 0; i < word.length; i++) {
    const x = 160 + ctx.measureText(word.slice(0, i)).width;
    const oy = H * (1 - eOutQuart(pr(t, 9.2 + i * 0.035, 0.5)));
    ctx.fillText(word[i], x, base + oy);
  }
  const px = 160 + ctx.measureText(word).width;
  const p = pr(t, 9.6, 0.5);
  const poy = p < 0.7 ? lp(H, -6, eOutQuart(p / 0.7)) : lp(-6, 0, eInOutSine((p - 0.7) / 0.3));
  ctx.fillText('.', px, base + poy);
  ctx.restore();
}
export function drawFrame(ctx, t, width = ctx.canvas.width, height = ctx.canvas.height) {
  t = cl(t, 0, 12);
  ctx.save();
  ctx.scale(width / 1920, height / 1080);
  ctx.fillStyle = LAV;
  ctx.fillRect(0, 0, 1920, 1080);
  if (t < 7.45) {
    drawTiles(ctx, t);
    drawDot(ctx, t);
  } else {
    drawDot(ctx, t);
    drawTiles(ctx, t);
  }
  drawCopy1(ctx, t);
  drawCopy2(ctx, t);
  drawWordmark(ctx, t);
  ctx.restore();
}
