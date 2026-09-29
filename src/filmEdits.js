import { EASINGS, TRACK_PROPS, timelinePlayer } from './timelinePlayer.js';
export const EDIT_PROPS = [
  'x',
  'y',
  'scaleX',
  'scaleY',
  'rotation',
  'opacity',
  'tiltX',
  'tiltY',
  'depth',
];
export const PROP_LABELS = {
  tiltX: 'Tilt X',
  tiltY: 'Tilt Y',
  depth: 'Depth',
  x: 'Position X',
  y: 'Position Y',
  scaleX: 'Scale X',
  scaleY: 'Scale Y',
  rotation: 'Rotation',
  opacity: 'Opacity',
  reveal: 'Reveal',
  revealAngle: 'Reveal angle',
  originX: 'Origin X',
  originY: 'Origin Y',
};
export function filmLayers(artwork, animation, scene) {
  const live = animation.scenes[scene].live || [];
  return [
    ...artwork.scenes[scene].layers.map((layer) => ({
      ...layer,
      live: live.some((item) => item.replaces === layer.id),
    })),
    ...live
      .filter((item) => !item.replaces)
      .map((item) => ({ id: item.id, name: item.name || item.id, live: true })),
  ];
}
export function initialFilmEdits(animation) {
  return {
    schemaVersion: 1,
    ...(animation.audio ? { audio: structuredClone(animation.audio) } : {}),
    timeline: animation.timeline ? structuredClone(animation.timeline) : null,
    overlays: animation.editor?.overlays
      ? structuredClone(animation.editor.overlays)
      : { scenes: animation.scenes.map(() => ({ tracks: [], camera: [] })) },
    layers: structuredClone(animation.editor?.layers || []),
    ...(animation.editor?.params ? { params: structuredClone(animation.editor.params) } : {}),
  };
}
export function trackGroup(document, scene, layer) {
  return document.timeline && !layer.live
    ? document.timeline.scenes[scene]
    : document.overlays.scenes[scene];
}
export function setFilmKey(document, scene, layer, prop, key, oldTime = null) {
  const next = structuredClone(document),
    group = trackGroup(next, scene, layer);
  let track = group.tracks.find((t) => t.layer === layer.id && t.prop === prop);
  if (!track) {
    track = { layer: layer.id, prop, keys: [] };
    group.tracks.push(track);
  }
  if (oldTime !== null) track.keys = track.keys.filter((k) => k.t !== oldTime);
  // One value per property at a given instant. Dropping onto another key replaces it.
  track.keys = track.keys.filter((k) => Math.abs(k.t - key.t) > 0.00001);
  track.keys.push(key);
  track.keys.sort((a, b) => a.t - b.t);
  return next;
}
export function deleteFilmKey(document, scene, layer, prop, time) {
  const next = structuredClone(document),
    group = trackGroup(next, scene, layer),
    track = group.tracks.find((t) => t.layer === layer.id && t.prop === prop);
  if (track) {
    track.keys = track.keys.filter((k) => k.t !== time);
    if (!track.keys.length) group.tracks = group.tracks.filter((t) => t !== track);
  }
  return next;
}
export function keyValue(document, scene, layer, prop, time) {
  return (
    timelinePlayer({ scenes: [trackGroup(document, scene, layer)] }).motionAt(0, layer.id, time)[
      prop
    ] ?? TRACK_PROPS[prop][2]
  );
}
export function editedAnimation(animation, document) {
  return {
    ...animation,
    ...(document.timeline ? { timeline: document.timeline } : {}),
    editor: {
      layers: document.layers,
      overlays: document.overlays,
      ...(document.params ? { params: document.params } : {}),
    },
    ...(document.audio ? { audio: document.audio } : {}),
  };
}
// Named values a film's live code exposes with param(name, default, min, max): a number, a
// #rrggbb color or a line of text. The editor stores only the user's choices, by name.
export const PARAM_LIMIT = 60;
export function validateParams(value) {
  const fail = () => {
    throw Error('invalid_film_edits');
  };
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length > PARAM_LIMIT
  )
    fail();
  const out = {};
  for (const [name, v] of Object.entries(value)) {
    if (!name.trim() || name !== name.trim() || name.length > 60) fail();
    if (typeof v === 'number') {
      if (!Number.isFinite(v) || Math.abs(v) > 1e6) fail();
      out[name] = Math.round(v * 1e4) / 1e4;
    } else if (typeof v === 'string') {
      if (v.length > 200 || /[\r\n\x00-\x08]/.test(v)) fail();
      out[name] = v;
    } else fail();
  }
  return out;
}
// The film's sound settings: which music plays (null = none; absent = the newest music made for
// the film), where in the track it starts, and the music and effects levels.
export const AUDIO_TYPES = ['audio/mpeg', 'audio/mp4', 'audio/wav'];
const FILE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validateFilmAudio(audio) {
  const fail = () => {
    throw Error('invalid_film_edits');
  };
  if (!audio || typeof audio !== 'object' || Array.isArray(audio)) fail();
  const level = (v, fallback) =>
    v === undefined
      ? fallback
      : Number.isFinite(v) && v >= 0 && v <= 1
        ? Math.round(v * 1000) / 1000
        : fail();
  let music;
  if (audio.music === null) music = null;
  else if (audio.music === undefined) music = undefined;
  else {
    const m = audio.music;
    if (
      !m ||
      !FILE_ID.test(m.id) ||
      !FILE_ID.test(m.folder) ||
      !AUDIO_TYPES.includes(m.type) ||
      typeof m.name !== 'string' ||
      !m.name.trim()
    )
      fail();
    music = { id: m.id, folder: m.folder, type: m.type, name: m.name.trim().slice(0, 120) };
  }
  const offset =
    audio.offset === undefined
      ? 0
      : Number.isFinite(audio.offset) && audio.offset >= 0 && audio.offset <= 600
        ? Math.round(audio.offset * 1000) / 1000
        : fail();
  let voice;
  if (audio.voice === null) voice = null;
  else if (audio.voice !== undefined) {
    const v = audio.voice;
    if (
      !v ||
      !FILE_ID.test(v.id) ||
      !FILE_ID.test(v.folder) ||
      !AUDIO_TYPES.includes(v.type) ||
      typeof v.name !== 'string' ||
      !v.name.trim()
    )
      fail();
    voice = { id: v.id, folder: v.folder, type: v.type, name: v.name.trim().slice(0, 120) };
  }
  const time = (v, max) =>
    v === undefined
      ? 0
      : Number.isFinite(v) && v >= 0 && v <= max
        ? Math.round(v * 1000) / 1000
        : fail();
  if (audio.duckMusic !== undefined && typeof audio.duckMusic !== 'boolean') fail();
  return {
    ...(music !== undefined ? { music } : {}),
    offset,
    musicGain: level(audio.musicGain, 0.8),
    effectsGain: level(audio.effectsGain, 1),
    ...(voice !== undefined
      ? {
          voice,
          voiceStart: time(audio.voiceStart, 90),
          voiceOffset: time(audio.voiceOffset, 600),
          voiceGain: level(audio.voiceGain, 1),
          duckMusic: audio.duckMusic !== false,
        }
      : {}),
  };
}
// Only validated numeric and plain-text edits cross this boundary. Source code, scene structure and camera stay pinned.
export function validateFilmEdits(input, artwork, animation) {
  const fail = () => {
    throw Error('invalid_film_edits');
  };
  if (!input || input.schemaVersion !== 1 || JSON.stringify(input).length > 500000) fail();
  const allowed = animation.scenes.map((_, i) => filmLayers(artwork, animation, i));
  function timeline(value, overlay) {
    if (!value || !Array.isArray(value.scenes) || value.scenes.length !== animation.scenes.length)
      fail();
    return {
      scenes: value.scenes.map((scene, i) => {
        if (
          !scene ||
          !Array.isArray(scene.tracks) ||
          scene.tracks.length > allowed[i].length * Object.keys(TRACK_PROPS).length
        )
          fail();
        const camera = overlay ? [] : animation.timeline.scenes[i].camera;
        if (JSON.stringify(scene.camera) !== JSON.stringify(camera)) fail();
        const seen = new Set();
        return {
          camera: structuredClone(camera),
          tracks: scene.tracks.map((track) => {
            const layer = allowed[i].find((l) => l.id === track?.layer),
              range = Object.hasOwn(TRACK_PROPS, track?.prop) ? TRACK_PROPS[track.prop] : null;
            if (
              !layer ||
              !range ||
              (overlay && !EDIT_PROPS.includes(track.prop)) ||
              overlay !== (!animation.timeline || layer.live) ||
              !Array.isArray(track.keys) ||
              !track.keys.length ||
              track.keys.length > 500
            )
              fail();
            const id = track.layer + ':' + track.prop;
            if (seen.has(id)) fail();
            seen.add(id);
            let previous = -1;
            return {
              layer: track.layer,
              prop: track.prop,
              keys: track.keys.map((key) => {
                if (
                  !key ||
                  !Number.isFinite(key.t) ||
                  key.t < 0 ||
                  key.t > animation.scenes[i].duration ||
                  key.t <= previous ||
                  !Number.isFinite(key.v) ||
                  key.v < range[0] ||
                  key.v > range[1] ||
                  !EASINGS.includes(key.ease)
                )
                  fail();
                previous = key.t;
                return { t: key.t, v: key.v, ease: key.ease };
              }),
            };
          }),
        };
      }),
    };
  }
  // Some generated timelines contain tracks for live replacements; they are dormant in the
  // original renderer. Preserve those verbatim, while edits to live content use overlay tracks.
  const raw = structuredClone(input);
  if (animation.timeline && raw.timeline?.scenes)
    raw.timeline.scenes.forEach((scene, i) => {
      if (Array.isArray(scene?.tracks))
        scene.tracks = scene.tracks.filter((t) => !allowed[i]?.find((l) => l.id === t.layer)?.live);
    });
  const base = animation.timeline ? timeline(raw.timeline, false) : null;
  if (!animation.timeline && input.timeline !== null) fail();
  if (base)
    base.scenes.forEach((scene, i) => {
      for (const track of animation.timeline.scenes[i].tracks)
        if (allowed[i].find((l) => l.id === track.layer)?.live)
          scene.tracks.push(structuredClone(track));
    });
  const overlays = timeline(input.overlays, true);
  if (!Array.isArray(input.layers) || input.layers.length > allowed.flat().length) fail();
  const seen = new Set();
  const layers = input.layers.map((layer) => {
    if (
      !layer ||
      !Number.isInteger(layer.scene) ||
      !allowed[layer.scene]?.some((l) => l.id === layer.layerId)
    )
      fail();
    const id = layer.scene + ':' + layer.layerId;
    if (seen.has(id)) fail();
    seen.add(id);
    if (
      !(layer.color === null || /^#[0-9a-f]{6}$/i.test(layer.color)) ||
      typeof layer.hidden !== 'boolean' ||
      typeof layer.locked !== 'boolean'
    )
      fail();
    const out = {
      scene: layer.scene,
      layerId: layer.layerId,
      color: layer.color,
      hidden: layer.hidden,
      locked: layer.locked,
    };
    if (layer.texts !== undefined) {
      if (!Array.isArray(layer.texts) || layer.texts.length > 40) fail();
      const sources = new Set();
      out.texts = layer.texts.map((t) => {
        if (
          !t ||
          typeof t.source !== 'string' ||
          !t.source.trim() ||
          t.source.length > 500 ||
          typeof t.value !== 'string' ||
          t.value.length > 500 ||
          /[\r\n\x00-\x08]/.test(t.value) ||
          sources.has(t.source)
        )
          fail();
        sources.add(t.source);
        return { source: t.source, value: t.value };
      });
    }
    for (const prop of EDIT_PROPS) {
      const [min, max] = TRACK_PROPS[prop];
      const value =
        layer[prop] === undefined && ['tiltX', 'tiltY', 'depth'].includes(prop) ? 0 : layer[prop];
      if (!Number.isFinite(value) || value < min || value > max) fail();
      out[prop] = value;
    }
    // Timing of the generated motion: start it later (or earlier) and play it faster or slower.
    const length = animation.scenes[layer.scene].duration;
    if (layer.delay !== undefined && layer.delay !== 0) {
      if (!Number.isFinite(layer.delay) || Math.abs(layer.delay) > length) fail();
      out.delay = Math.round(layer.delay * 1000) / 1000;
    }
    if (layer.speed !== undefined && layer.speed !== 1) {
      if (!Number.isFinite(layer.speed) || layer.speed < 0.25 || layer.speed > 4) fail();
      out.speed = Math.round(layer.speed * 1000) / 1000;
    }
    return out;
  });
  const audio = input.audio === undefined ? undefined : validateFilmAudio(input.audio);
  const params = input.params === undefined ? undefined : validateParams(input.params);
  return {
    schemaVersion: 1,
    timeline: base,
    overlays,
    layers,
    ...(params && Object.keys(params).length ? { params } : {}),
    ...(audio ? { audio } : {}),
  };
}
export function layerDefaults(scene, layerId) {
  return {
    scene,
    layerId,
    color: null,
    hidden: false,
    locked: false,
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    opacity: 1,
    tiltX: 0,
    tiltY: 0,
    depth: 0,
  };
}
// A canvas drag writes both position channels at the playhead. Seed an untouched
// channel at zero so its first key later in the scene does not shift earlier frames.
export function moveFilmLayer(document, scene, layer, time, delta) {
  let next = document;
  for (const prop of ['x', 'y']) {
    const track = trackGroup(document, scene, layer).tracks.find(
        (t) => t.layer === layer.id && t.prop === prop,
      ),
      existing = track?.keys.find((k) => k.t === time),
      value = keyValue(document, scene, layer, prop, time),
      [min, max] = TRACK_PROPS[prop];
    if (!track && time > 0)
      next = setFilmKey(next, scene, layer, prop, { t: 0, v: value, ease: 'linear' });
    next = setFilmKey(next, scene, layer, prop, {
      t: time,
      v: Math.max(min, Math.min(max, value + delta[prop])),
      ease: existing?.ease || 'outCubic',
    });
  }
  return next;
}

// With auto-key off, move the entire generated trajectory without touching keys.
export function offsetFilmLayer(document, scene, layer, delta) {
  const next = structuredClone(document),
    index = next.layers.findIndex((l) => l.scene === scene && l.layerId === layer.id),
    value = { ...layerDefaults(scene, layer.id), ...(index >= 0 ? next.layers[index] : {}) };
  for (const prop of ['x', 'y'])
    value[prop] = Math.max(
      TRACK_PROPS[prop][0],
      Math.min(TRACK_PROPS[prop][1], value[prop] + delta[prop]),
    );
  if (index < 0) next.layers.push(value);
  else next.layers[index] = value;
  return next;
}

// A generated layer's own motion time: `delay` seconds later, `speed` times as fast, held at the
// scene's first and last frame.
export function layerTime(edit, time, duration) {
  const t = (time - (edit?.delay || 0)) * (edit?.speed || 1);
  return Math.max(0, Math.min(duration, t));
}

// Edits saved on an earlier animation of the same artwork, carried to a new one: layer
// adjustments, overlay keys and control values for layers that still exist. Keys on the earlier
// generated motion stay behind, since the new animation has its own. Returns what was kept and
// the names of layers that are gone.
export function carryFilmEdits(saved, artwork, animation, base = initialFilmEdits(animation)) {
  // Merged over `base` (the editor's current document): a carried value replaces the same layer,
  // track or control there and leaves everything else as it is.
  const next = structuredClone(base),
    allowed = animation.scenes.map((_, i) => filmLayers(artwork, animation, i)),
    dropped = new Set();
  let kept = 0;
  const find = (scene, id) => allowed[scene]?.find((l) => l.id === id);
  for (const layer of saved?.layers || []) {
    if (!find(layer.scene, layer.layerId)) {
      dropped.add(layer.layerId);
      continue;
    }
    next.layers = next.layers.filter((l) => l.scene !== layer.scene || l.layerId !== layer.layerId);
    next.layers.push(structuredClone(layer));
    kept++;
  }
  (saved?.overlays?.scenes || []).forEach((scene, i) => {
    if (!next.overlays.scenes[i]) return;
    for (const track of scene.tracks || []) {
      const layer = find(i, track.layer);
      if (!layer || !(layer.live || !animation.timeline) || !EDIT_PROPS.includes(track.prop)) {
        dropped.add(track.layer);
        continue;
      }
      const keys = track.keys.filter((k) => k.t <= animation.scenes[i].duration);
      if (!keys.length) continue;
      const group = next.overlays.scenes[i];
      group.tracks = group.tracks.filter((t) => t.layer !== track.layer || t.prop !== track.prop);
      group.tracks.push({ ...structuredClone(track), keys });
      kept++;
    }
  });
  if (saved?.params && Object.keys(saved.params).length) {
    next.params = { ...(next.params || {}), ...structuredClone(saved.params) };
    kept += Object.keys(saved.params).length;
  }
  if (saved?.audio && !next.audio) next.audio = structuredClone(saved.audio);
  for (const layer of next.layers) {
    const length = animation.scenes[layer.scene].duration;
    if (Math.abs(layer.delay || 0) > length) layer.delay = Math.sign(layer.delay) * length;
  }
  const names = [...dropped].map((id) => saved.layers?.find((l) => l.layerId === id)?.name || id);
  try {
    return { document: validateFilmEdits(next, artwork, animation), kept, dropped: names };
  } catch {
    return { document: base, kept: 0, dropped: names };
  }
}
