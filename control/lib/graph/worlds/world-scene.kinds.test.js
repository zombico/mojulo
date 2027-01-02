import { describe, expect, it } from 'vitest';

import { resolveWorldScene, WALK_KINDS } from './world-scene.js';
import { assessWorldTier } from './world-contract.js';
import { withPngPixels } from '../../util/png-pixels.fixture.js';

/**
 * Characterization net for the kind → assemble*Scene dispatch (world-scene-registry.plan.md).
 *
 * One row per dispatch arm: the minimal manifest that yields a non-null payload, snapshotted
 * as { title, hash } where hash is a stable STRUCTURAL hash of the payload (shape + stable
 * scalars; drifting geometry floats contribute presence only — see hashWalk — so the pin is
 * portable across V8/libm builds). Payloads are deterministic by the substrate's own invariant
 * (recipe → regenerated geometry, no RNG, no clock), so any snapshot diff during the registry
 * refactor is a transcription error by construction — a title typo, a dropped { ...manifest }
 * spread, time/sky not forwarded, a mis-dispatched kind.
 *
 * Kept after the refactor: it becomes the standing guard that a new kind's registry row
 * actually renders, and that shared-assembler edits change payloads consciously
 * (snapshot update = explicit acknowledgment).
 *
 * Re-pin log:
 *   - 2026-10-19 science worlds (CHANGELOG "Science worlds"): the classical-view arm (added the same day) re-based when
 *     its payload began carrying the film it proposes (`defaultShoot`) and the science block's film config, and again
 *     when the science readout became rows; the microscopic-view, quantum-view and relativistic-view arms added.
 *   - 2026-09-26 furniture audit (CHANGELOG-2.x.md "Furniture audit"): the floorplan arm's rows re-based —
 *     sealed rooms are doored, interior leaves park against the wall with panels and a handle,
 *     share-mode chairs / wall pieces / entry / storage / tabletop meshes changed on purpose.
 *   - room livability defaults (2026-09-25, CHANGELOG-2.x.md "Room livability"): condo-complex
 *     (wider hall runs, frontage-capped units with an entry doorway, a person-sized walker)
 *     and floorplan (base + dollhouse: bigger default footprint, 10 ft rooms, 4.5 ft halls,
 *     the corrected furnish orientation, a person-sized walker) re-based on purpose. Every
 *     other arm unchanged.
 */

// kind → minimal manifest. Bare { kind } wherever the assembler has full defaults; the
// exceptions document each kind's minimum viable recipe.
const FIXTURES = {
  planetary: { kind: 'planetary' },
  'molecule-view': { kind: 'molecule-view', atoms: [{ symbol: 'C', pos: [0, 0, 0] }, { symbol: 'O', pos: [1.2, 0, 0] }] },
  'dna-view': { kind: 'dna-view' },
  'energy-cycle': { kind: 'energy-cycle' },
  'dna-process': { kind: 'dna-process' },
  'cellular-view': { kind: 'cellular-view' },
  'atom-view': { kind: 'atom-view' },
  'mechanics-view': { kind: 'mechanics-view' },
  // a science world needs a model: one body under gravity is its smallest
  'classical-view': { kind: 'classical-view', model: { bodies: [{ id: 'ball', mass: 1, radius: 0.1, at: [0, 0, 1], v: [3, 0, 4] }], laws: [{ law: 'gravity-uniform' }], duration: 1 } },
  'microscopic-view': { kind: 'microscopic-view', model: { box: { size: ['5 µm', '5 µm', '5 µm'] }, species: [{ id: 'bead', radius: '0.2 µm', count: 10 }], laws: [{ law: 'brownian' }], duration: '1 s' } },
  'quantum-view': { kind: 'quantum-view', model: { system: 'decay', laws: [{ law: 'decay', half_life: '2 s' }], state: { nuclei: 20 }, duration: '4 s' } },
  'relativistic-view': { kind: 'relativistic-view', model: { system: 'clocks', laws: [{ law: 'schwarzschild', mass: '10 M☉' }, { law: 'clock', at: '100 km' }], duration: '1 ms' } },
  'orbit-view': { kind: 'orbit-view' },
  'comet-view': { kind: 'comet-view' },
  'field-view': { kind: 'field-view' },
  'fluid-view': { kind: 'fluid-view' },
  'ocean-view': { kind: 'ocean-view' },
  'gravity-wave-view': { kind: 'gravity-wave-view' },
  'parallel-transport-view': { kind: 'parallel-transport-view' },
  'windmill-view': { kind: 'windmill-view' },
  'double-slit-view': { kind: 'double-slit-view' },
  'black-hole-view': { kind: 'black-hole-view' },
  'saturn-view': { kind: 'saturn-view' },
  'galaxy-view': { kind: 'galaxy-view' },
  'star-birth-view': { kind: 'star-birth-view' },
  'pulsar-view': { kind: 'pulsar-view' },
  'plasma-globe-view': { kind: 'plasma-globe-view' },
  'lightning-storm-view': { kind: 'lightning-storm-view' },
  'wavepacket-view': { kind: 'wavepacket-view' },
  'fission-view': { kind: 'fission-view' },
  'cascade-view': { kind: 'cascade-view' },
  'fusion-view': { kind: 'fusion-view' },
  'cherenkov-view': { kind: 'cherenkov-view' },
  'reactor-view': { kind: 'reactor-view' },
  'atmosphere-view': { kind: 'atmosphere-view' },
  'transformer-view': { kind: 'transformer-view' },
  'vector-match-view': { kind: 'vector-match-view' },
  'transform-view': { kind: 'transform-view' },
  'field-flow-view': { kind: 'field-flow-view' },
  'surface-view': { kind: 'surface-view' },
  'series-view': { kind: 'series-view' },
  'probability-view': { kind: 'probability-view' },
  'complex-view': { kind: 'complex-view' },
  'trig-circle-view': { kind: 'trig-circle-view' },
  'pythagoras-view': { kind: 'pythagoras-view' },
  'quadratic-view': { kind: 'quadratic-view' },
  'complete-square-view': { kind: 'complete-square-view' },
  'conics-view': { kind: 'conics-view' },
  'derivative-view': { kind: 'derivative-view' },
  'ftc-view': { kind: 'ftc-view' },
  'fractal-city': { kind: 'fractal-city' },
  'condo-complex': { kind: 'condo-complex' },
  'school-complex': { kind: 'school-complex' },
  'transportation-hub': { kind: 'transportation-hub' },
  'subway-station': { kind: 'subway-station' },
  'subway-building': { kind: 'subway-building' },
  airport: { kind: 'airport', seed: 1, stands: 6 },
  floorplan: { kind: 'floorplan' },
  restaurant: { kind: 'restaurant' },
  store: { kind: 'store', card: 'bookstore' },
  mall: { kind: 'mall' },
  'vehicle-instance': { kind: 'vehicle-instance', type: 'airliner', decoration: { scheme: 'teal' } },
  workbench: { kind: 'workbench' },
  assembler: { kind: 'assembler' },
  'painted-landscape': { kind: 'painted-landscape', heartbeat: 'chop', splatch: 'verdure-trio' },
  controllable: { kind: 'controllable' },
  // the room FALLBACK arm (not a registry entry): any unrecognized kind falls through to
  // assembleRoomScene, which requires an eligible room manifest.
  room: { kind: 'room', cameraPrimitive: { kind: 'two-point' }, pureMandala: { room: {} } },
};

// FNV-1a over a stable (sorted-key) traversal — hashed incrementally so multi-MB payloads
// (condo-complex ≈ 74k faces) never materialize as one string.
const fnv = { h: 0 };
const mix = (state, str) => {
  let h = state;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
};
// STRUCTURAL content hash — portable across V8/libm builds by construction.
// The payload's geometry floats (face vertices, camera angles) are trig-derived and drift a few
// ULP across node/OS; worse, near-zero cancellation values (~1e-9) diverge in RELATIVE terms, so
// no significant-figure rounding rescues them. A full-value hash was therefore environment-specific
// (CI ran red on exactly this). So we hash STRUCTURE + stable scalars only: integers exactly
// (counts, indices, enum-ish), strings and booleans exactly (titles, colours, kinds), plus array
// lengths and object key-sets — but a non-integer number contributes only its PRESENCE ('float'),
// never its drifting value. This still catches everything this test exists to catch — a dropped
// { ...manifest } spread, a title typo, time/sky not forwarded, a mis-dispatched kind — while the
// emitted-output char-net (emit-channels.char et al.) stays the portable guard on the float geometry.
const hashWalk = (v, h) => {
  if (v === null || v === undefined) return mix(h, v === null ? 'null' : 'undef');
  const t = typeof v;
  // within 1e-9 of an integer reads as that integer: a cancellation residue (a normal's −9.98e-16) is exactly 0 on
  // another libm build, and an int/float flip would move the hash (cellular-view did, 2026-10-19)
  if (t === 'number') return mix(h, Number.isInteger(v) ? `int:${v};` : Math.abs(v - Math.round(v)) < 1e-9 ? `int:${Math.round(v) + 0};` : 'float;');
  if (t === 'boolean') return mix(h, `${t}:${v};`);
  if (t === 'string') return mix(h, `${t}:${withPngPixels(v)};`);   // a texture by its pixels: Node builds compress it differently
  if (t === 'function') return mix(h, 'fn;'); // payloads should not carry functions; hash presence only
  if (Array.isArray(v)) {
    h = mix(h, `[${v.length}`);
    for (const x of v) h = hashWalk(x, h);
    return mix(h, ']');
  }
  if (ArrayBuffer.isView(v)) return hashWalk([v.constructor.name, Array.from(v)], h);
  const keys = Object.keys(v).sort();
  h = mix(h, `{${keys.length}`);
  for (const k of keys) h = hashWalk(v[k], mix(h, `${k}:`));
  return mix(h, '}');
};
const payloadHash = (payload) => hashWalk(payload, 0x811c9dc5).toString(16).padStart(8, '0');

const sketch = (manifest) => ({ manifest, title: null });

describe('world-scene kinds — per-arm characterization', () => {
  // LOCAL-ONLY snapshot (skipped under CI). The complex generated kinds (planetary, orbit-view, …)
  // build geometry through threshold-based vertex/face decisions; a few payload coordinates are
  // near-zero cancellation values (~1e-9) that differ by V8 build, and when one straddles a
  // dedup/cull threshold the FACE COUNT itself flips — so even the structural hash (which already
  // drops float values) diverges across node/OS. The payload is deterministic within an environment
  // (the `resolves are deterministic` test below proves that, and runs on CI) — it is just not
  // portable BETWEEN environments. This pin stays a local transcription-error guard (dropped spread /
  // title typo / mis-dispatch); the emitted-output char-net (emit-channels.char et al.) is the
  // portable guard on the actual geometry.
  // re-pinned 2026-11-24 (1122-sim-fixing merging 1124-sol-geocubes): 'saturn-view' — the planet study's payload carries
  // the children of Sol (the Moon and Pluto, the close and ring passes behind a uniform its globe views never set, and a
  // raymarched study's own `minDistance`); every other arm unchanged.
  it.skipIf(process.env.CI)('every dispatch arm resolves its fixture to a stable { title, hash } snapshot', async () => {
    const rows = {};
    for (const [kind, manifest] of Object.entries(FIXTURES)) {
      const { payload } = await resolveWorldScene(sketch(manifest));
      expect(payload, `fixture for '${kind}' produced no payload`).toBeTruthy();
      // walkable kinds also pin the contract tier they DECLARE (world-contract-tiers W1): a
      // dropped `metersPerUnit`, a lost walk seat or a light channel that stops riding the
      // payload moves this cell in lib/, not an engine's eyes gate.
      const tier = WALK_KINDS.has(kind) ? assessWorldTier(payload, { walkable: true }).tier : undefined;
      rows[kind] = { title: payload.title ?? null, hash: payloadHash(payload), ...(tier !== undefined ? { tier } : {}) };
    }
    expect(rows).toMatchSnapshot();
  }, 120000);

  it('resolves are deterministic (same fixture twice → identical hash)', async () => {
    // spot-check across the calling-convention families rather than re-running all ~59:
    // view-convention, spread-convention, time/sky-forwarding, bespoke-options, async-textures, fallback.
    for (const kind of ['orbit-view', 'planetary', 'fractal-city', 'subway-building', 'workbench', 'room']) {
      const a = await resolveWorldScene(sketch(FIXTURES[kind]));
      const b = await resolveWorldScene(sketch(FIXTURES[kind]));
      expect(payloadHash(a.payload), `'${kind}' resolve is unstable across runs`).toBe(payloadHash(b.payload));
    }
  }, 60000);

  it('an unrecognized kind with no room-eligible manifest resolves to a null payload', async () => {
    const { payload, kind } = await resolveWorldScene(sketch({ kind: 'no-such-kind' }));
    expect(payload).toBeNull();
    expect(kind).toBe('no-such-kind');
  });

  it('viewOpts.view forwards into the floorplan arm (pinned: forwarding must survive the refactor)', async () => {
    const base = await resolveWorldScene(sketch(FIXTURES.floorplan));
    const dollhouse = await resolveWorldScene(sketch(FIXTURES.floorplan), { view: 'dollhouse' });
    // the two payloads need not differ in every field, but the resolve must not throw and
    // must keep producing a payload; pin both hashes so a dropped forwarding shows up.
    expect(base.payload).toBeTruthy();
    expect(dollhouse.payload).toBeTruthy();
    expect({ base: payloadHash(base.payload), dollhouse: payloadHash(dollhouse.payload) }).toMatchSnapshot();
  });
});

describe('world-scene kinds — side tables pinned as literals', () => {
  it('WALK_KINDS survives the derivation change bit-for-bit', () => {
    // re-pinned 2026-09-27 (retail concept cards): + 'mall', 'store' — two new walkable kinds, added
    // on purpose (the concourse / the shop floor walk like the restaurant); every prior kind unchanged.
    // re-pinned 2026-09-28 (terrain-world): + 'terrain' — a painted scene at real scale is walked by default.
    // re-pinned 2026-10-04 (sixth-gen composer): + 'stage' — a kit-built level is walked like the dungeon.
    // re-pinned 2026-10-05 (historic entries): + 'historic' — a culture's town and land are walked at street level.
    // re-pinned 2026-10-11 (geocube): + 'geocube' — a cube's room and island specimens are walked like the stage.
    // re-pinned 2026-10-11 (buildings as levels): + 'office' — a lobby and office floors over one core, walked like the mall.
    // re-pinned 2026-10-12 (heartbeat): + 'heartbeat' — a level's land as a greybox is walked the way it will be played.
    // re-pinned 2026-10-12 (city rails): + 'city' — a city plan's massing is walked from its core, the way a level will be.
    // re-pinned 2026-10-13 (driving primitives): + 'roadway' — a road built for driving, stood in at its driver's eye.
    // re-pinned 2026-10-14 (interior designer): + 'interior' — a room fitted out in its house is walked from its middle.
    // re-pinned 2026-10-14 (skyscape): + 'airspace' — a flight map is walked (and free-flown) from its runway's threshold.
    // re-pinned 2026-11-07 (1107-action-rpg merging 1105-rc): + 'map' — a glyph map (level/grid-scene.js) is walked from
    // its start, as a stage is; its kind came with the glyph maps and this pin had not been told.
    // re-pinned 2026-11-08 (1107-fg-remake): + 'greybox' — a level blocked out in boxes is walked on its floor.
    // re-pinned 2026-11-09 (1108-matter-science-views, 70b789814 "the experiment names the page"): the four science
    // worlds' rows only — each page is titled by its experiment (Ball: gravity, Bead: diffusion, …), not its scale; that
    // commit changed the titles and left this pin as it was.
    // Greybox supplies its own seat. A walk fallback would override an explicit opt-out.
    expect([...WALK_KINDS].sort()).toEqual([
      'airspace', 'city', 'condo-complex', 'dungeon', 'edifice', 'floorplan', 'fractal-city', 'geocube', 'heartbeat', 'historic', 'interior', 'koenigsberg', 'mall', 'map', 'math-structure',
      'office', 'painted-landscape', 'restaurant', 'roadway', 'room', 'school-complex', 'stage', 'store',
      'subway-building', 'subway-station', 'terrain', 'transportation-hub',
    ]);
  });

  it('the fog-capable kind set is exactly { fractal-city }', async () => {
    const withFog = await resolveWorldScene(sketch({ ...FIXTURES['fractal-city'], fog: true }));
    expect(withFog.payload.fog).toBeTruthy();
    // representative walkable-but-not-fog-capable kind: same flag, no effect.
    const notFog = await resolveWorldScene(sketch({ ...FIXTURES['transportation-hub'], fog: true }));
    expect(notFog.payload.fog).toBeUndefined();
  });
});

describe('world-scene kinds — floorplan `levels[]` routes to the house arm (paris-t4-stack)', () => {
  const STACK = {
    kind: 'floorplan', title: 'stack', width: 30, height: 20,
    levels: [
      { index: 0, height: 12, rooms: [{ x: 0, y: 0, w: 30, h: 20, glyph: 'L' }], doors: [] },
      { index: 1, height: 8, rooms: [{ x: 0, y: 0, w: 30, h: 20, glyph: 'B' }], doors: [] },
    ],
  };

  it('a levels[] manifest resolves to a multi-storey payload; the single floor keeps its arm', async () => {
    const stack = await resolveWorldScene(sketch(STACK));
    const single = await resolveWorldScene(sketch({ ...FIXTURES.floorplan, seed: 1 }));
    expect(stack.kind).toBe('floorplan');
    const top = (p) => Math.max(...p.faces.flatMap((f) => f.corners.map((c) => c[2])));
    // 12 ft ground + 1.1 slab + 8 ft upper ≈ 21.1; a single floor never reaches that
    expect(top(stack.payload)).toBeGreaterThan(20);
    expect(top(single.payload)).toBeLessThan(15);
    expect(stack.payload.metersPerUnit).toBe(single.payload.metersPerUnit);
  });
});

describe('world-scene kinds — floorplan `storeys: N` is the one-field stack (house-compose-language)', () => {
  const top = (p) => Math.max(...p.faces.flatMap((f) => f.corners.map((c) => c[2])));

  it('storeys: 2 routes to the house arm; absent and storeys: 1 render the single floor byte-identically', async () => {
    const base = { ...FIXTURES.floorplan, seed: 1, width: 40, height: 32 };
    const plain = await resolveWorldScene(sketch(base));
    const one = await resolveWorldScene(sketch({ ...base, storeys: 1 }));
    const two = await resolveWorldScene(sketch({ ...base, storeys: 2 }));
    const floors = await resolveWorldScene(sketch({ ...base, floors: 2 }));
    expect(JSON.stringify(one.payload)).toBe(JSON.stringify(plain.payload));
    expect(top(two.payload)).toBeGreaterThan(top(plain.payload) + 8);
    expect(two.payload.faces.length).toBeGreaterThan(plain.payload.faces.length);
    expect(JSON.stringify(floors.payload)).toBe(JSON.stringify(two.payload));
    expect(two.payload.metersPerUnit).toBe(plain.payload.metersPerUnit);
  });
});
