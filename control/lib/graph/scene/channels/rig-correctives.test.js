import { expect, it } from 'vitest';
import { offsetScript, pageCorrectivePart, sampleOffsets } from './rig-correctives.js';
import { rigPreviewChannelScript } from './rig-preview.js';
import { controllableChannelScript, pageFigures } from './controllable/index.js';

const b64 = (a) => Buffer.from(a.buffer).toString('base64');
const part = {
  faces: 1, pos: b64(new Float32Array(9)), col: b64(new Uint8Array(9)),
  jnt: b64(new Uint8Array(12)), wgt: b64(Float32Array.from([1,0,0,0, 1,0,0,0, 1,0,0,0])),
  corrective: { i: b64(Uint32Array.of(2)), d: b64(Float32Array.of(0, 1, 0)) },
};
const targets = [{ w: 0.25 }];
const clip = { k: 2, cw: [0, 1], b: [0,0,0,1,0,0,0, 0,0,0,1,0,0,0] };

it('loops, clamps, crossfades and returns to rest when a track is missing', () => {
  const out = [];
  sampleOffsets(out, targets, clip, 0.75);
  expect(out).toEqual([0.5]);
  sampleOffsets(out, targets, { ...clip, once: true }, 1);
  expect(out).toEqual([1]);
  sampleOffsets(out, targets, clip, 0, clip, 0.5, 0.25);
  expect(out).toEqual([0.75]);
  sampleOffsets(out, targets, {}, 0);
  expect(out).toEqual([0.25]);
  expect(sampleOffsets(out, targets, null, 0)).toBe(false);
});

it('decodes dense and sparse page offsets without accumulating or changing export data', () => {
  const { bindOffsets, applyOffsets } = new Function(offsetScript(false) + 'return { bindOffsets, applyOffsets };')();
  for (const n of [1, 24]) {
    const row = new Float32Array(n * 3);
    row[1] = 1;
    const p = { corrective: { i: part.corrective.i, d: b64(row) } };
    const m = pageCorrectivePart(p).corrective;
    expect(!!m.z).toBe(n > 1);
    expect(p.corrective.d).toBe(b64(row));
    const pos = new Float32Array(9).fill(2), data = bindOffsets(m, pos, n);
    applyOffsets(data, [1], pos);
    applyOffsets(data, [0.5], pos);
    expect([...pos]).toEqual([2,2,2, 2,2,2, 2,2.5,2]);
  }
});

it('carries rigid corrective corners through preview and the gameplay skin without face tracks', async () => {
  const f = { rig: true, skinParts: true, bones: [{ id: 'hip', head: [0,0,0] }], parts: [part], clips: { squat: clip }, correctives: { targets } };
  const preview = rigPreviewChannelScript([{ figure: 'a' }], { a: f });
  const ent = [{ id: 'hero', pilotable: true, rule: { type: 'platform' }, transform: { pos: [0,0,0] }, body: { type: 'figure-rig', figure: 'a' } }];
  const game = controllableChannelScript(ent, null, { a: f });
  const g = pageFigures({ a: f }).figs.a;
  expect(g.clips.squat.cw).toEqual(clip.cw);
  expect(g.parts[0].corrective.i).toBe(part.corrective.i);
  expect(g.parts[0].corrective.d).toBeUndefined();
  for (const src of [game, preview]) {
    expect(src).toContain('function bindOffsets(');
    expect(() => new Function(src)).not.toThrow();
  }
  const THREE = await import('../../../../public/vendor/three/three.module.min.js');
  const scene = new THREE.Scene();
  const document = { createElement: () => ({ style: {}, addEventListener() {}, appendChild() {} }), body: { appendChild() {} } };
  const bytes = (s) => Uint8Array.from(Buffer.from(s, 'base64'));
  const step = new Function('THREE', 'scene', 'document', 'location', 'window', 'decodeU8', 'decodeF32',
    preview + '\nreturn stepRigPreview;')(THREE, scene, document, { search: '' }, {}, bytes, (s) => new Float32Array(bytes(s).buffer));
  const at = scene.children[0].children[0].geometry.getAttribute('position');
  step(1500);
  expect(at.getY(2)).toBe(1);
  step(3000);
  expect(at.getY(2)).toBe(0);
  expect(game).toContain('applyOffsets(part.data, rig.weights, part.at.array)');
});

it('welds only matching body and facial rows and keeps the original triangle order', () => {
  const row = (xs) => pageCorrectivePart({ corrective: {
    i: b64(Uint32Array.of(0, 1, 2)), d: b64(Float32Array.from(xs.flatMap((x) => [x, ...Array(71).fill(0)]))),
  } }).corrective;
  const corrective = row([1, 1, 2]);
  const pack = (morph) => pageFigures({ a: {
    rig: true, skinParts: true, correctives: { targets: Array(24).fill({ w: 0 }) },
    parts: [{ ...part, corrective, morph }],
  } }).figs.a.parts[0];
  const welded = pack(row([1, 1, 1]));
  expect(welded.n).toBe(2);
  expect(welded.idx).toBe(b64(Uint16Array.of(0, 0, 1)));
  expect(welded.corrective.i).toBe(b64(Uint32Array.of(0, 1)));
  expect(welded.corrective.z.u).toBe(b64(Uint16Array.of(0, 1)));
  expect(welded.morph.z.u).toBe(b64(Uint16Array.of(0, 0)));
  expect(pack(row([1, 2, 1])).n).toBe(3);
});

it('shares immutable offsets across actors and skips unrelated target changes', () => {
  const { bindOffsets, applyOffsets } = new Function(offsetScript(false) + 'return { bindOffsets, applyOffsets };')();
  const m = pageCorrectivePart({ corrective: { i: part.corrective.i, d: b64(Float32Array.of(0,1,0, 0,0,0)) } }).corrective;
  const cache = new WeakMap(), a = new Float32Array(9), b = new Float32Array(9).fill(2);
  const first = bindOffsets(m, a, 2, cache), second = bindOffsets(m, b, 2, cache);
  expect(first.values).toBe(second.values);
  expect(applyOffsets(first, [1, 0], a)).toBe(true);
  expect(applyOffsets(first, [1, 1], a)).toBe(false);
  expect(applyOffsets(second, [1, 1], b)).toBe(true);
  expect(b[7]).toBe(3);
  expect(applyOffsets(first, [0, 0], a)).toBe(true);
  expect(a[7]).toBe(0);
  expect(b[7]).toBe(3);
});
