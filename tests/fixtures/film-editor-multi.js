// A hand-authored three-scene fixture with two transitions and a wide camera.
export function multiSceneFilm() {
  const artwork = {
    title: 'Editor QA',
    format: 'world-v2',
    scenes: [
      {
        name: 'Title',
        layers: [
          { id: 'sky', name: 'Background' },
          { id: 'title', name: 'Title' },
          { id: 'card', name: 'Ready card' },
        ],
      },
      {
        name: 'Journey',
        world: { width: 2, height: 1 },
        layers: [
          { id: 'sky', name: 'Background' },
          { id: 'hills', name: 'Hills' },
          { id: 'sun', name: 'Sun' },
        ],
      },
      { name: 'Close', layers: [{ id: 'sky', name: 'Background' }] },
    ],
  };
  const animation = {
    title: 'Editor QA',
    scenes: [
      { name: 'Title', duration: 3, transition: { type: 'crossfade', duration: 0.6 }, live: [] },
      { name: 'Journey', duration: 4, transition: { type: 'wipe-left', duration: 0.5 }, live: [] },
      {
        name: 'Close',
        duration: 3,
        transition: { type: 'cut', duration: 0 },
        live: [
          { id: 'badge', name: 'Badge', after: 'sky', replaces: '' },
          { id: 'headline', name: 'Headline', after: '', replaces: '' },
        ],
      },
    ],
    timeline: {
      scenes: [
        {
          camera: [],
          tracks: [
            {
              layer: 'title',
              prop: 'y',
              keys: [
                { t: 0, v: 0.08, ease: 'linear' },
                { t: 0.9, v: 0, ease: 'outCubic' },
              ],
            },
            {
              layer: 'title',
              prop: 'opacity',
              keys: [
                { t: 0, v: 0, ease: 'linear' },
                { t: 0.7, v: 1, ease: 'outCubic' },
              ],
            },
            {
              layer: 'card',
              prop: 'scaleX',
              keys: [
                { t: 0.6, v: 0.6, ease: 'linear' },
                { t: 1.4, v: 1, ease: 'outBack' },
              ],
            },
            {
              layer: 'card',
              prop: 'scaleY',
              keys: [
                { t: 0.6, v: 0.6, ease: 'linear' },
                { t: 1.4, v: 1, ease: 'outBack' },
              ],
            },
          ],
        },
        {
          camera: [
            { t: 0, x: 0.25, y: 0.5, zoom: 1, ease: 'linear' },
            { t: 4, x: 0.75, y: 0.5, zoom: 1.15, ease: 'inOutCubic' },
          ],
          tracks: [
            {
              layer: 'sun',
              prop: 'y',
              keys: [
                { t: 0, v: 0.12, ease: 'linear' },
                { t: 3, v: 0, ease: 'outCubic' },
              ],
            },
          ],
        },
        { camera: [], tracks: [] },
      ],
    },
  };
  return { ratio: '16:9', artwork, animation };
}
