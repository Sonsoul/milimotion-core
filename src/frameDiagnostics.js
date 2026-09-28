const CODES = new Set([
  'text_bounds',
  'text_contrast',
  'seek_mismatch',
  'motion_static',
  'render_error',
  'model_part_hidden',
]);
// Browser measurements are untrusted data. Bound and allowlist at both API and worker ingress.
export function cleanFrameDiagnostics(value) {
  if (!value || value.version !== 1) return undefined;
  const findings = (Array.isArray(value.findings) ? value.findings : [])
    .slice(0, 24)
    .filter((f) => f && CODES.has(f.code))
    .map((f) => ({
      code: f.code,
      ...(Number.isInteger(f.scene) && f.scene >= 0 && f.scene < 6 ? { scene: f.scene } : {}),
      ...(typeof f.layer === 'string' ? { layer: f.layer.slice(0, 80) } : {}),
      ...(typeof f.text === 'string' ? { text: f.text.slice(0, 120) } : {}),
      ...(Number.isFinite(f.ratio) && f.ratio >= 1 && f.ratio <= 21 ? { ratio: f.ratio } : {}),
      ...(['from', 'to'].every((k) => Number.isFinite(f[k]) && f[k] >= 0 && f[k] <= 90)
        ? { from: f.from, to: f.to }
        : {}),
      ...(Number.isFinite(f.difference) && f.difference >= 0 && f.difference <= 1
        ? { difference: f.difference }
        : {}),
    }));
  return {
    version: 1,
    textSamples: Math.min(100, Math.max(0, Math.floor(Number(value.textSamples) || 0))),
    findings,
  };
}
export function frameDifference(a, b) {
  if (!a || !b || a.length !== b.length || !a.length) return 1;
  let changed = 0;
  for (let i = 0; i < a.length; i += 4)
    if (Math.max(...[0, 1, 2, 3].map((k) => Math.abs(a[i + k] - b[i + k]))) > 8) changed++;
  return changed / (a.length / 4);
}
// Compare an actual animated interval, not an intended final hold or a cut between shots.
export function motionProbes(animation) {
  const probes = [];
  let start = 0;
  for (const [i, scene] of animation.scenes.entries()) {
    const tl = animation.timeline?.scenes?.[i],
      transition = i > 0 ? animation.scenes[i - 1].transition?.duration || 0 : 0;
    let probe = null;
    channels: for (const channel of [
      ...(tl?.tracks || []).map((t) => ({ keys: t.keys, props: ['v'] })),
      { keys: tl?.camera || [], props: ['x', 'y', 'zoom'] },
    ])
      for (let k = 1; k < channel.keys.length; k++) {
        const a = channel.keys[k - 1],
          b = channel.keys[k];
        if (
          b.ease === 'hold' ||
          b.t - a.t < 0.25 ||
          !channel.props.some((p) => Math.abs(a[p] - b[p]) > 0.015)
        )
          continue;
        const from = Math.max(transition + 0.05, a.t + (b.t - a.t) * 0.15),
          to = a.t + (b.t - a.t) * 0.85;
        if (to - from > 0.15) {
          probe = { from: start + from, to: start + to };
          break channels;
        }
      }
    if (!probe && scene.live?.length && scene.duration > 1)
      probe = { from: start + Math.max(transition + 0.1, 0.2), to: start + scene.duration * 0.6 };
    if (probe && probe.to > probe.from) probes.push(probe);
    start += scene.duration;
  }
  return probes.slice(0, 6);
}
