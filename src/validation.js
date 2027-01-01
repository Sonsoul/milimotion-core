import { EASINGS, TRACK_PROPS } from './timelinePlayer.js';
import { CAMERA_RANGE } from './filmEdits.js';

const inRange = (value, [lo, hi]) => Number.isFinite(value) && value >= lo && value <= hi;
function check(ok, path) {
  if (!ok) throw new TypeError('Invalid timeline at ' + path);
}

// Copy only the supported numeric channels. Use with parsed JSON, before sampling.
export function validateTimeline(input) {
  check(Array.isArray(input?.scenes) && inRange(input.scenes.length, [1, 128]), 'scenes');
  let remaining = 50000;
  function keys(data, path, channels, allowEmpty = false) {
    check(Array.isArray(data) && inRange(data.length, [allowEmpty ? 0 : 1, 500]), path);
    remaining -= data.length;
    check(remaining >= 0, 'total key count');
    let previous = -1;
    return Array.from(data, (k, i) => {
      const at = path + '[' + i + ']';
      check(Number.isFinite(k?.t) && k.t >= 0 && k.t > previous, at + '.t');
      check(EASINGS.includes(k.ease), at + '.ease');
      previous = k.t;
      const out = { t: k.t, ease: k.ease };
      for (const [channel, range] of Object.entries(channels)) {
        check(inRange(k[channel], range), at + '.' + channel);
        out[channel] = k[channel];
      }
      return out;
    });
  }
  return {
    scenes: Array.from(input.scenes, (scene, i) => {
      const path = 'scenes[' + i + ']';
      check(Array.isArray(scene?.tracks) && scene.tracks.length <= 512, path + '.tracks');
      const camera = keys(scene.camera, path + '.camera', CAMERA_RANGE, true);
      const seen = new Set();
      const tracks = Array.from(scene.tracks, (track, j) => {
        const at = path + '.tracks[' + j + ']';
        check(
          typeof track?.layer === 'string' &&
            track.layer.length <= 128 &&
            track.layer.trim().length,
          at + '.layer',
        );
        check(
          typeof track.prop === 'string' && Object.hasOwn(TRACK_PROPS, track.prop),
          at + '.prop',
        );
        const id = track.layer + ':' + track.prop;
        check(!seen.has(id), at + ' (duplicate track)');
        seen.add(id);
        return {
          layer: track.layer,
          prop: track.prop,
          keys: keys(track.keys, at + '.keys', { v: TRACK_PROPS[track.prop] }),
        };
      });
      return { camera, tracks };
    }),
  };
}
