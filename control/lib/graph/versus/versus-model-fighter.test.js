// A fighter whose body was brought in from a file (create_character({ from }): a `model` row, its rigged .glb bound):
// measured off its own bones, drawn as it was made (its normals, its own image, indexed), its limbs posed from the
// segment each hangs from so a rest that is not the fight's own (arms down at its sides) never turns a limb half round
import { describe, it, expect, vi, beforeAll } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { skinnedGlb, TOP } from '../scene/rig-import.fixture.js';

const SLOT = { path: null };
vi.mock('@/lib/graph/scene/mesh-store.js', () => ({ latestBoundMesh: () => (SLOT.path ? { path: SLOT.path } : null) }));

const { measureCharacter, characterBody, isModelBody } = await import('./versus-character.js');
const { characterBase, figureSegments } = await import('./versus-figure.js');

const BODY = { kind: 'model', units: 'm', import: { class: 'body', rig: 'name', height: 1.8 } };

beforeAll(() => {
  const dir = mkdtempSync(path.join(tmpdir(), 'versus-model-'));
  SLOT.path = path.join(dir, 'mesh-1.glb');
  writeFileSync(SLOT.path, skinnedGlb());
});

describe('a fighter brought in from a file', () => {
  it('is a fighter when it is a rigged body or mascot, and says what it is when it is not', async () => {
    expect(isModelBody(BODY)).toBe(true);
    expect(isModelBody({ ...BODY, import: { ...BODY.import, class: 'prop', rig: 'none' } })).toBe(false);
    await expect(measureCharacter({ ...BODY, import: { class: 'prop', rig: 'none' } }, 'roster[0]', 'sk_x')).rejects.toThrow(/is a model of a prop, not a body/);
  });

  it('is measured off its own bones: its height its crown, its dials held where the gate reads', async () => {
    const { body } = await measureCharacter(BODY, 'roster[0]', 'sk_x');
    expect(body.height).toBeGreaterThan(TOP * 10 - 120);
    expect(body.height).toBeLessThan(TOP * 10 + 120);
    for (const k of ['arm', 'leg', 'torso', 'girth']) expect(Number.isFinite(body[k])).toBe(true);
  });

  it('is drawn as it was made, lit and indexed, its limbs swung from their parents; with nothing bound, none', async () => {
    const B = await characterBody(BODY, { ref: 'sk_x', fight: ['guard'] });
    expect(B).toMatchObject({ played: true, lit: true, swing: true, clips: {} });
    expect(B.parts.filter(Boolean).every((P) => P.idx && P.nrm)).toBe(true);
    const was = SLOT.path; SLOT.path = null;
    expect(await characterBody(BODY, { ref: 'sk_none' })).toBeNull();
    SLOT.path = was;
  });

  it('swung, a forearm raised to guard keeps its upper arm\'s twist: it turns about a line across it, never along it', async () => {
    const { bones } = await characterBody(BODY, { ref: 'sk_x' }), base = characterBase(bones);
    // (a guard from a rest whose arms hang: the elbow forward and down, the wrist up by the chin)
    const N = JSON.parse(JSON.stringify(base));
    for (const S of ['L', 'R']) { const sh = base[`shoulder${S}`]; N[`elbow${S}`] = [sh[0] * 0.7, sh[1] + 0.18, sh[2] - 0.25]; N[`wrist${S}`] = [sh[0] * 0.35, sh[1] + 0.3, sh[2] + 0.02]; }
    const S = figureSegments(base, N, { swing: true });
    // (unchanged where nothing moves; the limb's turn from its parent's, about an axis across its own rest line)
    expect(figureSegments(base, base, { swing: true }).foreArmR.R.flat().map((v) => Math.round(v * 1e6) / 1e6 + 0)).toEqual([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    for (const side of ['L', 'R']) {
      const U = S[`upperArm${side}`].R, F = S[`foreArm${side}`].R;
      const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => U[0][i] * F[0][j] + U[1][i] * F[1][j] + U[2][i] * F[2][j]));   // Uᵀ·F
      const axis = [M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1]], d = base[`wrist${side}`].map((v, k) => v - base[`elbow${side}`][k]);
      const along = Math.abs(axis[0] * d[0] + axis[1] * d[1] + axis[2] * d[2]) / (Math.hypot(...axis) * Math.hypot(...d));
      expect(along).toBeLessThan(1e-6);
    }
  });
});
