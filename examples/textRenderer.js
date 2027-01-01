// Canvas interpretation of the text tracks. All distances below are in a
// 100-unit em, so the same frame can be rendered at any resolution.
const styles = {
  ink: {
    paper: '#efe6d2',
    ink: '#19191c',
    font: '900 100px "Helvetica Neue", Arial, sans-serif',
    gap: 1,
  },
  lift: {
    paper: '#c0b2ff',
    ink: '#181520',
    font: 'italic 900 100px "Helvetica Neue", Arial, sans-serif',
    gap: 0,
  },
  typewriter: {
    paper: '#181818',
    ink: '#f7f1de',
    font: '600 100px Menlo, Consolas, monospace',
    gap: 1,
  },
};

function paintInk(ctx, c, metrics, state, phase) {
  const { width, actualBoundingBoxAscent: asc, actualBoundingBoxDescent: desc } = metrics;
  const progress = state.opacity;
  const level = Math.min(1, Math.max(0, state.reveal));
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.7;
  if (progress < 1) {
    // Reveal the contours from left to right before the ink starts rising.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-12, -asc - 10, (width + 24) * progress, asc + desc + 20);
    ctx.clip();
    ctx.strokeText(c, 0, 0);
    ctx.restore();
  } else {
    ctx.strokeText(c, 0, 0);
  }
  if (!level) return;
  if (level < 1) {
    const top = desc + 6 - (asc + desc + 12) * level;
    const amp = 3 * Math.min(1, (1 - level) * 4);
    ctx.beginPath();
    ctx.moveTo(-15, desc + 15);
    for (let j = 0; j <= 24; j++) {
      const f = j / 24;
      ctx.lineTo(-15 + (width + 30) * f, top + amp * Math.sin(phase + 9 * f));
    }
    ctx.lineTo(width + 15, desc + 15);
    ctx.clip();
  }
  ctx.fillText(c, 0, 0);
}

export function drawText(ctx, project, player, time) {
  const { preset, glyphs, accent, duration } = project.typography;
  const { width: w, height: h } = ctx.canvas;
  const { font, gap, paper, ink } = styles[preset];
  const motion = (id) => player.motionAt(0, id, time);
  const camera = player.cameraAt(0, time);
  ctx.save();
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = ctx.strokeStyle = ink;

  // The falling coral dot replaces the tittle of a lowercase i.
  const letters = glyphs.map((c, i) => (i === accent && c === 'i' ? 'ı' : c));
  const measures = letters.map((c) => ctx.measureText(c));
  const ascent = Math.max(38, ...measures.map((m) => m.actualBoundingBoxAscent));
  const descent = Math.max(0, ...measures.map((m) => m.actualBoundingBoxDescent));
  const width = measures.reduce((sum, m) => sum + m.width + gap, -gap);
  const scale = Math.min((0.84 * w) / Math.max(1, width), h / 225);
  const zoom = camera.zoom ?? 1;
  const pan = (((camera.x ?? 0.5) - 0.5) * width) / 0.84;
  ctx.translate(w / 2, h / 2);
  ctx.scale(scale * zoom, scale * zoom);
  ctx.translate(-pan, (ascent - descent) / 2);

  let x = -width / 2;
  let cursor = x;
  let dotX;
  if (preset === 'lift') {
    ctx.beginPath();
    ctx.rect(x - 80, -ascent - 80, width + 160, ascent + descent + 84);
    ctx.clip();
  }
  letters.forEach((c, i) => {
    const m = measures[i];
    const state = motion('glyph-' + i);
    if (i === accent) dotX = x + m.width / 2;
    if (state.opacity > 0) {
      ctx.save();
      ctx.translate(x, 100 * (state.y ?? 0));
      ctx.rotate(((state.rotation ?? 0) * Math.PI) / 180);
      ctx.scale(1, state.scaleY ?? 1);
      if (preset === 'ink') {
        paintInk(ctx, c, m, state, (time / duration) * 12 * Math.PI + i * 1.7);
      } else {
        ctx.globalAlpha = state.opacity;
        ctx.fillText(c, 0, 0);
      }
      ctx.restore();
      cursor = x + m.width + gap;
    }
    x += m.width + gap;
  });
  ctx.fillStyle = '#ff6845';
  if (preset === 'ink') {
    const dot = motion('dot');
    const r = 10.5;
    const base = -ascent - 5 + (dot.y * h) / scale;
    ctx.globalAlpha = dot.opacity;
    ctx.beginPath();
    ctx.ellipse(dotX, base - r * dot.scaleY, r * dot.scaleX, r * dot.scaleY, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (preset === 'typewriter') {
    ctx.globalAlpha = motion('cursor').opacity;
    ctx.fillRect(cursor + 2, -ascent - 5, 7, ascent + descent + 10);
  }
  ctx.restore();
}
