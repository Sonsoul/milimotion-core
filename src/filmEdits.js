import { EASINGS, TRACK_PROPS, timelinePlayer } from './timelinePlayer.js';
import { FILM_FONTS } from './fonts.js';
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
// A scene's layers: the artwork's, the live layers the motion adds and, given the editor
// document, the text and image layers added in the editor (drawn on top, edited like live ones).
export function filmLayers(artwork, animation, scene, document = null) {
  const live = animation.scenes[scene].live || [];
  return [
    ...artwork.scenes[scene].layers.map((layer) => ({
      ...layer,
      live: live.some((item) => item.replaces === layer.id),
    })),
    ...live
      .filter((item) => !item.replaces)
      .map((item) => ({ id: item.id, name: item.name || item.id, live: true })),
    ...(document?.added || [])
      .filter((a) => a.scene === scene)
      .map((a) => ({ id: a.id, name: a.name, live: true, added: a.kind })),
  ];
}
// Text and image layers added in the editor. Text uses the host typefaces; an image travels
// inside the document as a small data URL (the editor shrinks uploads), so a film stays one file.
export const ADDED_LIMIT = 12,
  ADDED_IMAGE_LIMIT = 240000;
export const ADDED_FONTS = FILM_FONTS.map((f) => f.family);
const IMAGE_DATA = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
export function validateAdded(value, animation) {
  const fail = () => {
    throw Error('invalid_film_edits');
  };
  if (!Array.isArray(value) || value.length > ADDED_LIMIT) fail();
  const ids = new Set();
  return value.map((a) => {
    if (
      !a ||
      typeof a.id !== 'string' ||
      !/^added-[a-z0-9]{1,16}$/.test(a.id) ||
      ids.has(a.id) ||
      !Number.isInteger(a.scene) ||
      !animation.scenes[a.scene] ||
      typeof a.name !== 'string' ||
      !a.name.trim() ||
      a.name.length > 60
    )
      fail();
    ids.add(a.id);
    for (const k of ['x', 'y']) if (!Number.isFinite(a[k]) || a[k] < -0.5 || a[k] > 1.5) fail();
    const base = { id: a.id, scene: a.scene, kind: a.kind, name: a.name.trim(), x: a.x, y: a.y };
    if (a.kind === 'text') {
      if (
        typeof a.text !== 'string' ||
        !a.text.length ||
        a.text.length > 200 ||
        /[\r\n\x00-\x08]/.test(a.text) ||
        !ADDED_FONTS.includes(a.font) ||
        ![100, 200, 300, 400, 500, 600, 700, 800, 900].includes(a.weight) ||
        !Number.isFinite(a.size) ||
        a.size < 0.01 ||
        a.size > 0.5 ||
        !/^#[0-9a-f]{6}$/i.test(a.color) ||
        !['left', 'center', 'right'].includes(a.align)
      )
        fail();
      return {
        ...base,
        text: a.text,
        font: a.font,
        weight: a.weight,
        size: a.size,
        color: a.color,
        align: a.align,
      };
    }
    if (a.kind === 'image') {
      if (
        typeof a.src !== 'string' ||
        a.src.length > ADDED_IMAGE_LIMIT ||
        !IMAGE_DATA.test(a.src) ||
        !Number.isFinite(a.width) ||
        a.width < 0.02 ||
        a.width > 2 ||
        !Number.isFinite(a.aspect) ||
        a.aspect < 0.02 ||
        a.aspect > 50
      )
        fail();
      return { ...base, src: a.src, width: a.width, aspect: a.aspect };
    }
    fail();
  });
}
export function initialFilmEdits(animation) {
  return {
    schemaVersion: 1,
    ...(animation.liveKeys === true ? { liveKeys: true } : {}),
    ...(animation.audio ? { audio: structuredClone(animation.audio) } : {}),
    timeline: animation.timeline ? structuredClone(animation.timeline) : null,
    overlays: animation.editor?.overlays
      ? structuredClone(animation.editor.overlays)
      : { scenes: animation.scenes.map(() => ({ tracks: [], camera: [] })) },
    layers: structuredClone(animation.editor?.layers || []),
    ...(animation.editor?.params ? { params: structuredClone(animation.editor.params) } : {}),
    ...(animation.editor?.added?.length ? { added: structuredClone(animation.editor.added) } : {}),
  };
}
// Where a layer's keys live. Keyframed films key their artwork layers in the timeline; films made
// with keyed live layers (liveKeys) key those there too, so the generated motion is editable. Older
// live layers and layers added in the editor take overlay keys added on top of their motion.
export const keyedNatively = (liveKeys, timeline, layer) =>
  Boolean(timeline) && (!layer.live || (liveKeys === true && !layer.added));
export function trackGroup(document, scene, layer) {
  return keyedNatively(document.liveKeys, document.timeline, layer)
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
  track.keys.push({ ...key });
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
// The film as edited: the editor's layers, overlays and controls ride along for the renderer;
// retimed scenes change the scene lengths and transitions, and the sound cues and cover frame
// move with their scene. editor.source keeps the generated timing (the renderer's motion time).
export function editedAnimation(animation, document) {
  const out = {
    ...animation,
    ...(document.timeline ? { timeline: document.timeline } : {}),
    editor: {
      layers: document.layers,
      overlays: document.overlays,
      ...(document.params ? { params: document.params } : {}),
      ...(document.added?.length ? { added: document.added } : {}),
    },
    ...(document.audio ? { audio: document.audio } : {}),
  };
  if (document.scenes) {
    const move = (t) => retimeFilmTime(animation.scenes, document.scenes, t);
    out.scenes = animation.scenes.map((scene, i) => ({
      ...scene,
      duration: document.scenes[i].duration,
      transition: document.scenes[i].transition,
    }));
    out.editor.source = {
      scenes: animation.scenes,
      ...(animation.sound ? { sound: animation.sound } : {}),
      ...(animation.poster !== undefined ? { poster: animation.poster } : {}),
    };
    if (animation.sound?.cues)
      out.sound = {
        ...animation.sound,
        cues: animation.sound.cues.map((c) => ({ ...c, t: Math.round(move(c.t) * 1000) / 1000 })),
      };
    if (Number.isFinite(animation.poster))
      out.poster = Math.round(move(animation.poster) * 1000) / 1000;
  }
  return out;
}
// Film seconds of the generated film at the same moment of the retimed one.
export function retimeFilmTime(original, edited, t) {
  let start = 0,
    next = 0;
  for (let i = 0; i < original.length; i++) {
    const d = original[i].duration;
    if (t < start + d || i === original.length - 1) {
      const local = Math.max(0, Math.min(d, t - start));
      return next + (local * edited[i].duration) / d;
    }
    start += d;
    next += edited[i].duration;
  }
  return t;
}
// Scene lengths as played (edited or generated), where each starts, and the film's length.
export function filmTiming(animation, document) {
  const scenes = animation.scenes.map((s, i) => ({
    name: s.name,
    duration: document?.scenes?.[i]?.duration ?? s.duration,
    transition: document?.scenes?.[i]?.transition ?? s.transition,
    source: s.duration,
  }));
  let start = 0;
  const starts = scenes.map((s) => {
    const n = start;
    start += s.duration;
    return n;
  });
  return { scenes, starts, total: start };
}
// A scene's new length or outgoing transition; limits follow the generator's (a transition is
// at most 0.8 s and a third of either neighbour, and the last scene ends on a cut).
export const TRANSITIONS = ['cut', 'crossfade', 'wipe-left', 'wipe-up'];
export const sceneLengthRange = (source) => [
  Math.max(0.5, Math.round((source / 4) * 100) / 100),
  Math.min(120, source * 4),
];
export function transitionLimit(scenes, i) {
  const next = scenes[i + 1];
  return next ? Math.min(0.8, scenes[i].duration / 3, next.duration / 3) : 0;
}
export function setSceneTiming(document, animation, index, patch) {
  const next = structuredClone(document),
    scenes = filmTiming(animation, document).scenes.map(({ duration, transition }) => ({
      duration,
      transition: { ...transition },
    }));
  const [min, max] = sceneLengthRange(animation.scenes[index].duration);
  if (patch.duration !== undefined)
    scenes[index].duration = Math.round(Math.max(min, Math.min(max, patch.duration)) * 1000) / 1000;
  if (patch.transition)
    scenes[index].transition = { ...scenes[index].transition, ...patch.transition };
  // Keep every transition inside its limits after any change.
  scenes.forEach((s, i) => {
    if (i === scenes.length - 1) s.transition = { type: 'cut', duration: 0 };
    else if (s.transition.type === 'cut') s.transition.duration = 0;
    else
      s.transition.duration = Math.min(
        Math.floor(transitionLimit(scenes, i) * 1000) / 1000,
        Math.round(Math.max(0.05, s.transition.duration || 0.4) * 1000) / 1000,
      );
  });
  const same = scenes.every(
    (s, i) =>
      s.duration === animation.scenes[i].duration &&
      s.transition.type === animation.scenes[i].transition.type &&
      s.transition.duration === animation.scenes[i].transition.duration,
  );
  if (same) delete next.scenes;
  else next.scenes = scenes;
  return next;
}
// Camera keys of a keyframed scene: {t, x, y, zoom, ease}, x and y the view centre as fractions
// of the world, zoom .5–4. Only films drawn on a wider world have a camera to move.
export const CAMERA_RANGE = { x: [0, 1], y: [0, 1], zoom: [0.5, 4] };
export function cameraAt(document, scene, t) {
  return timelinePlayer({
    scenes: [{ tracks: [], camera: document.timeline?.scenes[scene]?.camera || [] }],
  }).cameraAt(0, t);
}
export function setCameraKey(document, scene, key, oldTime = null) {
  const next = structuredClone(document),
    camera = next.timeline.scenes[scene].camera;
  let keys = oldTime === null ? camera : camera.filter((k) => k.t !== oldTime);
  keys = keys.filter((k) => Math.abs(k.t - key.t) > 0.00001);
  const clean = {
    t: key.t,
    x: Math.max(0, Math.min(1, key.x)),
    y: Math.max(0, Math.min(1, key.y)),
    zoom: Math.max(0.5, Math.min(4, key.zoom)),
    ease: key.ease,
  };
  next.timeline.scenes[scene].camera = [...keys, clean].sort((a, b) => a.t - b.t);
  return next;
}
export function deleteCameraKey(document, scene, time) {
  const next = structuredClone(document);
  next.timeline.scenes[scene].camera = next.timeline.scenes[scene].camera.filter(
    (k) => k.t !== time,
  );
  return next;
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
    if (name === '__proto__' || !name.trim() || name !== name.trim() || name.length > 60) fail();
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
  // Stored versions are capped at 600 kB; the document keeps room for the request around it.
  if (!input || input.schemaVersion !== 1 || JSON.stringify(input).length > 580000) fail();
  const added = input.added === undefined ? [] : validateAdded(input.added, animation);
  const allowed = animation.scenes.map((_, i) => filmLayers(artwork, animation, i, { added }));
  const native = (layer) => keyedNatively(animation.liveKeys, animation.timeline, layer);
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
        // The camera stays as generated, except on a wide-world film, where its keys may be edited.
        let camera = overlay ? [] : animation.timeline.scenes[i].camera;
        if (
          !overlay &&
          artwork.format === 'world-v2' &&
          JSON.stringify(scene.camera) !== JSON.stringify(camera)
        ) {
          if (!Array.isArray(scene.camera) || scene.camera.length > 100) fail();
          let last = -1;
          camera = scene.camera.map((k) => {
            if (
              !k ||
              !Number.isFinite(k.t) ||
              k.t < 0 ||
              k.t > animation.scenes[i].duration ||
              k.t <= last ||
              !EASINGS.includes(k.ease)
            )
              fail();
            last = k.t;
            for (const [prop, [min, max]] of Object.entries(CAMERA_RANGE))
              if (!Number.isFinite(k[prop]) || k[prop] < min || k[prop] > max) fail();
            return { t: k.t, x: k.x, y: k.y, zoom: k.zoom, ease: k.ease };
          });
        } else if (JSON.stringify(scene.camera) !== JSON.stringify(camera)) fail();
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
              overlay === native(layer) ||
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
        scene.tracks = scene.tracks.filter((t) => {
          const layer = allowed[i]?.find((l) => l.id === t.layer);
          return !layer || native(layer);
        });
    });
  const base = animation.timeline ? timeline(raw.timeline, false) : null;
  if (!animation.timeline && input.timeline !== null) fail();
  if (base)
    base.scenes.forEach((scene, i) => {
      for (const track of animation.timeline.scenes[i].tracks) {
        const layer = allowed[i].find((l) => l.id === track.layer);
        if (layer && !native(layer)) scene.tracks.push(structuredClone(track));
      }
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
    // The point the editor's scale and rotation turn around (fractions of the layer; centre by default).
    for (const k of ['pivotX', 'pivotY'])
      if (layer[k] !== undefined && layer[k] !== 0.5) {
        if (!Number.isFinite(layer[k]) || layer[k] < -1 || layer[k] > 2) fail();
        out[k] = Math.round(layer[k] * 10000) / 10000;
      }
    return out;
  });
  const audio = input.audio === undefined ? undefined : validateFilmAudio(input.audio);
  const params = input.params === undefined ? undefined : validateParams(input.params);
  let scenes;
  if (input.scenes !== undefined) {
    if (!Array.isArray(input.scenes) || input.scenes.length !== animation.scenes.length) fail();
    scenes = input.scenes.map((s, i) => {
      const [min, max] = sceneLengthRange(animation.scenes[i].duration),
        t = s?.transition;
      if (
        !Number.isFinite(s?.duration) ||
        s.duration < min ||
        s.duration > max ||
        !t ||
        !TRANSITIONS.includes(t.type) ||
        !Number.isFinite(t.duration) ||
        t.duration < 0
      )
        fail();
      return {
        duration: Math.round(s.duration * 1000) / 1000,
        transition: {
          type: t.type,
          duration: t.type === 'cut' ? 0 : Math.round(t.duration * 1000) / 1000,
        },
      };
    });
    scenes.forEach((s, i) => {
      if (
        i === scenes.length - 1
          ? s.transition.type !== 'cut'
          : s.transition.duration > transitionLimit(scenes, i) + 1e-6
      )
        fail();
    });
    if (
      scenes.every(
        (s, i) =>
          s.duration === animation.scenes[i].duration &&
          s.transition.type === animation.scenes[i].transition.type &&
          s.transition.duration === animation.scenes[i].transition.duration,
      )
    )
      scenes = undefined;
  }
  return {
    schemaVersion: 1,
    ...(animation.liveKeys === true ? { liveKeys: true } : {}),
    timeline: base,
    overlays,
    layers,
    ...(added.length ? { added } : {}),
    ...(scenes ? { scenes } : {}),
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
    dropped = new Set();
  let kept = 0;
  const carried = (saved?.added || []).filter((a) => animation.scenes[a.scene]);
  if (carried.length) {
    next.added = [
      ...(next.added || []).filter((a) => !carried.some((c) => c.id === a.id)),
      ...structuredClone(carried),
    ];
    kept += carried.length;
  }
  const allowed = animation.scenes.map((_, i) => filmLayers(artwork, animation, i, next));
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
      if (
        !layer ||
        keyedNatively(animation.liveKeys, animation.timeline, layer) ||
        !EDIT_PROPS.includes(track.prop)
      ) {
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

// Several keys at once. A pick names one key: {layer, prop, t}; the camera's keys use
// layer '' and prop 'camera'. `layers` are the scene's film layers (see filmLayers).
const CAMERA = 'camera';
function keysOf(document, scene, layers, pick) {
  if (pick.prop === CAMERA) return document.timeline?.scenes[scene]?.camera || [];
  const layer = layers.find((l) => l.id === pick.layer);
  if (!layer) return [];
  return (
    trackGroup(document, scene, layer).tracks.find(
      (t) => t.layer === pick.layer && t.prop === pick.prop,
    )?.keys || []
  );
}
export function pickedKeys(document, scene, layers, picks) {
  return picks
    .map((pick) => ({
      pick,
      key: keysOf(document, scene, layers, pick).find((k) => k.t === pick.t),
    }))
    .filter((p) => p.key);
}
// Moves every picked key by `delta` seconds, as a block that stays inside the scene.
export function moveFilmKeys(document, scene, layers, picks, delta, length) {
  const found = pickedKeys(document, scene, layers, picks);
  if (!found.length) return { document, picks };
  const first = Math.min(...found.map((f) => f.key.t)),
    last = Math.max(...found.map((f) => f.key.t));
  const shift = Math.max(-first, Math.min(length - last, delta)),
    round = (n) => Math.round(n * 1000) / 1000;
  let next = document;
  // Remove all picked keys first, then place them, so keys moving past each other never collide.
  for (const { pick } of found)
    next =
      pick.prop === CAMERA
        ? deleteCameraKey(next, scene, pick.t)
        : deleteFilmKey(
            next,
            scene,
            layers.find((l) => l.id === pick.layer),
            pick.prop,
            pick.t,
          );
  const moved = found.map(({ pick, key }) => ({ pick, key: { ...key, t: round(key.t + shift) } }));
  for (const { pick, key } of moved)
    next =
      pick.prop === CAMERA
        ? setCameraKey(next, scene, key)
        : setFilmKey(
            next,
            scene,
            layers.find((l) => l.id === pick.layer),
            pick.prop,
            key,
          );
  return { document: next, picks: moved.map(({ pick, key }) => ({ ...pick, t: key.t })), shift };
}
export function deleteFilmKeys(document, scene, layers, picks) {
  let next = document;
  for (const { pick } of pickedKeys(document, scene, layers, picks))
    next =
      pick.prop === CAMERA
        ? deleteCameraKey(next, scene, pick.t)
        : deleteFilmKey(
            next,
            scene,
            layers.find((l) => l.id === pick.layer),
            pick.prop,
            pick.t,
          );
  return next;
}
// Copied keys keep their spacing. Pasted at `at` seconds: onto `target` when they all came from
// one layer, otherwise back onto their own layers. Properties a layer cannot take are skipped.
export function copyFilmKeys(document, scene, layers, picks) {
  const found = pickedKeys(document, scene, layers, picks);
  if (!found.length) return null;
  const base = Math.min(...found.map((f) => f.key.t));
  return {
    keys: found.map(({ pick, key }) => ({
      layer: pick.layer,
      prop: pick.prop,
      dt: key.t - base,
      key: { ...key },
    })),
  };
}
export function pasteFilmKeys(document, scene, layers, clip, at, target, length) {
  const single = new Set(clip.keys.map((k) => k.layer)).size === 1;
  let next = document;
  const picks = [];
  for (const item of clip.keys) {
    const t = Math.round(Math.min(length, Math.max(0, at + item.dt)) * 1000) / 1000;
    if (item.prop === CAMERA) {
      if (!next.timeline) continue;
      next = setCameraKey(next, scene, { ...item.key, t });
      picks.push({ layer: '', prop: CAMERA, t });
      continue;
    }
    const layer = single && target ? target : layers.find((l) => l.id === item.layer);
    if (!layer) continue;
    const overlay = trackGroup(next, scene, layer) === next.overlays.scenes[scene];
    if (overlay && !EDIT_PROPS.includes(item.prop)) continue;
    next = setFilmKey(next, scene, layer, item.prop, { ...item.key, t });
    picks.push({ layer: layer.id, prop: item.prop, t });
  }
  return { document: next, picks };
}

// Ready-made moves applied at the playhead, relative to where the layer is at that moment:
// entrances end on the layer's own resting value, exits start from it. Keys land inside the
// scene (a move near the end starts earlier) and replace keys already at those times.
export const MOTION_PRESETS = {
  fadeIn: { name: 'Fade in', length: 0.5 },
  popIn: { name: 'Pop in', length: 0.45 },
  slideUp: { name: 'Slide up', length: 0.6 },
  slideIn: { name: 'Slide in', length: 0.6 },
  pulse: { name: 'Pulse', length: 0.4 },
  fadeOut: { name: 'Fade out', length: 0.5 },
};
export function applyMotionPreset(document, scene, layer, preset, time, length) {
  const spec = MOTION_PRESETS[preset];
  if (!spec) return { document, keys: [] };
  const t0 = Math.round(Math.max(0, Math.min(time, length - spec.length)) * 1000) / 1000,
    t1 = Math.round(Math.min(length, t0 + spec.length) * 1000) / 1000,
    mid = Math.round(((t0 + t1) / 2) * 1000) / 1000;
  const rest = (prop, t) => keyValue(document, scene, layer, prop, t),
    fit = (prop, v) => Math.max(TRACK_PROPS[prop][0], Math.min(TRACK_PROPS[prop][1], v));
  const moves = {
    fadeIn: [
      [
        'opacity',
        [
          [t0, 0, 'linear'],
          [t1, rest('opacity', t1), 'outCubic'],
        ],
      ],
    ],
    fadeOut: [
      [
        'opacity',
        [
          [t0, rest('opacity', t0), 'linear'],
          [t1, 0, 'inCubic'],
        ],
      ],
    ],
    popIn: [
      [
        'scaleX',
        [
          [t0, rest('scaleX', t1) * 0.6, 'linear'],
          [t1, rest('scaleX', t1), 'outBack'],
        ],
      ],
      [
        'scaleY',
        [
          [t0, rest('scaleY', t1) * 0.6, 'linear'],
          [t1, rest('scaleY', t1), 'outBack'],
        ],
      ],
      [
        'opacity',
        [
          [t0, 0, 'linear'],
          [mid, rest('opacity', t1), 'outCubic'],
        ],
      ],
    ],
    slideUp: [
      [
        'y',
        [
          [t0, rest('y', t1) + 0.08, 'linear'],
          [t1, rest('y', t1), 'outExpo'],
        ],
      ],
      [
        'opacity',
        [
          [t0, 0, 'linear'],
          [mid, rest('opacity', t1), 'outCubic'],
        ],
      ],
    ],
    slideIn: [
      [
        'x',
        [
          [t0, rest('x', t1) - 0.15, 'linear'],
          [t1, rest('x', t1), 'outExpo'],
        ],
      ],
      [
        'opacity',
        [
          [t0, 0, 'linear'],
          [mid, rest('opacity', t1), 'outCubic'],
        ],
      ],
    ],
    pulse: [
      [
        'scaleX',
        [
          [t0, rest('scaleX', t0), 'linear'],
          [mid, rest('scaleX', t0) * 1.12, 'outCubic'],
          [t1, rest('scaleX', t0), 'inOutCubic'],
        ],
      ],
      [
        'scaleY',
        [
          [t0, rest('scaleY', t0), 'linear'],
          [mid, rest('scaleY', t0) * 1.12, 'outCubic'],
          [t1, rest('scaleY', t0), 'inOutCubic'],
        ],
      ],
    ],
  }[preset];
  let next = document;
  const keys = [];
  for (const [prop, list] of moves)
    for (const [t, v, ease] of list) {
      next = setFilmKey(next, scene, layer, prop, {
        t,
        v: Math.round(fit(prop, v) * 10000) / 10000,
        ease,
      });
      keys.push({ layer: layer.id, prop, t });
    }
  return { document: next, keys };
}
