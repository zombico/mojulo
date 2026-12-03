process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.MOJULO_OUTCOMES_DIR = mkdtempSync(path.join(os.tmpdir(), 'mojulo-import-outcomes-'));
import { describe, it, expect } from 'vitest';
import { mintSolidHandler } from './mint-solid.js';
import { createCharacterHandler } from './create-character.js';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { latestBoundMesh } from '@/lib/graph/scene/mesh-store.js';
import { WORLD_KINDS } from '@/lib/graph/worlds/world-kinds.js';
import { modelPack } from '@/lib/graph/worlds/controllable/model-figure.js';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene.js';
import { person, boxGlb } from '@/lib/graph/import/test-figures.js';

// files on this machine, as a person brings them: a crate as an OBJ in centimetres, a person in a T as a GLB
const dir = mkdtempSync(path.join(os.tmpdir(), 'mojulo-import-files-'));
const crate = path.join(dir, 'crate.obj');
writeFileSync(crate, ['v 0 0 0', 'v 50 0 0', 'v 50 50 0', 'v 0 50 0', 'v 0 0 50', 'v 50 0 50', 'v 50 50 50', 'v 0 50 50',
  'f 1 2 3 4', 'f 5 8 7 6', 'f 1 5 6 2', 'f 2 6 7 3', 'f 3 7 8 4', 'f 4 8 5 1'].join('\n'));
const man = path.join(dir, 'man.glb');
writeFileSync(man, person());
const block = path.join(dir, 'block.glb');
writeFileSync(block, boxGlb([[0, 0, 0, 1, 1, 1]]));

describe('mint_solid({ kind: \'model\' }): an object made elsewhere', () => {
  it('reads the file, mints a model row of what was decided, and binds the file to it', async () => {
    const out = await mintSolidHandler({ kind: 'model', spec: { from: crate, units: 'cm', licence: 'CC0-1.0' }, ref: 'imp_crate' });
    expect(out.ok).toBe(true);
    const row = SketchRepository.getByRef('imp_crate');
    expect(row.manifest).toMatchObject({ kind: 'model', units: 'm', import: { file: 'crate.obj', format: 'obj', units: 'cm', class: 'prop', rig: 'none', licence: { name: 'CC0-1.0', basis: 'stated' } } });
    expect(row.manifest.import.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(out.import.stands).toBe('0.5 × 0.5 × 0.5 m');
    const slot = latestBoundMesh('imp_crate');
    expect(JSON.parse(readFileSync(slot.sidecarPath, 'utf8'))).toMatchObject({ source: 'import', scale_applied: 0.01, source_units: 'cm' });
    // its World: the studio, the crate in metres
    const scene = await WORLD_KINDS.model.resolve(row.manifest, { ref: 'imp_crate', title: 'crate' });
    const zs = scene.faces.filter((f) => f.group === 'model').flatMap((f) => f.corners.map((c) => c[2]));
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.5, 3);
  });

  it('advises an object read past a house or under a hand, and a stated height stands it that tall', async () => {
    // (the crate's OBJ says nothing of its unit: read as metres it is 50 m across, and centimetres bring it in)
    const loose = await mintSolidHandler({ kind: 'model', spec: { from: crate } });
    expect(loose.import.warnings.join(' ')).toMatch(/its size: its largest side reads 50 m, past a house's 20 m; as cm it is 0\.5 m/);
    expect(loose.import.stands).toBe('50 × 50 × 50 m');
    // (said how tall it stands, the file's numbers are scaled to it, and nothing is advised)
    const sized = await mintSolidHandler({ kind: 'model', spec: { from: crate, height: 0.5 }, ref: 'imp_crate_sized' });
    expect(sized.import.warnings ?? []).not.toEqual(expect.arrayContaining([expect.stringMatching(/its size/)]));
    expect(sized.import).toMatchObject({ stands: '0.5 × 0.5 × 0.5 m', height: 0.5, sizedTo: 0.5 });
    expect(JSON.parse(readFileSync(latestBoundMesh('imp_crate_sized').sidecarPath, 'utf8')).scale_applied).toBeCloseTo(0.01, 6);
    // (a unit stated is the person's word too: nothing advised)
    const said = await mintSolidHandler({ kind: 'model', spec: { from: crate, units: 'm' } });
    expect((said.import.warnings ?? []).join(' ')).not.toMatch(/its size/);
  });

  it('refuses a URL, naming the step that brings the file here', async () => {
    await expect(mintSolidHandler({ kind: 'model', spec: { from: 'https://example.test/a.glb' } })).rejects.toThrow(/is a URL: mojulo reads a file on this machine/);
  });
});

describe('create_character({ from }): a character made elsewhere', () => {
  it('fits an unrigged person onto the vajra, gates it, and a world plays it by modelRef', async () => {
    const out = await createCharacterHandler({ from: man, ref: 'imp_man' });
    expect(out.ok).toBe(true);
    expect(out.import).toMatchObject({ class: { is: 'body' }, rig: { how: 'auto', bones: 21 }, gate: { verdict: 'pass' } });
    expect(SketchRepository.getByRef('imp_man').manifest.import).toMatchObject({ class: 'body', rig: 'auto' });
    expect(out.next.reason).toMatch(/modelRef: 'imp_man'/);
    expect(out.next.reason).toMatch(/eyes gate is the person's/);
    const pack = await modelPack('hero', 'imp_man');
    expect(pack.bones.map((b) => b.id)).toEqual(expect.arrayContaining(['pelvis', 'handL', 'footR']));
    expect(pack.figH).toBeCloseTo(1.8, 1);
  });

  it('refuses a prop as a character, naming the object door, and a spec beside a file', async () => {
    await expect(createCharacterHandler({ from: block })).rejects.toThrow(/reads as a prop.*mint_solid\(\{ kind: 'model'/);
    await expect(createCharacterHandler({ from: man, spec: { cast: 'male' } })).rejects.toThrow(/takes from, as\?, height\?/);
    await expect(createCharacterHandler({ from: man, as: 'animal' })).rejects.toThrow(/`as: 'hero'`.*`as: 'mascot'`/);
  });
});

describe('a model made elsewhere placed in a piloted blockout', () => {
  it('stands as scenery walked through, or `solid` as a box of its placed bounds the hero is stopped by', async () => {
    await mintSolidHandler({ kind: 'model', spec: { from: block }, ref: 'imp_block' });
    const hero = { id: 'hero', pilotable: true, transform: { pos: [0, -4, 0.2] }, rule: { type: 'platform', collideRadius: 0.3 }, body: { type: 'mesh', shape: 'box', size: [0.5, 0.5, 1.7], color: '#c33' } };
    const level = (prop) => ({ manifest: { kind: 'greybox', blocks: [{ at: [0, 0, 0], size: [10, 10, 0.2] }], entities: [hero], figures: { prop } }, title: null });
    const placed = { meshRef: 'imp_block', transform: { pos: [2, 1, 0.2], scale: 2 } };
    const loose = (await resolveWorldScene(level(placed))).payload;
    expect(loose.faces.some((f) => f.group === 'mesh:prop')).toBe(true);
    expect(loose.colliders.map((c) => c.of)).toEqual(['floor']);
    const { colliders } = (await resolveWorldScene(level({ ...placed, solid: true }))).payload;
    const box = colliders.find((c) => c.of === 'mesh:prop');
    // (the 1 m cube, scaled twice, stands 2 m every way, on the floor where it was placed)
    expect(box.max.map((v, k) => v - box.min[k])).toEqual([2, 2, 2]);
    expect(box.min[2]).toBeCloseTo(0.2, 3);
    await expect(resolveWorldScene(level({ ...placed, solid: 'yes' }))).rejects.toThrow(/figures\.prop\.solid is true/);
  });
});
