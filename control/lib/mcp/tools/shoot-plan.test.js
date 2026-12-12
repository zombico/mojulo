process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect, beforeEach } from 'vitest';
import { closeDb } from '@/lib/db/index';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { createShootPlanHandler, updateShootPlanHandler } from './shoot-plan.js';
import { forgeMotionHandler } from './motion.js';

// the plan is written through forge_motion's `shoot` (the door users ask by); the folded names still answer
const shoot = (ref, s) => forgeMotionHandler({ subject: { world_ref: ref }, shoot: s });

// the smallest world that resolves; the plan, not the world, is under test
const WORLD = { kind: 'css3d-turntable', shape: 'dodecahedron', color: '#7a5fad', surface: 'vexar' };
const PLAN = {
  cameras: [{ id: 'orbit', type: 'two-node', lens: '35mm', keys: [
    { t: 0, pos: [6, -6, 3], look_at: [0, 0, 0.5], ease: 'easy ease' },
    { t: 2, pos: [-6, -6, 4], poi: [0, 0, 0.5], ease: 'easy ease' },
  ] }],
};

beforeEach(() => {
  closeDb();
  SketchRepository.create({ ref: 'stage', title: 'stage', manifest: WORLD });
});

describe("forge_motion's shoot plan", () => {
  it('writes the plan onto the world and answers with the readout', async () => {
    const res = await shoot('stage', { plan: PLAN });
    expect(res.ok).toBe(true);
    expect(res.render).toMatch(/motion: 'plan'/);   // written, not rendered: the same call renders it with shot.motion 'plan'
    expect(res.world_url).toBe('/api/sketches/stage/world');
    expect(res.readout.duration_s).toBe(2);
    expect(res.readout.cameras[0]).toMatchObject({ id: 'orbit', type: 'two_node', lens_mm: [35, 35] });
    expect(res.readout.cameras[0].path_m).toBeGreaterThan(10);   // metres: this world is 1 m a unit
    const stored = SketchRepository.getByRef('stage').manifest;
    expect(stored.kind).toBe(WORLD.kind);
    expect(stored.shoot.cameras[0].keys[0].poi).toEqual([0, 0, 0.5]);   // stored canonical: look_at read as poi
  });

  it('edits op by op and says what each op did', async () => {
    await shoot('stage', { plan: PLAN });
    const res = await shoot('stage', { ops: [
      { op: 'set_key', camera: 'orbit', t: 2, lens: '85mm', ease: 'hold' },
      { op: 'add_shot', shot: { name: 'tight', camera: 'orbit', span: [1, 2] } },
    ] });
    expect(res.did).toHaveLength(2);
    expect(res.readout.cameras[0].lens_mm).toEqual([35, 85]);
    expect(res.readout.shots.map((s) => s.name)).toEqual(['orbit', 'tight']);
    const keys = SketchRepository.getByRef('stage').manifest.shoot.cameras[0].keys;
    expect(keys[1]).toMatchObject({ focal_mm: 85, ease: 'hold' });
  });

  it('a key framed in words is solved and stored with its words; a plan about nothing answers no composition', async () => {
    const res = await shoot('stage', { plan: { cameras: [{ id: 'cu', keys: [{ t: 0, frame: { on: [0, 0, 0], heading: 90, height: 1.75, size: 'mcu', side: 'three-quarter-left' } }] }] } });
    const key = SketchRepository.getByRef('stage').manifest.shoot.cameras[0].keys[0];
    expect(key.framing).toMatchObject({ size: 'mcu', side: 'three-quarter-left' });
    expect(key.pos[1]).toBeGreaterThan(0);   // in front of a figure facing +y
    expect(res.shoot?.composition ?? res.composition).toBeUndefined();
    const edited = await shoot('stage', { ops: [{ op: 'frame', camera: 'wide', t: 0, on: [0, 0, 0], size: 'ws' }] });
    expect(edited.did[0]).toMatch(/added camera wide/);
    expect(SketchRepository.getByRef('stage').manifest.shoot.cameras.map((c) => c.id)).toEqual(['cu', 'wide']);
  });

  it('a bad op names itself and leaves the stored plan alone', async () => {
    await shoot('stage', { plan: PLAN });
    const before = JSON.stringify(SketchRepository.getByRef('stage').manifest.shoot);
    await expect(shoot('stage', { ops: [{ op: 'ease', camera: 'orbit', ease: 'easy ease' }, { op: 'remove_key', camera: 'orbit', t: 9 }] }))
      .rejects.toThrow(/op 1 \(remove_key\): orbit: no key at 9s/);
    expect(JSON.stringify(SketchRepository.getByRef('stage').manifest.shoot)).toBe(before);
  });

  it('points the way when there is no plan or no world', async () => {
    await expect(shoot('stage', { ops: [{ op: 'set', fps: 30 }] })).rejects.toThrow(/shoot: \{ plan \}/);
    await expect(shoot('stage', { plan: PLAN, ops: [] })).rejects.toThrow(/pass one/);
    await expect(forgeMotionHandler({ shoot: { plan: PLAN } })).rejects.toThrow(/subject: \{ world_ref/);
    // another motion beside a plan is refused before anything is written, not written with its render dropped
    await expect(forgeMotionHandler({ subject: { world_ref: 'stage' }, shoot: { plan: PLAN }, shot: { motion: 'orbit' } })).rejects.toThrow(/its own call/);
    expect(SketchRepository.getByRef('stage').manifest.shoot).toBeUndefined();
    await expect(shoot('stage', 'a plan')).rejects.toThrow(/`shoot` is \{ plan \}/);
    SketchRepository.create({ ref: 'chart', title: 'chart', manifest: { title: 'c', viewBox: { width: 100, height: 100 }, stations: [] } });
    await expect(shoot('chart', { plan: PLAN })).rejects.toThrow(/not a 3D world/);
    const listing = await shoot('stage', {});   // no plan: what can be followed (nothing moves here)
    expect(listing.subjects.counts).toEqual({});
  });

  it('the folded names still answer by name, writing the same plan', async () => {
    await createShootPlanHandler({ ref: 'stage', plan: PLAN });
    const res = await updateShootPlanHandler({ ref: 'stage', ops: [{ op: 'set', fps: 30 }] });
    expect(res.ok).toBe(true);
    expect(SketchRepository.getByRef('stage').manifest.shoot.fps).toBe(30);
  });
});

it('refuses a scout combined with a write or render before changing the world', async () => {
  const scout = { on: 'walker:0' };
  await expect(shoot('stage', { scout, plan: PLAN })).rejects.toThrow(/scout/);
  await expect(forgeMotionHandler({ subject: { world_ref: 'stage' }, shoot: { scout }, shot: { motion: 'plan' } })).rejects.toThrow(/scout/);
  expect(SketchRepository.getByRef('stage').manifest.shoot).toBeUndefined();
});

it('solves framing words at the sheet aspect and preserves default framing', async () => {
  const plan = { cameras: [{ id: 'hero', keys: [{ t: 0, frame: { on: [0, 0, 0], size: 'fs' } }] }] };
  const write = async size => (await shoot('stage', { plan, size })).plan.cameras[0].keys[0].pos;
  const base = await write();
  expect(await write({ width: 640, height: 480 })).toEqual(base);
  expect(await write({ width: 360, height: 640 })).not.toEqual(base);
});
