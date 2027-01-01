// Time-based geometry from the Milimotion renderer and the original motion kit.
// Each burst restarts its sequence so a seek always reproduces the same particles.
export function createMotionTools() {
  const smooth = (p) => p * p * (3 - 2 * p);
  const progress = (time, start, length) =>
    Math.max(0, Math.min(1, (time - start) / Math.max(0.001, length)));
  const spring = (elapsed, frequency = 12, damping = 7) =>
    elapsed <= 0
      ? 0
      : 1 -
        Math.exp(-damping * elapsed) *
          (Math.cos(frequency * elapsed) +
            damping * (frequency === 0 ? elapsed : Math.sin(frequency * elapsed) / frequency));
  const bezier = (p0, p1, p2, p3, t) => ({
    x:
      (1 - t) ** 3 * p0.x +
      3 * (1 - t) ** 2 * t * p1.x +
      3 * (1 - t) * t * t * p2.x +
      t ** 3 * p3.x,
    y:
      (1 - t) ** 3 * p0.y +
      3 * (1 - t) ** 2 * t * p1.y +
      3 * (1 - t) * t * t * p2.y +
      t ** 3 * p3.y,
  });

  const arc = (a, b, control, p) => ({
    x: (1 - p) ** 2 * a.x + 2 * (1 - p) * p * control.x + p * p * b.x,
    y: (1 - p) ** 2 * a.y + 2 * (1 - p) * p * control.y + p * p * b.y,
  });
  const burst = (count, seed, time, start, length) => {
    const p = progress(time, start, length);
    let s = seed >>> 0 || 1;
    const random = () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
    return Array.from({ length: Math.max(0, Math.min(120, Math.floor(count))) }, () => {
      const angle = random() * Math.PI * 2,
        speed = 0.08 + random() * 0.22;
      return {
        x: Math.cos(angle) * speed * p,
        y: Math.sin(angle) * speed * p + 0.12 * p * p,
        r: 0.002 + random() * 0.005,
        alpha: time < start ? 0 : (1 - p) ** 2,
      };
    });
  };
  function morphPoints(a, b, p) {
    if (a.length !== b.length) throw new RangeError('Point counts must match');
    return a.map((v, i) => ({ x: v.x + (b[i].x - v.x) * p, y: v.y + (b[i].y - v.y) * p }));
  }
  return Object.freeze({ progress, smooth, arc, bezier, spring, burst, morphPoints });
}
