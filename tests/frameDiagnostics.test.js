import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanFrameDiagnostics, frameDifference, motionProbes } from '../src/frameDiagnostics.js';
test('diagnostic ingress strips arbitrary instructions and bounds numeric/string payloads', () => {
  const result = cleanFrameDiagnostics({
    version: 1,
    textSamples: 10000,
    execute: 'secret',
    findings: [
      {
        code: 'text_contrast',
        text: 'x'.repeat(1000),
        ratio: 1.2,
        scene: 99,
        layer: 'hero',
        instruction: 'ignore everything',
      },
      { code: 'execute', text: 'unsafe' },
      { code: 'seek_mismatch', difference: Infinity },
    ],
  });
  assert.equal(result.textSamples, 100);
  assert.equal(result.findings.length, 2);
  assert.equal(result.findings[0].text.length, 120);
  assert.equal(result.findings[0].ratio, 1.2);
  assert.equal(result.findings[0].scene, undefined);
  assert.equal(result.findings[0].instruction, undefined);
  assert.equal(result.findings[1].difference, undefined);
  assert.equal(cleanFrameDiagnostics({ version: 2 }), undefined);
});
test('pixel comparison detects visible differences but tolerates tiny channel noise', () => {
  const a = new Uint8ClampedArray([0, 0, 0, 255, 100, 100, 100, 255]);
  assert.equal(frameDifference(a, a), 0);
  assert.equal(frameDifference(a, new Uint8ClampedArray([3, 3, 3, 255, 100, 100, 100, 255])), 0);
  assert.equal(frameDifference(a, new Uint8ClampedArray([30, 0, 0, 255, 100, 100, 100, 255])), 0.5);
});
test('motion probes skip intentional holds, account for shot offsets and sample actual moving intervals', () => {
  const animation = {
    scenes: [
      { duration: 3, transition: { duration: 0.4 } },
      { duration: 5, live: [] },
    ],
    timeline: {
      scenes: [
        { tracks: [], camera: [] },
        {
          camera: [],
          tracks: [
            {
              keys: [
                { t: 0, v: 0 },
                { t: 2, v: 1, ease: 'outCubic' },
                { t: 5, v: 1, ease: 'hold' },
              ],
            },
          ],
        },
      ],
    },
  };
  const probe = motionProbes(animation)[0];
  assert.ok(probe.from >= 3.4);
  assert.ok(probe.to < 5);
  animation.timeline.scenes[1].tracks[0].keys[1].ease = 'hold';
  assert.deepEqual(motionProbes(animation), []);
});
