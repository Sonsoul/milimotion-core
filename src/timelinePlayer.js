// Turns a declarative timeline (keyframed tracks + camera keys) into the same
// motionAt / cameraAt the renderer already understands.
export const EASINGS = [
  'linear',
  'hold',
  'inCubic',
  'outCubic',
  'inOutCubic',
  'inExpo',
  'outExpo',
  'inOutExpo',
  'outBack',
  'inOutBack',
  'spring',
];
export const TRACK_PROPS = {
  tiltX: [-80, 80, 0],
  tiltY: [-80, 80, 0],
  depth: [-1, 0.6, 0],
  x: [-2, 2, 0],
  y: [-2, 2, 0],
  scaleX: [0.05, 4, 1],
  scaleY: [0.05, 4, 1],
  rotation: [-720, 720, 0],
  opacity: [0, 1, 1],
  reveal: [0, 1, 1],
  revealAngle: [-360, 360, 0],
  originX: [-1, 2, 0.5],
  originY: [-1, 2, 0.5],
};
export function timelinePlayer(timeline) {
  if (!timeline) return null;
  const ease = {
    linear: (p) => p,
    hold: (p) => (p < 1 ? 0 : 1),
    inCubic: (p) => p * p * p,
    outCubic: (p) => 1 - (1 - p) ** 3,
    inOutCubic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2),
    inExpo: (p) => (p === 0 ? 0 : 2 ** (10 * p - 10)),
    outExpo: (p) => (p === 1 ? 1 : 1 - 2 ** (-10 * p)),
    inOutExpo: (p) =>
      p === 0 ? 0 : p === 1 ? 1 : p < 0.5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2,
    outBack: (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2,
    inOutBack: (p) => {
      const c = 2.5949095;
      return p < 0.5
        ? ((2 * p) ** 2 * ((c + 1) * 2 * p - c)) / 2
        : ((2 * p - 2) ** 2 * ((c + 1) * (p * 2 - 2) + c) + 2) / 2;
    },
    // A settled, slightly underdamped spring normalised to reach 1 at p = 1.
    spring: (p) => (p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(9.5 * p)),
  };
  // keys: [{t, v, ease}] sorted by t. The ease of a key shapes the segment arriving at it.
  function sample(keys, t, fallback) {
    if (!keys || !keys.length) return fallback;
    if (t <= keys[0].t) return keys[0].v;
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1],
        b = keys[i];
      if (t <= b.t) {
        const span = b.t - a.t;
        const p = span > 0 ? (t - a.t) / span : 1;
        return a.v + (b.v - a.v) * (Object.hasOwn(ease, b.ease) ? ease[b.ease] : ease.linear)(p);
      }
    }
    return keys[keys.length - 1].v;
  }
  const scenes = timeline.scenes.map((scene) => {
    const byLayer = new Map();
    for (const track of scene.tracks) {
      if (!byLayer.has(track.layer)) byLayer.set(track.layer, []);
      byLayer.get(track.layer).push(track);
    }
    // Camera keys hold x, y and zoom together; sample each channel with the same easing.
    const camera = ['x', 'y', 'zoom'].map((k) =>
      scene.camera.map((key) => ({ t: key.t, v: key[k], ease: key.ease })),
    );
    return { byLayer, camera };
  });
  return {
    motionAt(sceneIndex, layerId, time) {
      const state = {},
        tracks = scenes[sceneIndex]?.byLayer.get(layerId);
      if (tracks) for (const track of tracks) state[track.prop] = sample(track.keys, time);
      return state;
    },
    cameraAt(sceneIndex, time) {
      const scene = scenes[sceneIndex];
      if (!scene || !scene.camera[0].length) return {};
      return {
        x: sample(scene.camera[0], time, 0.5),
        y: sample(scene.camera[1], time, 0.5),
        zoom: sample(scene.camera[2], time, 1),
      };
    },
    sample,
  };
}
