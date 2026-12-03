import { describe, it, expect } from 'vitest';
import { assembleStageScene, planStage, buildStageGeometry } from './stage.js';
import { placeThings, DOODAD_KINDS } from './props.js';
import { cryptTomb, ivyGrowth, accentWall } from './crypt.js';
import { normalizeTileSpec, tileFamilyOf } from './tile-specs.js';
import { surfaceTexture, BRICK_BONDS, FRIEZE_PATTERNS } from '../landscape/surface-textures.js';
import { resolveFire } from '../fire/fire.js';
import { emitThreeWorld } from '../scene/scene-three.js';
import { starter } from './entries.js';
import { DMC3_STUDY } from './stage.test.js';

const CRYPT = { ...DMC3_STUDY, reference: 'gothic-night' };
const B = { gen: 'stone-brick', stone: [150, 128, 104], mortar: [70, 60, 50], rows: 6, cols: 4 };

describe('variety: bonds, cells and bands are tiles of their own', () => {
  it('every bond paints its own tile; the running bond, asked for by name, is the old tile byte for byte', () => {
    const tiles = BRICK_BONDS.map((bond) => surfaceTexture(`${tileFamilyOf({ ...B, bond })}-a`));
    expect(new Set(tiles).size).toBe(BRICK_BONDS.length);
    expect(surfaceTexture(`${tileFamilyOf({ ...B, bond: 'running' })}-a`)).toBe(surfaceTexture(`${tileFamilyOf(B)}-a`));
    expect(() => normalizeTileSpec({ ...B, bond: 'zigzag' })).toThrow(/one of running/);
  });
  it('a frieze is a small pattern, one tile per pattern', () => {
    const t = FRIEZE_PATTERNS.map((pattern) => surfaceTexture(`${tileFamilyOf({ gen: 'frieze', pattern, ground: [90, 90, 90], figure: [160, 160, 160] })}-a`));
    expect(new Set(t).size).toBe(FRIEZE_PATTERNS.length);
  });
});

describe('variety: earth, ivy and the motif band on the stage', () => {
  it('earth blends dirt into the floor, more as the dial rises; none at 0', () => {
    const at = (earth) => assembleStageScene({ ...CRYPT, earth }).faces.filter((f) => f.group === 'stage:earth').length;
    expect(at(0)).toBe(0);
    expect(at(0.8)).toBeGreaterThan(at(0.2));
    expect(() => planStage({ ...CRYPT, earth: 2 })).toThrow(/earth is a number/);
  });
  it('ivy roots at the plinth and climbs, its mass at the foot; never on the accent wall', () => {
    const plan = planStage({ ...CRYPT, ivy: 1 }), geom = buildStageGeometry(plan), tomb = cryptTomb(plan);
    const tc = [tomb.corners.reduce((a, c) => a + c[0], 0) / 4, tomb.corners.reduce((a, c) => a + c[1], 0) / 4], acc = accentWall(plan, geom.pilasters, tc);
    const ivy = ivyGrowth(plan, geom.pilasters, acc, 1, [0.5, 0.6, 0.5]);
    expect(ivy.length).toBeGreaterThan(0);
    for (const f of ivy) {
      expect(f.texture).toBe('card:ivy');
      expect(f.corners[0][2]).toBeGreaterThan(f.corners[2][2]);   // laid upside down: the card's foot (its mass) is the low edge
      expect(f.normal[0] === acc.F.N[0] && f.normal[1] === acc.F.N[1] && Math.abs((f.corners[0][0] - acc.F.o[0]) * acc.F.N[0] + (f.corners[0][1] - acc.F.o[1]) * acc.F.N[1]) < 0.1).toBe(false);
    }
  });
  it('a kit\'s motif runs as a band on its plinth or cornice', () => {
    const bands = assembleStageScene(CRYPT).faces.filter((f) => f.group === 'stage:motif-band');
    expect(bands.length).toBeGreaterThan(0);
    expect(Math.max(...bands.flatMap((f) => f.corners.map((c) => c[2])))).toBeLessThan(planStage(CRYPT).kit.plinth.h);   // the crypt's own runs on the plinth
  });
});

describe('variety: doodads and set pieces', () => {
  it('two doodads never stand within 2.5 m unless a corner gathers them on purpose', () => {
    const plan = planStage({ ...starter('gothic-stone'), reference: 'gothic-night' }), geom = buildStageGeometry(plan);
    for (const clusters of [0, 2]) {
      const t = placeThings(plan, geom.pilasters, { kinds: ['crate', 'barrel', 'boulder', 'stones', 'debris'], share: 0.9, clusters }), dd = t.filter((x) => DOODAD_KINDS.includes(x.kind));
      for (let i = 0; i < dd.length; i++) for (let j = i + 1; j < dd.length; j++) {
        if (Math.hypot(dd[i].p[0] - dd[j].p[0], dd[i].p[1] - dd[j].p[1]) < 2.5) expect(dd[i].cluster && dd[i].cluster === dd[j].cluster).toBeTruthy();
      }
      expect(new Set(t.filter((x) => x.cluster).map((x) => x.cluster)).size).toBeLessThanOrEqual(clusters);
    }
  });
  it('each set piece stands in the last room and declares itself the focus', () => {
    for (const kind of ['tomb', 'open-tomb', 'altar', 'well']) {
      const plan = planStage(CRYPT), p2 = { ...plan, kit: { ...plan.kit, dress: { ...plan.kit.dress, tomb: { ...plan.kit.dress.tomb, kind } } } };
      const { faces } = cryptTomb(p2);
      expect(faces.length).toBeGreaterThan(10);
      expect(faces.every((f) => f.group.startsWith('stage:focus'))).toBe(true);
    }
  });
});

describe('variety: height and atmosphere', () => {
  it('lift raises every room to the half metre; out of range is refused', () => {
    expect(planStage({ ...CRYPT, lift: 1.3 }).rooms.map((r) => r.h)).toEqual([11.5, 6.5]);
    expect(() => planStage({ ...CRYPT, lift: 3 })).toThrow(/lift is a number/);
  });
  it('fog thickens the haze, dust adds motes, flicker paces the live torches; absent, none of it', () => {
    const plain = assembleStageScene({ ...CRYPT, fire: true }), A = assembleStageScene({ ...CRYPT, fire: true, atmosphere: { fog: 2, dust: 0.5, flicker: 0.3 } });
    expect(A.haze.density).toBeCloseTo(plain.haze.density * 2, 5);
    expect(plain.motes).toBeUndefined();
    expect(A.motes.count).toBeGreaterThan(0);
    expect(A.fireSources.every((s) => s.pace === 0.3)).toBe(true);
    expect(emitThreeWorld({ ...A, inline: true })).toContain('motes: dust hanging in the air');
    expect(emitThreeWorld({ ...plain, inline: true })).not.toContain('motes: dust hanging in the air');
    expect(() => planStage({ ...CRYPT, atmosphere: { dust: 4 } })).toThrow(/atmosphere.dust/);
  });
  it('a plot room\'s great window: large on its far wall, its light the room\'s backdrop, its shaft through the air to the floor; absent, the moonlit slit and no shaft', () => {
    const room = CRYPT.rooms.at(-1).id, base = { ...CRYPT, plot: { [room]: { cold: 1 } } };
    const W = { ...CRYPT, plot: { [room]: { window: { w: 3, h: 4, strength: 2, color: '#dfe6ef' } } } };
    const slit = assembleStageScene(base), great = assembleStageScene(W);
    const win = (X) => X.faces.filter((f) => f.group === 'stage:window');
    // (its width along the wall: the great window's, not the slit's)
    const span = (X) => { const c = win(X).flatMap((f) => f.corners); return Math.max(...[0, 1].map((k) => Math.max(...c.map((p) => p[k])) - Math.min(...c.map((p) => p[k])))); };
    expect(span(great)).toBeGreaterThan(span(slit) * 3);
    expect(slit.shafts).toBeUndefined();
    expect(great.shafts).toHaveLength(1);
    const [S] = great.shafts;
    // (from the opening down to the floor, the upper corners landing farther in)
    expect(S.a.every((p) => p[2] > 0.5)).toBe(true);
    expect(S.b.every((p) => p[2] < 0.1)).toBe(true);
    expect(emitThreeWorld({ ...great, inline: true })).toContain("shafts: a great window's light through the air");
    // (light in the air, never footing: the ground's probe takes no ray off it)
    expect(emitThreeWorld({ ...great, inline: true })).toContain('mesh.frustumCulled = false; mesh.raycast = function () {}; scene.add(mesh);');
    expect(emitThreeWorld({ ...slit, inline: true })).not.toContain('shafts: a great window');
    expect(() => planStage({ ...CRYPT, plot: { [room]: { window: { w: 30, h: 4 } } } })).toThrow(/window is/);
  });
  it('a plot room\'s designed floor: a course, a walk to the far wall, a medallion and ledger stones laid flat over it; absent, the floor as it was', () => {
    const room = CRYPT.rooms.at(-1).id;
    const plain = assembleStageScene(CRYPT), D = assembleStageScene({ ...CRYPT, plot: { [room]: { floor: { medallion: { r: 2.5, spokes: 8 }, ledgers: 4 } } } });
    const inlay = (X) => X.faces.filter((f) => f.group === 'stage:floor' && f.corners.every((c) => c[2] > 0.003 && c[2] < 0.02));
    expect(inlay(plain)).toHaveLength(0);
    expect(inlay(D).length).toBeGreaterThan(8 * 2);
    // (flat: every inlay a few millimetres over the floor, its normal up)
    expect(inlay(D).every((f) => f.normal[2] === 1)).toBe(true);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { floor: { medallion: { r: 20 } } } } })).toThrow(/floor is/);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { floor: { tiles: 1 } } } })).toThrow(/floor is/);
  });
  it('a plot room\'s walls hung with banners in place of a crypt\'s niches; other rooms keep theirs; a bad word refused', () => {
    const room = CRYPT.rooms.at(-1).id, plain = assembleStageScene(CRYPT), B = assembleStageScene({ ...CRYPT, plot: { [room]: { walls: { banners: { cloth: '#6e3f94', device: 'crescent' } } } } });
    const of = (X, g) => X.faces.filter((f) => f.group === g);
    expect(of(plain, 'stage:banner')).toHaveLength(0);
    expect(of(B, 'stage:banner').length).toBeGreaterThan(0);
    expect(of(B, 'stage:banner-device').length).toBeGreaterThan(0);
    // (the room's niches gone, every other room's kept)
    expect(of(B, 'stage:niche').length).toBeLessThan(of(plain, 'stage:niche').length);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { walls: { banners: { device: 'skull' } } } } })).toThrow(/walls is/);
  });
  it('a plot room\'s walls in rhythm: piers tall and short by turns, shields and banners by turns about each wall\'s middle', () => {
    const room = CRYPT.rooms.at(-1).id, Bn = { cloth: '#6e3f94', device: 'crescent' };
    const B = assembleStageScene({ ...CRYPT, plot: { [room]: { walls: { banners: Bn } } } }), R = assembleStageScene({ ...CRYPT, plot: { [room]: { walls: { banners: Bn, piers: true } } } });
    const of = (X, g) => X.faces.filter((f) => f.group === g);
    // (its gilt: the piers' rings and the shields' and sigils' crescents, none without piers)
    expect(of(B, 'stage:motif-gold')).toHaveLength(0);
    expect(of(R, 'stage:motif-gold').length).toBeGreaterThan(0);
    // (banners in no more bays than a wall of banners: on a long wall the rhythm puts shields between them)
    expect(of(R, 'stage:banner').length).toBeLessThanOrEqual(of(B, 'stage:banner').length);
    expect(of(R, 'stage:banner').length).toBeGreaterThan(0);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { walls: { piers: { out: 3 } } } } })).toThrow(/piers is/);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { walls: { pillars: true } } } })).toThrow(/walls is/);
  });
  it('a plot room holds its own focus (an obelisk, its pyramidion gilt); its banners plain where they say so', () => {
    const room = CRYPT.rooms.at(-1).id, of = (X, g) => X.faces.filter((f) => f.group === g);
    const O = assembleStageScene({ ...CRYPT, plot: { [room]: { focus: 'obelisk' } } });
    expect(of(O, 'stage:focus-gold')).toHaveLength(4);
    expect(of(assembleStageScene(CRYPT), 'stage:focus-gold')).toHaveLength(0);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { focus: 'sphinx' } } })).toThrow(/focus is/);
    const plain = assembleStageScene({ ...CRYPT, plot: { [room]: { walls: { banners: { trim: 'none', device: 'none' } } } } });
    expect(of(plain, 'stage:banner').length).toBeGreaterThan(0);
    expect(of(plain, 'stage:banner-trim')).toHaveLength(0);
    expect(of(plain, 'stage:banner-device')).toHaveLength(0);
  });
  it('a plot room under an oculus: its key light straight down from the vault, its shaft to the floor; a throne its focus; piers over its niches', () => {
    const room = CRYPT.rooms.at(-1).id, of = (X, g) => X.faces.filter((f) => f.group === g);
    const plain = assembleStageScene(CRYPT), O = assembleStageScene({ ...CRYPT, plot: { [room]: { oculus: { r: 1.5, color: '#bfe8d2' }, focus: 'throne', walls: { piers: true } } } });
    const disc = of(O, 'stage:window').find((f) => f.normal[2] === -1);
    expect(disc).toBeTruthy();
    expect(O.shafts.some((sh) => sh.a.every((p) => p[2] > sh.b[0][2] + 1))).toBe(true);
    // (the throne's bronze band, the piers' rings, and the room's niches kept under them)
    expect(of(O, 'stage:focus-gold').length).toBeGreaterThan(0);
    expect(of(O, 'stage:motif-gold').length).toBeGreaterThan(0);
    expect(of(O, 'stage:niche').length).toBe(of(plain, 'stage:niche').length);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { oculus: { r: 9 } } } })).toThrow(/oculus is/);
  });
  it('a plot room broken open: a breach its key, its shaft run long; a compass rose its floor; a bell its focus', () => {
    const room = CRYPT.rooms.at(-1).id, of = (X, g) => X.faces.filter((f) => f.group === g);
    const win = { w: 5, h: 5, color: '#ffa860' }, G = assembleStageScene({ ...CRYPT, plot: { [room]: { window: win } } });
    const B = assembleStageScene({ ...CRYPT, plot: { [room]: { window: { ...win, breach: true }, floor: { medallion: { r: 4, rose: true } }, focus: 'bell' } } });
    // (the breach a broken outline, more corners than the lancet's five; its foot lower; its light lower, its shaft laid flatter across the floor)
    const hole = (X) => of(X, 'stage:window')[0], run = (X) => { const sh = X.shafts[0]; return Math.hypot(sh.b[2][0] - sh.a[2][0], sh.b[2][1] - sh.a[2][1]) / (sh.a[2][2] - sh.b[2][2]); };
    expect(hole(B).corners.length).toBeGreaterThan(5);
    expect(Math.min(...hole(B).corners.map((c) => c[2]))).toBeLessThan(Math.min(...hole(G).corners.map((c) => c[2])));
    expect(run(B)).toBeGreaterThan(run(G) * 1.5);
    // (the rose's points in place of the spokes: fewer floor faces than a spoked medallion's, more than none)
    const spoked = assembleStageScene({ ...CRYPT, plot: { [room]: { floor: { medallion: { r: 4 } } } } });
    expect(of(B, 'stage:floor').length).toBeLessThan(of(spoked, 'stage:floor').length);
    // (the bell bronze under its frame, its mouth dark)
    expect(of(B, 'stage:focus-gold').length).toBeGreaterThan(20);
    expect(of(B, 'stage:focus-gold').some((f) => f.normal[2] === -1)).toBe(true);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { window: { ...win, breach: 'yes' } } } })).toThrow(/window is/);
    expect(() => planStage({ ...CRYPT, plot: { [room]: { floor: { medallion: { r: 4, rose: 8 } } } } })).toThrow(/floor is/);
  });
  it('a great window that casts: its shaft says so and its light leads; the page draws its fall\'s depth and darkens the floor under it, a page without none of it', () => {
    const room = CRYPT.rooms.at(-1).id, win = { w: 5, h: 5, color: '#ffa860', breach: true };
    const C = assembleStageScene({ ...CRYPT, plot: { [room]: { window: { ...win, cast: true } } } }), N = assembleStageScene({ ...CRYPT, plot: { [room]: { window: win } } });
    expect(C.shafts[0].cast).toBe(true); expect(N.shafts[0]).not.toHaveProperty('cast');
    expect(() => planStage({ ...CRYPT, plot: { [room]: { window: { ...win, cast: 'yes' } } } })).toThrow(/window is/);
    const page = (S) => emitThreeWorld({ faces: [{ corners: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], fill: '#808080' }], inline: true, shafts: S.shafts });
    const P = page(C), Q = page(N);
    // (its depth drawn along the fall, clipped at the wall's face; the patch multiplies the floor under it)
    for (const k of ['castShaft', 'THREE.OrthographicCamera', 'clippingPlanes', 'THREE.DstColorFactor']) { expect(P).toContain(k); expect(Q).not.toContain(k); }
  });
  it('a fire source takes a pace: its puff slows with it', () => {
    const F = resolveFire({ sources: [{ kind: 'torch', at: [0, 0, 0], pace: 0.4 }] });
    expect(F.sources[0].pace).toBe(0.4);
    expect(resolveFire({ sources: [{ kind: 'torch', at: [0, 0, 0] }] }).sources[0].pace).toBeUndefined();
  });
});
