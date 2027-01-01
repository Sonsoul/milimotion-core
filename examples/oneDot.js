// One Dot · Milimotion Motion Lab, September 2026 · MIT
// Render one frame in seconds on a 16:9 Canvas 2D context. No external assets.
export const duration = 12;
const BG = '#F6F2EA',
  INK = '#121212',
  LAV = '#B3A1F2',
  YEL = '#DDF55A';
const DOTLESS = String.fromCharCode(305);
function cl(x, a, b) {
  if (a === undefined) a = 0;
  if (b === undefined) b = 1;
  return x < a ? a : x > b ? b : x;
}
function lerp(a, b, p) {
  return a + (b - a) * p;
}
function prog(t, s, d) {
  return cl((t - s) / d);
}
function sm(p) {
  p = cl(p);
  return p * p * (3 - 2 * p);
}
function lin(p) {
  return p;
}
function eInQ(p) {
  return p * p;
}
function eIn3(p) {
  return p * p * p;
}
function eOut3(p) {
  return 1 - Math.pow(1 - p, 3);
}
function eIO3(p) {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}
function expoOut(p) {
  return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
}
function expoIO(p) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return p < 0.5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2;
}
function backOut(p, s) {
  const q = p - 1;
  return 1 + (s + 1) * q * q * q + s * q * q;
}
function hexRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function mixCol(a, b, p) {
  p = cl(p);
  if (p <= 0) return a;
  if (p >= 1) return b;
  const A = hexRgb(a),
    B = hexRgb(b);
  return (
    'rgb(' +
    Math.round(lerp(A[0], B[0], p)) +
    ',' +
    Math.round(lerp(A[1], B[1], p)) +
    ',' +
    Math.round(lerp(A[2], B[2], p)) +
    ')'
  );
}
function cubicBez(x1, y1, x2, y2) {
  const bx = function (s) {
    return 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s;
  };
  const by = function (s) {
    return 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  };
  return function (x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (bx(m) < x) lo = m;
      else hi = m;
    }
    return by((lo + hi) / 2);
  };
}
const launchE = cubicBez(0.7, 0, 0.2, 1);
const floodE = cubicBez(0.16, 1, 0.3, 1);
const backE = cubicBez(0.34, 1.56, 0.64, 1);
function spd(q) {
  const e = 0.003;
  const a = Math.max(0, q - e),
    b = Math.min(1, q + e);
  return (launchE(b) - launchE(a)) / (b - a);
}
function launchMax() {
  let m = 0;
  for (let i = 0; i <= 60; i++) {
    m = Math.max(m, spd(i / 60));
  }
  return m;
}
function hyp(v) {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1]);
}
function arcPos(p, o) {
  return [lerp(o.sx, o.tx, o.ex(p)), lerp(o.sy, o.ty, p) - 4 * o.H * p * (1 - p)];
}
function arcVel(p, o) {
  const e = 0.004;
  const a = Math.max(0, p - e),
    b = Math.min(1, p + e);
  const A = arcPos(a, o),
    B = arcPos(b, o);
  return [(B[0] - A[0]) / (b - a), (B[1] - A[1]) / (b - a)];
}
function layout(ctx, text, size, track, weight, extra) {
  ctx.font = (weight || 700) + ' ' + size + 'px Inter, "Helvetica Neue", Arial, sans-serif';
  const tr = track * size;
  const chars = [];
  let acc = 0;
  for (let i = 0; i < text.length; i++) {
    if (extra && extra[i]) acc += extra[i];
    chars.push({
      ch: text[i],
      x: ctx.measureText(text.slice(0, i)).width + i * tr + acc,
      w: ctx.measureText(text[i]).width,
    });
  }
  return {
    chars: chars,
    tr: tr,
    width: ctx.measureText(text).width + (text.length - 1) * tr + acc,
  };
}
function glyph(ctx, ch, x, y, size, col) {
  if (ch === ' ') return;
  ctx.fillStyle = col;
  ctx.fillText(ch, x, y);
  ctx.strokeStyle = col;
  ctx.lineWidth = size * 0.022;
  ctx.lineJoin = 'round';
  ctx.strokeText(ch, x, y);
}
function drawDot(ctx, d) {
  if (!d || d.a <= 0.2 || d.c <= 0.2) return;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.rot || 0);
  ctx.beginPath();
  ctx.ellipse(0, 0, d.a / 2, d.c / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = d.col;
  ctx.fill();
  ctx.restore();
}
function blobPath(ctx, cx, cy, w, h) {
  ctx.beginPath();
  if (w >= h) {
    const r = h / 2,
      s = (w - h) / 2;
    ctx.moveTo(cx - s, cy - r);
    ctx.lineTo(cx + s, cy - r);
    ctx.arc(cx + s, cy, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(cx - s, cy + r);
    ctx.arc(cx - s, cy, r, Math.PI / 2, Math.PI * 1.5);
  } else {
    ctx.ellipse(cx, cy, Math.max(0.01, w / 2), Math.max(0.01, h / 2), 0, 0, Math.PI * 2);
  }
  ctx.closePath();
}

/* ---------- scene 1 ---------- */
function s1Layout(ctx) {
  const L = layout(ctx, 'a small idea', 150, -0.035);
  const x0 = 260,
    base = 600;
  const endX = x0 + L.width;
  ctx.font = '700 150px Inter, "Helvetica Neue", Arial, sans-serif';
  const pw = ctx.measureText('.').width;
  return { L: L, x0: x0, base: base, endX: endX, P: { x: endX + L.tr + pw / 2 + 2, y: base - 15 } };
}
function dotS1(t, P) {
  const X0 = 960,
    Y0 = 540;
  if (t < 0.4) return null;
  if (t < 0.9) {
    const s = Math.max(0, backE(prog(t, 0.4, 0.5)));
    return { x: X0, y: Y0, a: 30 * s, c: 30 * s, rot: 0, col: INK };
  }
  if (t < 1.15) {
    const p = eInQ(prog(t, 0.9, 0.25));
    const w = lerp(30, 38, p),
      h = lerp(30, 22, p);
    return { x: X0, y: Y0 + (30 - h) / 2, a: w, c: h, rot: 0, col: INK };
  }
  if (t < 1.75) {
    const p = prog(t, 1.15, 0.6);
    const o = { sx: X0, sy: Y0, tx: P.x, ty: P.y, H: 130, ex: eIO3 };
    const pos = arcPos(p, o),
      v = arcVel(p, o);
    let vm = 1;
    for (let i = 0; i <= 20; i++) {
      vm = Math.max(vm, hyp(arcVel(i / 20, o)));
    }
    const vn = hyp(v) / vm;
    const s = 1 + 0.25 * vn;
    const k = sm(prog(t, 1.15, 0.07));
    const along = lerp(22, 30 * s, k),
      across = lerp(38, 30 / s, k);
    return {
      x: pos[0],
      y: pos[1] + lerp(4, 0, k),
      a: along,
      c: across,
      rot: Math.atan2(v[1], v[0]),
      col: INK,
    };
  }
  const q = t - 1.75;
  let d;
  if (q < 0.06) d = eOut3(q / 0.06);
  else d = Math.exp(-12 * (q - 0.06)) * Math.cos((2 * Math.PI * (q - 0.06)) / 0.3);
  const w0 = 30 + 10 * d,
    h0 = 30 - 10 * d;
  let sc = 1,
    col = INK;
  if (t > 2.4 && t < 2.8) sc = 1 + 0.02 * (1 - Math.cos((2 * Math.PI * (t - 2.4)) / 0.4));
  if (t >= 2.8) sc = lerp(1, 0.8, eIn3(prog(t, 2.8, 0.3)));
  if (t >= 3.1) {
    col = mixCol(INK, YEL, prog(t, 3.1, 0.12));
    sc = lerp(24, 60, eInQ(prog(t, 3.1, 0.3))) / 30;
  }
  return { x: P.x, y: P.y + (30 - h0) / 2, a: w0 * sc, c: h0 * sc, rot: 0, col: col };
}
function scene1(ctx, t) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, 1920, 1080);
  const S = s1Layout(ctx);
  if (t >= 1.8) {
    ctx.save();
    const left = lerp(S.endX, 240, expoOut(prog(t, 1.8, 0.6)));
    const right = S.endX + 6;
    ctx.beginPath();
    ctx.rect(left, S.base - 220, right - left, 226);
    ctx.clip();
    ctx.font = '700 150px Inter, "Helvetica Neue", Arial, sans-serif';
    const n = S.L.chars.length;
    for (let i = 0; i < n; i++) {
      const c = S.L.chars[i];
      if (c.ch === ' ') continue;
      const rise = 18 * (1 - expoOut(prog(t, 1.8 + (n - 1 - i) * 0.015, 0.5)));
      const drop = 140 * eIn3(prog(t, 2.8 + i * 0.02, 0.3));
      glyph(ctx, c.ch, S.x0 + c.x, S.base + rise + drop, 150, INK);
    }
    ctx.restore();
  }
  drawDot(ctx, dotS1(t, S.P));
}

/* ---------- scene 2 ---------- */
const HX = 960,
  HY = 420,
  HD = 560;
const TXT2 = 'give it a push';
function s2Layout(ctx) {
  const L = layout(ctx, TXT2, 150, -0.035);
  ctx.font = '700 150px Inter, "Helvetica Neue", Arial, sans-serif';
  const pw = ctx.measureText('.').width;
  const total = L.width + L.tr + pw;
  const x0 = 960 - total / 2;
  const base = 880;
  return { L: L, x0: x0, base: base, PD: { x: x0 + L.width + L.tr + pw / 2 + 2, y: base - 15 } };
}
function wordIdx(i) {
  let n = 0;
  for (let k = 0; k < i; k++) {
    if (TXT2[k] === ' ') n++;
  }
  return n;
}
function drawType2(ctx, t, S) {
  if (t < 4.3 || t > 7.3) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, S.base - 175, 1920, 223);
  ctx.clip();
  ctx.font = '700 150px Inter, "Helvetica Neue", Arial, sans-serif';
  let lastOff = 0;
  for (let i = 0; i < S.L.chars.length; i++) {
    const c = S.L.chars[i];
    const wi = wordIdx(i);
    const inn = 200 * (1 - expoOut(prog(t, 4.3 + wi * 0.07, 0.55)));
    const out = 240 * eIn3(prog(t, 6.7 + wi * 0.04, 0.3));
    lastOff = inn + out;
    glyph(ctx, c.ch, S.x0 + c.x, S.base + inn + out, 150, INK);
  }
  if (t >= 4.95) {
    const s = Math.max(0, backOut(prog(t, 4.95, 0.3), 1.9));
    const r = 15 * s;
    if (r > 0.2) {
      ctx.beginPath();
      ctx.arc(S.PD.x, S.PD.y + lastOff, r, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  }
  ctx.restore();
}
function launchState(q, lm) {
  const c = lerp(HX + 40, 560, launchE(q));
  const env = spd(q) / lm;
  const envT = spd(Math.max(0, q - 0.15)) / lm;
  const m = eIO3(q);
  const bw = lerp(HD * 0.9, 440, m),
    bh = lerp(HD * 1.1, 440, m);
  const L = c - bw / 2 - 340 * env,
    R = c + bw / 2 + 270 * envT;
  const h = lerp(bh, 400, Math.min(1, Math.max(env, envT)));
  return { L: L, R: R, h: h };
}
function discS2(t, P1, lm) {
  if (t < 3.45) return { cx: P1.x, cy: P1.y, w: 60, h: 60, col: YEL };
  if (t < 5.8) {
    const p = expoOut(prog(t, 3.45, 0.7));
    const cx = lerp(P1.x, HX, p),
      cy = lerp(P1.y, HY, p);
    let D = lerp(60, HD, p);
    const b = prog(t, 3.8, 0.5);
    D += 30 * Math.pow(Math.sin(Math.PI * b), 2);
    if (t > 5.0) D *= 1 + 0.01 * (1 - Math.cos((2 * Math.PI * (t - 5)) / 0.8));
    return { cx: cx, cy: cy, w: D, h: D, col: YEL };
  }
  if (t < 6.1) {
    const a = eIO3(prog(t, 5.8, 0.3));
    return { cx: HX + 40 * a, cy: HY, w: HD * lerp(1, 0.9, a), h: HD * lerp(1, 1.1, a), col: YEL };
  }
  const cyL = lerp(HY, 540, eIO3(prog(t, 6.3, 0.8)));
  if (t < 6.7) {
    const s = launchState(prog(t, 6.1, 0.6), lm);
    return { cx: (s.L + s.R) / 2, cy: cyL, w: s.R - s.L, h: s.h, col: YEL };
  }
  if (t < 7.2) {
    const s = launchState(1, lm);
    const k = expoOut(prog(t, 6.7, 0.5));
    const L = lerp(s.L, 450, k),
      R = lerp(s.R, 670, k),
      h = lerp(s.h, 220, k);
    return { cx: (L + R) / 2, cy: cyL, w: R - L, h: h, col: YEL };
  }
  if (t < 7.5) {
    const p = prog(t, 7.2, 0.3);
    const D = lerp(220, 30, eIO3(p));
    return { cx: 560, cy: 540, w: D, h: D, col: mixCol(YEL, INK, sm(p)) };
  }
  const p = eIO3(prog(t, 7.5, 0.7));
  return {
    cx: lerp(560, 960, p),
    cy: lerp(540, 470, p) - 60 * Math.sin(Math.PI * p),
    w: 30,
    h: 30,
    col: INK,
  };
}
function burstRot(t) {
  const deg = (Math.PI / 180) * 10;
  if (t < 4.1) return 0;
  if (t < 5.8) return deg * (t - 4.1);
  const u = Math.min(t - 5.8, 0.3);
  return deg * (1.7 + u - (u * u) / 0.6);
}
const RL = (Math.PI / 180) * 18.5;
const RANK = (function () {
  const a = [];
  for (let k = 0; k < 16; k++) a.push({ k: k, s: Math.sin(-Math.PI / 2 + (k * Math.PI) / 8 + RL) });
  a.sort(function (p, q) {
    return p.s - q.s;
  });
  const r = [];
  for (let i = 0; i < 16; i++) r.push(0);
  for (let i = 0; i < 16; i++) r[a[i].k] = i;
  return r;
})();
const SJ = [0.55, 0.9, 0.35, 0.75, 1, 0.5, 0.8, 0.4, 0.95, 0.6, 0.3, 0.85, 0.45, 0.7, 1, 0.5];
function drawStrokes2(ctx, t, st) {
  if (t < 4.1 || t >= 7.2) return;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  const rot = burstRot(t);
  blobPath(ctx, st.cx, st.cy, st.w, st.h);
  ctx.clip();
  if (t < 6.1) {
    const sx = st.w / 600,
      sy = st.h / 600;
    for (let k = 0; k < 16; k++) {
      const ang = -Math.PI / 2 + (k * Math.PI) / 8 + rot;
      let outer = 80 + 140 * eOut3(prog(t, 4.1 + k * 0.02, 0.28));
      if (t > 5.8) outer = lerp(220, 110, eIO3(prog(t, 5.8, 0.3)));
      if (outer - 80 < 0.5) continue;
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      ctx.beginPath();
      ctx.moveTo(st.cx + ca * 80 * sx, st.cy + sa * 80 * sy);
      ctx.lineTo(st.cx + ca * outer * sx, st.cy + sa * outer * sy);
      ctx.stroke();
    }
  } else {
    const m = eIO3(prog(t, 6.1, 0.3));
    const shrink = 1 - eOut3(prog(t, 6.7, 0.3));
    const sx0 = (HD * 0.9) / 600,
      sy0 = (HD * 1.1) / 600;
    for (let k = 0; k < 16; k++) {
      const ang = -Math.PI / 2 + (k * Math.PI) / 8 + rot;
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      const r = RANK[k];
      const yN = -0.3 + (0.6 * r) / 15;
      const ty = st.cy + st.h * yN;
      const lenB = st.w * (0.14 + 0.2 * SJ[r]) * (1 - (0.5 * Math.abs(yN)) / 0.3);
      const xa = st.cx - st.w * 0.08 + st.w * 0.06 * SJ[(r + 5) % 16];
      const xb = xa + lenB * shrink;
      const ax = lerp(st.cx + ca * 80 * sx0, xa, m),
        ay = lerp(st.cy + sa * 80 * sy0, ty, m);
      const bx = lerp(st.cx + ca * 110 * sx0, xb, m),
        by = lerp(st.cy + sa * 110 * sy0, ty, m);
      if (Math.hypot(bx - ax, by - ay) < 0.5) continue;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function scene2(ctx, t) {
  const S1 = s1Layout(ctx);
  const P1 = S1.P;
  const S = s2Layout(ctx);
  const lm = launchMax();
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, 1920, 1080);
  const st = discS2(t, P1, lm);
  if (t < 7.5) {
    const R = 2300 * floodE(prog(t, 3.4, 0.7));
    if (R > 0.5) {
      ctx.beginPath();
      ctx.arc(P1.x, P1.y, R, 0, Math.PI * 2);
      ctx.fillStyle = LAV;
      ctx.fill();
    }
  } else {
    const R = 1700 * (1 - expoIO(prog(t, 7.5, 0.7)));
    if (R > 0.5) {
      ctx.beginPath();
      ctx.arc(st.cx, st.cy, R, 0, Math.PI * 2);
      ctx.fillStyle = LAV;
      ctx.fill();
    }
  }
  drawType2(ctx, t, S);
  ctx.fillStyle = st.col;
  blobPath(ctx, st.cx, st.cy, st.w, st.h);
  ctx.fill();
  drawStrokes2(ctx, t, st);
}

/* ---------- scene 3 ---------- */
const LT3 = [9.05, 9.15, 9.25];
const COLS3 = [INK, LAV, YEL];
const IDX3 = [1, 3, 7];
const EX3 = [0, 4, 4, 14, 4, 0, 0, 18, 6, 0];
function s3Layout(ctx) {
  const word = 'm' + DOTLESS + 'l' + DOTLESS + 'mot' + DOTLESS + 'on';
  const W = layout(ctx, word, 230, -0.042, 700, EX3);
  const x0 = 960 - W.width / 2;
  ctx.font = '700 230px Inter, "Helvetica Neue", Arial, sans-serif';
  const mx = ctx.measureText('x');
  const xh =
    mx.actualBoundingBoxAscent && mx.actualBoundingBoxAscent > 0
      ? mx.actualBoundingBoxAscent
      : 0.546 * 230;
  const base = 620;
  const ty = base - xh - 38;
  const T = IDX3.map(function (i) {
    return { x: x0 + W.chars[i].x + W.chars[i].w / 2, y: ty };
  });
  return { W: W, x0: x0, base: base, T: T };
}
function tittleState(t, j, S) {
  const X = 960,
    Y = 470;
  if (t < 8.45) {
    const p = eInQ(prog(t, 8.2, 0.25));
    const w = lerp(30, 40, p),
      h = lerp(30, 22, p);
    return { x: X, y: Y + (30 - h) / 2, a: w, c: h, rot: 0, col: INK };
  }
  const sx = X + (j - 1) * 36,
    sy = Y;
  if (t < 8.6) {
    const p = prog(t, 8.45, 0.15),
      e = eOut3(p),
      pop = 1 + 0.1 * Math.sin(Math.PI * p);
    const w = lerp(40, 30, e) * pop,
      h = lerp(22, 30, e) * pop;
    return { x: lerp(X, sx, e), y: lerp(Y + 4, Y, e), a: w, c: h, rot: 0, col: INK };
  }
  const T = S.T[j];
  if (t < LT3[j]) {
    const dur = LT3[j] - 8.6;
    const p = prog(t, 8.6, dur);
    const o = { sx: sx, sy: sy, tx: T.x, ty: T.y, H: Math.max(0, (sy - T.y) / 2) + 140, ex: lin };
    const pos = arcPos(p, o),
      v = arcVel(p, o);
    const vm = Math.max(1, hyp(arcVel(0, o)), hyp(arcVel(1, o)));
    const vn = hyp(v) / vm;
    const s = 1 + 0.18 * vn;
    const D = lerp(30, 42, sm(p));
    const col = j === 0 ? INK : mixCol(INK, COLS3[j], sm((p - 0.3) / 0.4));
    const k = sm(p / 0.12);
    return {
      x: pos[0],
      y: pos[1],
      a: lerp(D, D * s, k),
      c: lerp(D, D / s, k),
      rot: Math.atan2(v[1], v[0]),
      col: col,
    };
  }
  const q = t - LT3[j];
  let d;
  if (q < 0.05) d = eOut3(q / 0.05);
  else d = Math.exp(-10 * (q - 0.05)) * Math.cos((2 * Math.PI * (q - 0.05)) / 0.3);
  const w = 42 + 8 * d,
    h = 42 - 10 * d;
  let sc = 1;
  if (j === 2) sc = 1 + 0.08 * Math.sin(Math.PI * prog(t, 11.3, 0.3));
  return { x: T.x, y: T.y + (42 - h) / 2, a: w * sc, c: h * sc, rot: 0, col: COLS3[j] };
}
function scene3(ctx, t) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, 1920, 1080);
  const S = s3Layout(ctx);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1920, S.base + 8);
  ctx.clip();
  ctx.font = '700 230px Inter, "Helvetica Neue", Arial, sans-serif';
  for (let i = 0; i < S.W.chars.length; i++) {
    const c = S.W.chars[i];
    const j = IDX3.indexOf(i);
    if (j >= 0) {
      const g = prog(t, LT3[j], 0.35);
      if (g <= 0) continue;
      const sy = backOut(g, 1.3);
      if (sy < 0.01) continue;
      ctx.save();
      ctx.translate(S.x0 + c.x, S.base);
      ctx.scale(1, sy);
      glyph(ctx, c.ch, 0, 0, 230, INK);
      ctx.restore();
    } else {
      const delay = Math.floor(Math.abs(i - 4.5)) * 0.03;
      const p = prog(t, 9.3 + delay, 0.5);
      if (p <= 0) continue;
      const off = 250 * (1 - expoOut(p));
      glyph(ctx, c.ch, S.x0 + c.x, S.base + off, 230, INK);
    }
  }
  ctx.restore();
  for (let j = 0; j < 3; j++) {
    drawDot(ctx, tittleState(t, j, S));
  }
  if (t >= 9.9 && t < 10.3) {
    const a = prog(t, 9.9, 0.2),
      b = prog(t, 10.1, 0.2);
    const outer = 30 + 26 * eOut3(a),
      inner = 30 + 26 * eInQ(b);
    if (outer - inner > 0.5) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const T = S.T[2];
      for (let k = 0; k < 16; k++) {
        const ang = -Math.PI / 2 + (k * Math.PI) / 8;
        const ca = Math.cos(ang),
          sa = Math.sin(ang);
        ctx.beginPath();
        ctx.moveTo(T.x + ca * inner, T.y + sa * inner);
        ctx.lineTo(T.x + ca * outer, T.y + sa * outer);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

export function drawFrame(ctx, t, width = ctx.canvas.width, height = ctx.canvas.height) {
  t = cl(Number(t) || 0, 0, 12);
  ctx.save();
  ctx.scale(width / 1920, height / 1080);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  if (t < 3.4) scene1(ctx, t);
  else if (t < 8.2) scene2(ctx, t);
  else scene3(ctx, t);
  ctx.restore();
}
