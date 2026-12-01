/** The anime head (anime-head.js): the studio's head, registered and made wearable. Its words compose; every part closes;
 * it sits where the landmark head sits; a hero wears it through the rig gates; the landmark path is untouched. */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { animeHead, animeHairCoverage, animeCoverageWarnings, animeRecipe, animeLockPart, resolveAnimeFace, validateAnimeFace, animeFaceWarnings, resolveAnimeHair, validateAnimeHair, animeHairWarnings, resolveAnimeExpression, validateAnimeExpression, ANIME_FACE_KEYS, ANIME_POSES, ANIME_HAIR_BASE, ANIME_HAIR_FORM_WORDS, ANIME_HAIR_MOVES, animeHairForm, animeFaceZoneWarnings, faceZoneAllowance } from './anime-head.js';
import { ANIME_SCULPT, ANIME_SCULPT_KEYS, GRAPHIC_BASE, FEATURE_BANDS, resolveAnimeSculpt, validateAnimeSculpt, sparseSculpt, sculptBuild, animeSculptWarnings } from './anime-sculpt.js';
import { resolveToonLight } from './vexar.js';
import { buildAnime, animeFresh, animeReadRecipe } from './anime-form.js';
import { REGISTRATION } from './humanoid-head-fit.js';
import { humanoidHead } from './humanoid-head.js';
import { humanoidPlan } from './humanoid-plan.js';
import { expandPlan } from './station-loft-plan.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { validateRig, bindLayered, auditRig, layeredClip } from './station-loft-rig.js';
import { layeredExposure } from './station-loft-exposure.js';

const failures = (m) => Object.entries(auditLayered(m)).filter(([, r]) => !r.pass).map(([n, r]) => `${n} b${r.boundaryEdges} nm${r.nonManifold} w${r.windingErrors} d${r.degenerate}`);
const volume = (mesh, part) => { let v = 0; mesh.faces.forEach((f) => { if (mesh.provenance[f[0]].part !== part) return; const [a, b, c] = f.map((i) => mesh.vertices[i]); v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }); return v / 6; };

describe('anime head: the words', () => {
  it('face: 1 is the base; ratios compose by product, the lift by sum; the recipe is the studio slider', () => {
    const F = resolveAnimeFace([{ eyeHeight: 1.1, tilt: 0.02 }, { eyeHeight: 1.1, tilt: 0.01 }, { eyes: 1.05 }]);
    expect(F.eyeHeight).toBeCloseTo(1.1 * 1.1 * 1.05, 6); expect(F.tilt).toBeCloseTo(0.03, 9); expect(F.eyeWidth).toBe(1.05);
    // `sculpt: false` is the studio's face: the words are its sliders
    const r = animeRecipe({ preset: 'male', face: { nose: 1.1, tilt: -0.02 }, sculpt: false });
    expect(r.face.nose).toBeCloseTo(1.1, 12); expect(r.face.tilt).toBeCloseTo(0.015, 12); expect(r.face.iris).toBe(0.88); expect(r.sculpt).toBeUndefined();
    expect(animeReadRecipe(r)).toEqual(r);   // a head's recipe is a recipe the studio loads
    // mojulo's anime base: the studio's with the chin set back (ANIME_BASE_ADJUST); otherwise the studio's fresh design
    const fresh = animeFresh('female'); fresh.face.chinProjection = 0.8;
    expect(animeRecipe({ preset: 'female', sculpt: false })).toEqual(fresh); expect(animeRecipe({ preset: 'male', sculpt: false }).face.chinProjection).toBeCloseTo(0.8, 12);
    // the male base is carried at 3° chin up (the studio's 6°, headPitch 1, less 0.25 of its 12° per unit)
    expect(animeRecipe({ preset: 'male', sculpt: false }).face.headPitch).toBe(0.75); expect(animeRecipe({ preset: 'female', sculpt: false }).face.headPitch).toBe(1);
    // the graphic face (the default): the base's face layer under the words, its sculpt beside them
    const g = animeRecipe({ preset: 'male', face: { nose: 1.1 } });
    expect(g.face.nose).toBeCloseTo(GRAPHIC_BASE.male.face.nose * 1.1, 12); expect(g.face.eyeHeight).toBeCloseTo(GRAPHIC_BASE.male.face.eyeHeight, 12);
    expect(g.sculpt).toEqual(sculptBuild('male', resolveAnimeSculpt({}))); expect(g.sculpt.mouthWidth).toBe(2.2);
    expect(validateAnimeFace({ jawWidth: 1.1 })[0]).toMatch(/unknown control/); expect(validateAnimeFace({ tilt: -0.05 })).toEqual([]);
    expect(animeFaceWarnings(resolveAnimeFace({ nose: 1.8 }), 'female', { sculpt: false })[0]).toMatch(/face\.nose 1\.8 .*studio's slider/);
    // under the graphic face the slider read is the layer times the word, the range widened by the layer: the male
    // layer sits at the studio's eye-height floor, so a narrower opening still builds without advice
    expect(animeFaceWarnings(resolveAnimeFace({ nose: 1.8 }), 'female')).toEqual([]); expect(animeFaceWarnings(resolveAnimeFace({ nose: 3 }), 'female')[0]).toMatch(/face\.nose 3 puts the studio's slider at 1\.8,/);
    expect(animeFaceWarnings(resolveAnimeFace('narrow-eyes'), 'male')).toEqual([]); expect(animeFaceWarnings(resolveAnimeFace('narrow-eyes'), 'male', { sculpt: false })).toEqual([]);
    expect(ANIME_FACE_KEYS.length).toBe(23);
  });
  it('hair: a family word, controls, per-clump locks (summed per axis); advice past the studio', () => {
    const H = resolveAnimeHair(['short', { length: 1.1, sweep: 0.1, locks: { 'fringe-3': { ty: -0.05 } } }, { sweep: 0.05, locks: { 'fringe-3': { ty: -0.05, tx: 0.02 } } }]);
    expect(H).toMatchObject({ style: 'short', length: 1.1, sweep: 0.15, locks: { 'fringe-3': { ty: -0.1, tx: 0.02 } } });
    expect(resolveAnimeHair(null).style).toBeNull();
    expect(validateAnimeHair('mohawk')[0]).toMatch(/unknown anime family 'mohawk'/);
    expect(validateAnimeHair({ locks: { 'fringe-9': { ty: 1 } } })[0]).toMatch(/not a clump/);
    expect(validateAnimeHair({ locks: { 'back-2': { wobble: 1 } } })[0]).toMatch(/not a lock edit/);
    // a lock edit is bounded like the sweep fields: 1e308 used to validate and then throw a TypeError in the plan
    expect(validateAnimeHair({ style: 'bob', locks: { 'fringe-1': { ty: 1e308 } } })).toEqual(["hair.locks.fringe-1.ty: 1e+308 is past ±3 construction units (the studio's own edits stay within ±0.2)"]);
    expect(validateAnimeHair({ locks: { 'fringe-1': { tx: -3.5 } } })[0]).toMatch(/fringe-1\.tx: -3\.5 is past ±3/);
    expect(validateAnimeHair({ locks: { 'fringe-1': { tx: -3, ty: 2.9 } } })).toEqual([]);
    for (const [w, m] of Object.entries(ANIME_HAIR_MOVES)) expect(validateAnimeHair(m.hair ? { ...m.hair } : w), w).toEqual([]);   // every built-in move's edits pass
    expect(animeHairWarnings(resolveAnimeHair(['bob', { locks: { 'crown-1-0': { tx: 0.3 } } }]))).toEqual([expect.stringMatching(/only the short family/), expect.stringMatching(/past the studio's ±0\.2/)]);
    expect(animeLockPart('left-temple-2')).toBe('hairTempleL2'); expect(animeLockPart('crown--1-0')).toBe('hairCrownL0');
  });
  it('expression: a pose resets, amounts adjust', () => {
    expect(resolveAnimeExpression(['smile', { brow: -0.2 }])).toEqual({ blink: 0.12, smile: 1, open: 0, brow: -0.2 });
    expect(validateAnimeExpression('furious')[0]).toMatch(/unknown anime pose/);
  });
});

describe('anime head: the geometry', () => {
  const CASES = [];
  // each family once and each pose once, the bases (the male on the lowpoly register for the poses) alternated
  ['bob', 'short', 'long', 'none'].forEach((hair, i) => CASES.push({ preset: i % 2 ? 'male' : 'female', hair }));
  ['blink', 'smile', 'open'].forEach((expression, i) => CASES.push(i % 2 ? { preset: 'male', expression, register: 'lowpoly' } : { preset: 'female', expression }));
  CASES.push({ preset: 'female', sculpt: false }, { preset: 'male', hair: 'short', expression: 'smile', register: 'lowpoly', sculpt: false });   // the studio's face
  CASES.push({ preset: 'male', face: resolveAnimeFace(Object.fromEntries(ANIME_FACE_KEYS.map((k) => [k, k === 'tilt' ? 0.08 : 1.15]))), hair: { style: 'long', locks: { 'back-5': { tx: -0.2, ty: 0.2 } } } });
  CASES.push({ preset: 'female', face: resolveAnimeFace(Object.fromEntries(ANIME_FACE_KEYS.map((k) => [k, k === 'tilt' ? -0.08 : 0.88]))), hair: ['short', { sweep: -0.3, part: 0.18 }] });
  for (const spec of CASES) it(`closed, outward, symmetric where asked, the eyes read: ${JSON.stringify(spec).slice(0, 90)}`, () => {
    const h = animeHead(spec), mesh = compileLayered(h);
    expect(failures(mesh)).toEqual([]);
    for (const p of Object.keys(h.parts)) expect(volume(mesh, p), p).toBeGreaterThan(0);
    if (spec.expression !== 'blink') { const ex = layeredExposure(mesh, { res: 256 }); for (const e of ['irisR', 'irisL']) expect(ex.parts[e].flag).toBe('reads'); }
    expect(Object.keys(h.parts).filter((k) => h.parts[k].layer === 1)).toEqual(['cranium']);
  });
  it('registered where the landmark head sits: crown to chin, the chin at the menton', () => {
    for (const preset of ['female', 'male']) {
      const h = animeHead({ preset, hair: 'none' }), R = REGISTRATION[preset];
      expect(h.landmarks.crown[2] - h.landmarks.menton[2]).toBeCloseTo(R.height, 5); expect(h.landmarks.menton[2]).toBeCloseTo(R.menton, 5); expect(h.chinZ).toBeCloseTo(R.menton, 5);
      expect(Math.abs(h.landmarks.crown[0])).toBeLessThan(0.01); expect(h.landmarks.eyeR[0]).toBeCloseTo(-h.landmarks.eyeL[0], 9);
      const land = humanoidHead({ preset, hair: 'none' }).landmarks;
      expect(Math.abs(h.landmarks.menton[2] - land.menton[2])).toBeLessThan(0.002);
    }
  });
  it('the parts are the studio parts: every clump is its own part, named by the studio clump', () => {
    const h = animeHead({ preset: 'male', hair: 'short' }), model = buildAnime(animeRecipe({ preset: 'male', hair: 'short' }));
    expect(model.locks.map((l) => animeLockPart(l.name)).every((n) => h.parts[n])).toBe(true);
    // the graphic face (the default) names its ink by key: the lower rim, the lid band, the brow block, the nose line, and
    // the catchlight a lens; the studio's face ranks its three ribbons by height (brow, lash, lower rim)
    const face = (x) => Object.keys(x.parts).filter((k) => !k.startsWith('hair')).sort();
    expect(face(h)).toEqual(['browL', 'browR', 'catchL', 'catchR', 'cranium', 'earL', 'earR', 'face', 'irisL', 'irisR', 'lashLowL', 'lashLowR', 'lidL', 'lidR', 'noseLine', 'pupilL', 'pupilR']);
    const studio = animeHead({ preset: 'male', hair: 'short', sculpt: false });
    expect(face(studio)).toEqual(['browL', 'browR', 'cranium', 'earL', 'earR', 'face', 'irisL', 'irisR', 'lashL', 'lashLowL', 'lashLowR', 'lashR', 'pupilL', 'pupilR']);
    for (const p of ['face', 'earR', 'earL', 'irisR', 'irisL', 'pupilR', 'pupilL', 'browR', 'browL', 'lashR', 'lashL', 'lashLowR', 'lashLowL', 'hairCap']) expect(studio.parts[p], p).toBeTruthy();
    expect(new Set(Object.values(h.parts.face.groups))).toEqual(new Set(['Skin', 'Sclera', 'Mouth']));
    expect(animeHead({ preset: 'male', hair: 'none' }).parts.hairCap).toBeUndefined();
  });
  it('the head scale scales the core, the offsets and the anchors together; the build is deterministic', () => {
    const a = animeHead({ preset: 'female' }), b = animeHead({ preset: 'female', scale: 1.2 });
    expect(b.landmarks.crown[2]).toBeCloseTo(a.landmarks.crown[2] * 1.2, 5); expect(b.measures.head_m).toBeCloseTo(a.measures.head_m * 1.2, 2);
    expect(JSON.stringify(animeHead({ preset: 'female' }))).toBe(JSON.stringify(a));
  });
  it("the hidden core stays inside the face: no core point is outside the face's box shrunk by 10 %", () => {
    const h = animeHead({ preset: 'male', hair: 'none' }), mesh = compileLayered(h);
    const pts = (part) => mesh.vertices.filter((_, i) => mesh.provenance[i].part === part);
    const face = pts('face'), lo = [0, 1, 2].map((k) => Math.min(...face.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...face.map((p) => p[k])));
    for (const p of pts('cranium')) for (let k = 0; k < 3; k++) { const m = 0.1 * (hi[k] - lo[k]); expect(p[k]).toBeGreaterThan(lo[k] + m); expect(p[k]).toBeLessThan(hi[k] - m); }
  });
});

describe('anime head: worn by the hero', () => {
  for (const [preset, extra] of [['female', {}], ['male', { register: 'lowpoly', hair: 'long', expression: 'smile', detail: 'clothed', adorn: 'ranger' }]]) {
    it(`${preset} ${JSON.stringify(extra)}: closed at rest and at lean 25, the rig gates hold`, () => {
      const plan = humanoidPlan({ preset, head: 'anime', ...extra }), recipe = expandPlan(plan), mesh = compileLayered(recipe);
      expect(failures(mesh)).toEqual([]); expect(failures(compileLayered(recipe, { lean: 25 }))).toEqual([]);
      const R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R); for (const keys of Object.values(recipe.clips)) layeredClip(keys, R);
      const a = auditRig(mesh, skin, R, Object.values(recipe.clips).flat());
      expect(a.badWeights).toBe(0); expect(a.restIdentity).toBeLessThan(1e-9); expect(a.maxPlantedDrift).toBeLessThan(1e-9);
      expect(Object.keys(recipe.clips)).toEqual(['idle', 'walk', 'wave']);
      expect(recipe.rig.bones.some((b) => b.id === 'jaw')).toBe(false); expect(recipe.dials.jawOpen).toBeUndefined();
      expect(plan.include[0].faceMeasures.head_m).toBeGreaterThan(0.2); expect(plan.frame.note).toMatch(/the anime head \(Anime Form Studio/);
    });
  }
  it('the landmark head is untouched: its plan is the same with and without the anime head in the build', () => {
    const plan = humanoidPlan({ preset: 'female' });
    expect(plan.rig.bones.some((b) => b.id === 'jaw')).toBe(true); expect(plan.dials.lean.parts).toContain('jaw');
    expect(plan.include[0].faceMeasures).toBeUndefined();
  });
});

// hair-passes: the hair seats on the head it grows on. The studio's cap is a fixed ellipsoid and its clumps grow from
// fixed points; the fit lifts the cap off the head's own surface and drapes every clump outside the head's section.
describe('anime head: the hair fit (hair-passes)', () => {
  const worst = (h) => Math.max(...Object.values(h.hairCoverage.views));
  it('covers the scalp from every view on every family and both bases; the studio\'s own hair did not', () => {
    // each family once, the bases alternated; the studio's own hair on the base the fitted bob was not built on
    ['bob', 'short', 'long', 'hime'].forEach((hair, i) => { const preset = i % 2 ? 'male' : 'female'; expect(worst(animeHead({ preset, hair })), `${preset} ${hair}`).toBeLessThanOrEqual(0.02); });
    const studio = animeHead({ preset: 'male', hair: 'bob', hairFit: false });
    expect(studio.hairCoverage.views.back).toBeGreaterThan(0.2);   // the bald oval at the occiput, measured
    expect(animeCoverageWarnings(studio.hairCoverage)[0]).toMatch(/the scalp shows from the back/);
  });
  it('a close, thin head of hair still covers: sleek and the lowest volume stay within the advice', () => {
    expect(worst(animeHead({ preset: 'female', hair: ['bob', 'sleek'] }))).toBeLessThanOrEqual(0.05);
    expect(worst(animeHead({ preset: 'male', hair: ['short', { volume: 0.93 }] }))).toBeLessThanOrEqual(0.06);
  });
  it('reads the face it sits on: with the fullest cheeks, deepest face and fullest occiput the clumps stay outside the head', () => {
    const extreme = { cheekVolume: 1.34, lowerCheekVolume: 1.22, depth: 1.18, foreheadDepth: 1.3, browDepth: 1.3, backDepth: 1.18, occiput: 1.25, width: 1.12 };
    for (const [hair, partsToCheck] of [[['bob', { strands: 1 }], ['hairTempleR0', 'hairTempleL1', 'hairBack3', 'hairBack6', 'hairFringe2', 'hairFringe4', 'hairFringe6']], ['bob', ['hairFormSideR', 'hairFormSideL', 'hairFormBackR', 'hairFormBackC', 'hairFormFringeC']]]) {
    const h = animeHead({ preset: 'male', face: extreme, hair }), mesh = compileLayered(h), V = mesh.vertices;
    const tris = mesh.faces.filter((f) => mesh.provenance[f[0]].part === 'face');
    const inside = (p) => { let n = 0; for (const [a, b, c] of tris) { const A = V[a], B = V[b], C = V[c], e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], d = [1, 1.23e-4, 5.7e-5];
      const hh = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * hh[0] + e1[1] * hh[1] + e1[2] * hh[2]; if (Math.abs(det) < 1e-15) continue;
      const sv = [p[0] - A[0], p[1] - A[1], p[2] - A[2]], u = (sv[0] * hh[0] + sv[1] * hh[1] + sv[2] * hh[2]) / det; if (u < 0 || u > 1) continue;
      const q = [sv[1] * e1[2] - sv[2] * e1[1], sv[2] * e1[0] - sv[0] * e1[2], sv[0] * e1[1] - sv[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < 0 || u + v > 1) continue;
      if ((e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det > 0) n++; } return n % 2 === 1; };
    // the falling half of each clump (below its own median height): the root, by the studio's design, sits in the scalp
    // under the cap; what hangs must hang outside the head
    for (const part of partsToCheck) {
      const all = V.filter((_, i) => mesh.provenance[i].part === part), mid = [...all.map((p) => p[2])].sort((a, b) => a - b)[Math.floor(all.length / 2)];
      expect(all.length, part).toBeGreaterThan(0);
      const pts = all.filter((p) => p[2] < mid);
      expect(pts.filter(inside).length, part).toBe(0);
    }
    expect(worst(h)).toBeLessThanOrEqual(0.02);
    }
  });
  it('hime: a blunt fringe cut level at the brow, the front sidelocks squared at the jaw', () => {
    const lowest = (h, part) => { const m = compileLayered(h); return Math.min(...m.vertices.filter((_, i) => m.provenance[i].part === part).map((p) => p[2])); };
    const hime = animeHead({ preset: 'female', hair: 'hime' }), bob = animeHead({ preset: 'female', hair: ['bob', { strands: 1 }] });
    const spread = (h, parts) => { const z = parts.map((p) => lowest(h, p)); return Math.max(...z) - Math.min(...z); };
    expect(spread(hime, ['hairFormFringeL', 'hairFormFringeC', 'hairFormFringeR'])).toBeLessThan(0.006); expect(spread(bob, [1, 2, 3, 4, 5, 6, 7].map((i) => `hairFringe${i}`))).toBeGreaterThan(0.012);
    const jaw = lowest(hime, 'hairTempleR0'); expect(jaw).toBeGreaterThan(hime.landmarks.menton[2]); expect(jaw).toBeLessThan(hime.landmarks.stomion[2]);
    expect(lowest(hime, 'hairFormBackC')).toBeLessThan(hime.landmarks.menton[2] - 0.03);   // the long back
  });
  it('ahoge: one closed curl above the crown, an amount (0 is none), directed like any clump', () => {
    const h = animeHead({ preset: 'female', hair: ['bob', 'ahoge'] }), m = compileLayered(h);
    expect(failures(m)).toEqual([]); expect(h.parts.hairAhoge).toBeTruthy(); expect(animeHead({ preset: 'female' }).parts.hairAhoge).toBeUndefined();
    const top = (mesh) => Math.max(...mesh.vertices.filter((_, i) => mesh.provenance[i].part === 'hairAhoge').map((p) => p[2]));
    expect(top(m)).toBeGreaterThan(h.landmarks.crown[2] + 0.02);
    const bigger = compileLayered(animeHead({ preset: 'female', hair: ['bob', { ahoge: 1.5 }] })); expect(top(bigger)).toBeGreaterThan(top(m));
    const bent = animeHead({ preset: 'female', hair: ['bob', 'ahoge', { locks: { ahoge: { tx: 0.1 } } }] }); expect(bent.parts.hairAhoge.offsets).not.toEqual(h.parts.hairAhoge.offsets);
    expect(animeRecipe({ preset: 'female', hair: 'bob' }).hair.ahoge).toBeUndefined();   // the studio's recipe shape unless an ahoge grows
  });
});

// hair forms: the bob, long and hime families consolidate their clumps into sections (anime-form `forms`)
describe('anime head: the hair forms', () => {
  const hairParts = (h) => Object.keys(h.parts).filter((k) => k.startsWith('hair')).sort();
  it('the female families are a few sections, not a comb of strands; `strands: 1` is the studio\'s clumps', () => {
    const forms = ['hairCap', 'hairFormBackC', 'hairFormBackL', 'hairFormBackR', 'hairFormFringeC', 'hairFormFringeL', 'hairFormFringeR', 'hairFormSideL', 'hairFormSideR', 'hairSideburnL', 'hairSideburnR'];
    for (const fam of ['bob', 'long']) expect(hairParts(animeHead({ preset: 'female', hair: fam }))).toEqual(forms);
    expect(hairParts(animeHead({ preset: 'female', hair: 'hime' }))).toEqual([...forms, 'hairTempleL0', 'hairTempleR0'].sort());   // the hime's squared front sidelocks
    expect(hairParts(animeHead({ preset: 'female', hair: ['bob', { strands: 1 }] })).length).toBe(27);   // the two sideburn patches (a pair) on top of the studio's clumps and the cap
    expect(hairParts(animeHead({ preset: 'male', hair: 'short' })).length).toBe(33);   // the short family stays spiky strands (and the two sideburn patches)
  });
  it('a clump\'s lock edit moves only the sections it belongs to', () => {
    const a = animeHead({ preset: 'female', hair: 'long' }), b = animeHead({ preset: 'female', hair: ['long', { locks: { 'fringe-3': { ty: -0.1, tx: 0.05 } } }] });
    expect(Object.keys(a.parts).filter((k) => JSON.stringify(a.parts[k]) !== JSON.stringify(b.parts[k]))).toEqual(['hairFormFringeL', 'hairFormFringeC']);
  });
  it('each section ends in ONE point near its centre (a V hem); the hime is cut straight', () => {
    const lowestX = (h, part) => { const m = compileLayered(h), pts = m.vertices.filter((_, i) => m.provenance[i].part === part); return pts.reduce((b, p) => (p[2] < b[2] ? p : b))[0]; };
    const bob = animeHead({ preset: 'female', hair: 'bob' });
    expect(Math.abs(lowestX(bob, 'hairFormBackC'))).toBeLessThan(0.02);   // the centre back section points down the middle
    expect(lowestX(bob, 'hairFormBackR')).toBeGreaterThan(0.02); expect(lowestX(bob, 'hairFormBackL')).toBeLessThan(-0.02);
    const hemSpread = (h, part) => { const m = compileLayered(h), z = m.vertices.filter((_, i) => m.provenance[i].part === part).map((p) => p[2]).sort((x, y) => x - y); return z[Math.floor(z.length * 0.08)] - z[0]; };
    expect(hemSpread(bob, 'hairFormBackC')).toBeGreaterThan(hemSpread(animeHead({ preset: 'female', hair: 'hime' }), 'hairFormBackC'));
  });
});

// anime proportions: the body re-proportioned for the anime head (hero-form ANIME_CASTS)
describe('anime head: the body in anime proportions', () => {
  const measure = (opts) => {
    const plan = humanoidPlan(opts), mesh = compileLayered(expandPlan(plan)), z = mesh.vertices.map((p) => p[2]), H = Math.max(...z) - Math.min(...z);
    const face = mesh.vertices.filter((_, i) => mesh.provenance[i].part === (opts.head === 'anime' ? 'face' : 'cranium')).map((p) => p[2]);
    const headH = opts.head === 'anime' ? Math.max(...face) - Math.min(...face) : plan.include[0].parts.cranium.stations.at(-1).points.front[2] - plan.include[0].parts.jaw.stations[0].points.front[2];
    const torso = mesh.vertices.filter((_, i) => mesh.provenance[i].part === 'torso').map((p) => p[0]);
    return { heads: H / headH, inseam: (plan.joints.hip[2] - Math.min(...z)) / H, shoulders: (Math.max(...torso) - Math.min(...torso)) / headH, height: H };
  };
  it('about 6.5 heads tall on the female, 7 on the male; the inseam at half the height; narrower shoulders; the height kept', () => {
    const f = measure({ preset: 'female', head: 'anime' }), m = measure({ preset: 'male', head: 'anime' });
    expect(f.heads).toBeGreaterThan(6.35); expect(f.heads).toBeLessThan(6.65); expect(m.heads).toBeGreaterThan(6.85); expect(m.heads).toBeLessThan(7.15);
    expect(f.inseam).toBeGreaterThan(0.515); expect(m.inseam).toBeGreaterThan(0.505);
    expect(f.shoulders).toBeLessThan(1.62); expect(m.shoulders).toBeLessThan(2.05);
    expect(f.height).toBeGreaterThan(1.58); expect(m.height).toBeGreaterThan(1.69);
  });
  it("`proportions: 'hero'` keeps the realistic body under the anime head; the landmark head keeps its own by default", () => {
    const hero = measure({ preset: 'female', head: 'anime', proportions: 'hero' });
    expect(hero.heads).toBeGreaterThan(7.3);
    expect(humanoidPlan({ preset: 'female' }).frame.note).not.toMatch(/anime proportions/);
    expect(humanoidPlan({ preset: 'female', head: 'anime' }).frame.note).toBe(humanoidPlan({ preset: 'female', head: 'anime' }).frame.note);
  });
});

// the GRAPHIC FACE (anime-sculpt.js): the anime head's default; `sculpt: false` is the studio's face exactly
describe('anime head: the graphic face', () => {
  const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
  const faceLists = (h) => Object.fromEntries(Object.entries(h.parts).filter(([, p]) => p.layer === 2).map(([k, p]) => [k, JSON.stringify(p.faces)]));
  it("`sculpt: false` is the studio's face: the female's hash from before the graphic face; the male's the same once his rest carriage is carried back", () => {
    // re-pinned for the sideburn patches before the ears (every anime head wears them, the studio's face too); the
    // studio's face keeps the studio's ears; re-pinned for the face zones in the coverage ledger (hairCoverage.face, a
    // readout: without it each head below gives the hash in its comment)
    expect(hash(animeHead({ preset: 'female', sculpt: false }))).toBe('5f7651e634dd8282');   // b7a182a259b4f364 without the face zones
    // re-pinned for the male base's rest carriage (ANIME_BASE_ADJUST.male headPitch −0.25: 3° chin up instead of 6°); a
    // headPitch word of 1.25 carries it back, and with the face record it stores set back to the base the head is the
    // hash it gave before the graphic face existed
    expect(hash(animeHead({ preset: 'male', register: 'lowpoly', expression: 'smile', sculpt: false }))).toBe('d5f09dc4412dc53e');   // 322916e2d329cd42 without the face zones
    expect(hash({ ...animeHead({ preset: 'male', register: 'lowpoly', expression: 'smile', sculpt: false, face: { headPitch: 1.25 } }), face: resolveAnimeFace({}) })).toBe('c787e3c9528b1fb2');   // f9d53cf15dc82d76 without the face zones
  });
  it('the words: ratios about the base and offsets compose; shape words ride beside; the stored layer is sparse; unknown words refused', () => {
    const R = resolveAnimeSculpt(['heavy-lid', { lidWeight: 1.1, browAngle: 4, fissureShape: 'tri' }, { browAngle: 2 }]);
    expect(R.lidWeight).toBeCloseTo(1.25 * 1.1, 6); expect(R.lidCover).toBe(1.3); expect(R.browAngle).toBe(6); expect(R.fissureShape).toBe('tri');
    expect(sparseSculpt(R)).toEqual({ lidWeight: R.lidWeight, lidCover: 1.3, browAngle: 6, fissureShape: 'tri' });
    expect(sparseSculpt(resolveAnimeSculpt({ lidWeight: 1, eyeLevel: 0 }))).toBeNull(); expect(sparseSculpt(resolveAnimeSculpt(false))).toBe(false);
    expect(validateAnimeSculpt({ lidWidth: 1.2 })[0]).toMatch(/sculpt\.lidWidth: unknown control/);
    expect(validateAnimeSculpt('big-eyes')[0]).toMatch(/unknown sculpt move 'big-eyes'/);
    expect(validateAnimeSculpt({ fissureShape: 'oval' })[0]).toMatch(/fissureShape: one of round, almond, rect, tri/);
    expect(validateAnimeSculpt({ lidWeight: 0 })[0]).toMatch(/> 0/); expect(validateAnimeSculpt({ catchlight: 0, noseLine: 0 })).toEqual([]);
    expect(() => animeHead({ preset: 'female', sculpt: { lidWidth: 1 } })).toThrow(/unknown control/);
    // the range advice promises no closure for a sculpt word (a lip line far past its range leaves the lattice's mouth
    // opening): it points at the closure check instead
    expect(animeSculptWarnings(resolveAnimeSculpt({ stomion: 0.06 }))).toEqual([expect.stringMatching(/^sculpt\.stomion 0\.06 is outside the comfortable range \[-0\.03, 0\.03\]: the read past this is the operator's call, and far past it the face may open \(the closure check says\)$/)]);
    // an offset is in fractions of the head height: eyeLevel +0.01 raises the eye by 0.022 studio units
    expect(sculptBuild('male', resolveAnimeSculpt({ eyeLevel: 0.01 })).eyeLevel).toBeCloseTo(GRAPHIC_BASE.male.sculpt.eyeLevel + 0.022, 9);
  });
  it('constant topology across every expression: the same parts and face lists (the lenses stay, behind the lids when shut)', () => {
    // one pose per set of channels it moves (blink, smile, open, brow), the base and register rotated through them
    const BASES = [['female', 'round'], ['male', 'round'], ['male', 'lowpoly']], refs = new Map();
    const channels = (w) => Object.keys(ANIME_POSES[w]).sort().join(','), poses = Object.keys(ANIME_POSES).filter((w, i, a) => a.findIndex((v) => channels(v) === channels(w)) === i);
    poses.forEach((expression, i) => {
      const [preset, register] = BASES[i % BASES.length];
      if (!refs.has(i % BASES.length)) refs.set(i % BASES.length, faceLists(animeHead({ preset, register, hair: 'none' })));
      expect(faceLists(animeHead({ preset, register, hair: 'none', expression })), `${preset} ${register} ${expression}`).toEqual(refs.get(i % BASES.length));
    });
    // the studio's face keeps its own behaviour: the lenses vanish when the lids shut
    expect(animeHead({ preset: 'female', hair: 'none', expression: 'blink', sculpt: false }).parts.irisR).toBeUndefined();
  });
  it('at a blink the iris is built but buried behind the lid skin; closed at every expression', () => {
    for (const preset of ['female', 'male']) {
      const h = animeHead({ preset, hair: 'none', expression: 'blink' }), mesh = compileLayered(h);
      expect(failures(mesh)).toEqual([]); expect(h.parts.irisR).toBeTruthy();
      const ex = layeredExposure(mesh, { res: 256 }); for (const e of ['irisR', 'irisL', 'pupilR', 'pupilL', 'catchR', 'catchL']) expect(ex.parts[e].exposed, `${preset} ${e}`).toBe(0);
    }
  }, 60000);
  it('parts by key: a word switched off drops only its own parts; a word turned never renames or splits another', () => {
    const keys = (h) => Object.keys(h.parts).sort(), base = keys(animeHead({ preset: 'male', hair: 'none' }));
    expect(keys(animeHead({ preset: 'male', hair: 'none', sculpt: { catchlight: 0 } }))).toEqual(base.filter((k) => !/^catch/.test(k)));
    expect(keys(animeHead({ preset: 'male', hair: 'none', sculpt: { noseLine: 0 } }))).toEqual(base.filter((k) => k !== 'noseLine'));
    for (const sculpt of [{ lidWeight: 1.5, lidTail: 0 }, { browThick: 1.6, browShape: 'taper', browLength: 1.25 }, { fissureShape: 'tri', lidCover: 1.6 }, 'sharp-eyes']) expect(keys(animeHead({ preset: 'male', hair: 'none', sculpt })), JSON.stringify(sculpt)).toEqual(base);
  }, 60000);
  it('the feature table sits inside its bands on both default bases, in ratios (the scale never moves it)', () => {
    for (const preset of ['female', 'male']) {
      const F = animeHead({ preset }).measures.features;
      expect(F.advice, preset).toEqual([]);
      for (const [k, [lo, hi]] of Object.entries(FEATURE_BANDS[preset])) { expect(F[k], `${preset} ${k}`).toBeGreaterThanOrEqual(lo); expect(F[k], `${preset} ${k}`).toBeLessThanOrEqual(hi); }
      expect(animeHead({ preset, scale: 1.2 }).measures.features).toEqual(F);
      expect(animeHead({ preset, expression: 'blink' }).measures.features).toEqual(F);   // always of the face at rest
      // read at the studio's carriage: the head's own carriage (the base's rest pitch, a headPitch word) never moves it
      expect(animeHead({ preset, face: { headPitch: 1.25 } }).measures.features).toEqual(F);
    }
    const male = animeHead({ preset: 'male' }).measures.features;
    expect(male.mouthWidth).toBeCloseTo(0.30, 2); expect(male.browAngle).toBeGreaterThan(15);   // the male mouth at about 0.30 W; the brow's inner end down
    // the advice names the word the way the door takes it (the stored sculpt is sparse: the object first, then the path)
    expect(animeHead({ preset: 'male', sculpt: { mouthWidth: 0.8 } }).measures.features.advice).toEqual([expect.stringMatching(/the mouth width \(of W\) is 0\.2\d+, outside the male band \[0\.3, 0\.38\]: \/hero\/sculpt \{ mouthWidth: … \} moves it \(then \/hero\/sculpt\/<word>\)$/)]);
    // the ear spans the eye level to the nose tip on both bases (its centre within 0.03 H of their midpoint); a word moves it
    expect(animeHead({ preset: 'female', sculpt: { earLevel: -0.05 } }).measures.features.advice).toEqual([expect.stringMatching(/the ear centre from midway between the eye level and the nose tip \(of H\) is -0\.0\d+, outside the female band \[-0\.03, 0\.03\]: \/hero\/sculpt \{ earLevel: … \}/)]);
    // a lip line moved up past the nose (a word far past its range) leaves the nose's ratios unmeasured and says so: the
    // head still builds, never a thrown error inside the measurement
    const past = animeHead({ preset: 'female', sculpt: { stomion: 0.2 } }).measures.features;
    expect([past.pronasale, past.noseToMouth, past.noseProjection]).toEqual([null, null, null]); expect(past.advice).toContainEqual(expect.stringMatching(/the nose tip could not be measured/));
    expect(animeHead({ preset: 'male', sculpt: false }).measures.features).toBeUndefined();
  }, 60000);
  it('the lenses on the lowpoly register take the game budget: at most 900 triangles for both eyes', () => {
    const lensTris = (h) => ['irisR', 'irisL', 'pupilR', 'pupilL', 'catchR', 'catchL'].reduce((s, k) => s + (h.parts[k] ? Object.keys(h.parts[k].faces).length : 0), 0);
    for (const preset of ['female', 'male']) expect(lensTris(animeHead({ preset, hair: 'none', register: 'lowpoly' })), preset).toBeLessThanOrEqual(900);
  }, 30000);
  it("the nose line on the shade side of the default key; the brows and lids drawn through the fringe, the fringe's parts veil them", () => {
    const h = animeHead({ preset: 'female', hair: 'bob' }), key = resolveToonLight(true).toLight, mesh = compileLayered(h);
    const noseX = mesh.vertices.filter((_, i) => mesh.provenance[i].part === 'noseLine').reduce((s, p, _, a) => s + p[0] / a.length, 0);
    expect(Math.sign(noseX)).toBe(-Math.sign(key[0])); expect(key[0]).not.toBe(0);
    const flagged = (x, f) => Object.keys(x.parts).filter((k) => x.parts[k][f]).sort();
    expect(flagged(h, 'through')).toEqual(['browL', 'browR', 'lidL', 'lidR']); expect(h.parts.browR.through).toBe('fringe');
    expect(flagged(h, 'veil')).toEqual(['hairFormFringeC', 'hairFormFringeL', 'hairFormFringeR']); expect(h.parts.hairFormFringeC.veil).toBe('fringe');
    expect(flagged(animeHead({ preset: 'female', hair: ['bob', { strands: 1 }] }), 'veil')).toEqual([1, 2, 3, 4, 5, 6, 7].map((i) => `hairFringe${i}`));
    const studio = animeHead({ preset: 'female', hair: 'bob', sculpt: false }); expect([...flagged(studio, 'through'), ...flagged(studio, 'veil')]).toEqual([]);
  }, 30000);
});

// the HAIR FORM (mojulo's words on the hair: the lift, the section, the crown accents, the cut's words) and the HAIR
// BASES (the anime hero's default hair per design base: a form under every family, a cut while no family is named)
describe('anime head: the hair form and the hair bases', () => {
  const zTop = (mesh, re) => { let z = -Infinity; mesh.faces.forEach((f) => { if (re.test(mesh.provenance[f[0]].part)) for (const i of f) z = Math.max(z, mesh.vertices[i][2]); }); return z; };
  const baseHair = (pole, cut = true) => resolveAnimeHair([ANIME_HAIR_BASE[pole].form, ...(cut ? [ANIME_HAIR_BASE[pole].cut] : [])]);
  it('the words ride on the hair SPARSE, compose last-wins (an object word key by key), false and null; never in the studio recipe', () => {
    const plain = resolveAnimeHair('bob');
    expect(Object.keys(plain)).toEqual(['style', 'volume', 'length', 'fringe', 'clump', 'thickness', 'taper', 'sweep', 'part', 'ahoge', 'strands', 'locks']);
    const H = resolveAnimeHair([{ lift: { crown: 0.1, temple: 0.05 }, ridge: 0.5 }, 'long', { lift: { crown: 0.2 }, sweepBack: 0.5 }, { sweepBack: { rise: 1.5 }, ridge: null, section: 'ridge' }]);
    expect(H.lift).toEqual({ crown: 0.2, temple: 0.05 }); expect(H.sweepBack).toEqual({ amount: 0.5, rise: 1.5 }); expect(H.ridge).toBe(0.5); expect(H.style).toBe('long');
    expect(Object.keys(H).slice(12)).toEqual(ANIME_HAIR_FORM_WORDS.filter((k) => k in H));   // after the locks, in the words' order
    expect(resolveAnimeHair([{ lift: { crown: 0.1 } }, { lift: false }]).lift).toBe(false);   // false: the studio's construction, over a base
    // the build's units: the lift by the studio's region names, draped over the dome; grow is the studio's crown
    expect(animeHairForm({ lift: { crown: 0.16, fringe: 0.06, nape: 0.05 }, crownAccents: 'grow', section: 'round', sweepSides: 0.5 })).toEqual({ lift: { crown: 0.16, temple: 0, front: 0.06, back: 0.05 }, section: 'round', sweepSides: { amount: 0.5 }, dome: true });
    expect(animeHairForm({ lift: false, crownAccents: 'grow', sweepBack: 0, ridge: undefined })).toBeNull(); expect(animeHairForm(plain)).toBeNull();
    const r = animeRecipe({ preset: 'male', hair: baseHair('male') });
    expect(ANIME_HAIR_FORM_WORDS.filter((k) => k in r.hair)).toEqual([]); expect(r.hair.thickness).toBe(1.5);
    expect(validateAnimeHair({ lift: { crown: 'high' }, flute: 2, sweepSides: { amount: 1, from: 3 }, hairline: { front: 2 } }).map((e) => e.split(':')[0])).toEqual(['hair.lift.crown', 'hair.flute', 'hair.hairline.front', 'hair.sweepSides.from']);
    expect(validateAnimeHair([baseHair('female'), 'swept-back', 'side-parted'])).toEqual([]);
  });
  it('the words: an absent or all-neutral form builds the head it built before them, part for part', () => {
    for (const preset of ['female', 'male']) {
      const ref = animeHead({ preset, hair: 'bob' });
      for (const extra of [{}, { lift: false, section: 'round', crownAccents: 'grow', ridge: 0, flute: 0, sweepBack: 0, sweepSides: false, hairline: false, fringeGroups: false, backNotch: false, fringeNotch: false, flip: 0, spikes: { amount: 0 }, sideTail: false }]) {
        const h = animeHead({ preset, hair: { style: 'bob', ...extra } });
        expect(JSON.stringify(h.parts), preset).toBe(JSON.stringify(ref.parts)); expect(h.hairCoverage).toEqual(ref.hairCoverage);
        // the whole head include is the same but for its `hair` record, which echoes the words as given (the operator's
        // own record, by design: a neutral word stays readable where it was set)
        const { hair: _h, ...built } = h, { hair: _r, ...refBuilt } = ref; expect(JSON.stringify(built), preset).toBe(JSON.stringify(refBuilt));
      }
    }
  });
  it('the bases close; the scalp stays covered (≤ 2 % from every view) under every family; the lifted hull and the whole mass stand 13–27 mm off the skull crown', () => {
    ['female', 'male'].forEach((pole, p) => {
      const h = animeHead({ preset: pole, hair: baseHair(pole) }), mesh = compileLayered(h);
      expect(failures(mesh), pole).toEqual([]);
      expect(Math.max(...Object.values(h.hairCoverage.views)), pole).toBeLessThanOrEqual(0.02);
      const crown = zTop(mesh, /^face$/), hull = (zTop(mesh, /^hairCap$/) - crown) * 1000, top = (zTop(mesh, /^hair/) - crown) * 1000;
      expect(hull, pole).toBeGreaterThanOrEqual(13); expect(hull, pole).toBeLessThanOrEqual(27);
      // the whole mass on both bases: the female's sheet sits on the hull; the male's swept crest rises above it (his fringe
      // arches over the crown) with its tips laid onto the mass, never standing past the band
      expect(top, pole).toBeGreaterThanOrEqual(13); expect(top, pole).toBeLessThanOrEqual(27);
      if (pole === 'male') expect(top).toBeGreaterThan(hull);
      expect(h.hairMeasures.top_m).toBeCloseTo(top / 1000, 3);
      // the form under every other family still covers (each family once, on alternate bases)
      for (const style of ['bob', 'short', 'long', 'hime'].filter((_, i) => (i + p) % 2 === 0)) expect(Math.max(...Object.values(animeHead({ preset: pole, hair: [ANIME_HAIR_BASE[pole].form, style] }).hairCoverage.views)), `${pole} ${style}`).toBeLessThanOrEqual(0.02);
    });
    // the scalp's hairline follows the cut's: the swept-back cut's forehead (the front hairline raised) is not scalp
    const raised = animeHead({ preset: 'male', hair: baseHair('male') }), level = animeHead({ preset: 'male', hair: [baseHair('male'), { hairline: false }] });
    expect(raised.scalp.length).toBeLessThan(level.scalp.length);
  }, 60000);
});

describe('anime head: the sketch cuts (flipped-long, blunt-bob, side-tail) and the shapes characters (broku, jinto, kairo)', () => {
  // a cut on a base, built once per file (the tests only read it)
  const built = new Map();
  const on = (preset, hair) => { const k = JSON.stringify([preset, hair]); if (!built.has(k)) { const h = animeHead({ preset, hair: [ANIME_HAIR_BASE[preset].form, ...(Array.isArray(hair) ? hair : [hair])] }); built.set(k, { h, mesh: compileLayered(h) }); } return built.get(k); };
  const box = (mesh, re) => { const ps = mesh.pointIds.map((id, i) => (re.test(id.split('/')[0]) ? mesh.vertices[i] : null)).filter(Boolean); return [0, 1, 2].map((k) => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))]); };
  it('the words validate by name: the new form words, their fields and the tail clump', () => {
    expect(validateAnimeHair(['flipped-long', 'blunt-bob', 'side-tail', 'broku', 'jinto', 'kairo', 'bidel', 'selene', 'sintia', 'frieda', 'frieda-pony', 'hiraku', 'miwako'])).toEqual([]);
    expect(validateAnimeHair({ flip: 2, fringeNotch: 0, sideTail: { amount: 1, side: 'up' }, spikes: { reach: 1 } }).map((e) => e.split(':')[0])).toEqual(['hair.fringeNotch', 'hair.flip', 'hair.spikes', 'hair.sideTail.side']);
    expect(validateAnimeHair({ locks: { tail: { ty: 0.1 } } })).toEqual([]); expect(animeLockPart('tail')).toBe('hairTail');
    expect(resolveAnimeHair([{ flip: 0.5 }, { flip: { out: 0.2 } }]).flip).toEqual({ amount: 0.5, out: 0.2 });
  });
  it('flipped-long: the side and back ends kicked out past the plain long sheet', () => {
    const flip = on('female', 'flipped-long').mesh, plain = on('female', ['flipped-long', { flip: false }]).mesh;
    const reach = (m) => Math.max(...box(m, /^hairFormSide[LR]$/)[0].map(Math.abs));
    expect(reach(flip)).toBeGreaterThan(reach(plain) + 0.03);
  });
  it('blunt-bob: a level fringe; the left side falls past the jaw, the right stays at it', () => {
    const { mesh } = on('female', 'blunt-bob');
    const [a, b] = [box(mesh, /^hairFormFringeA$/)[2][0], box(mesh, /^hairFormFringeB$/)[2][0]];
    expect(Math.abs(a - b)).toBeLessThan(0.006);
    expect(box(mesh, /^hairFormSideL$/)[2][0]).toBeLessThan(box(mesh, /^hairFormSideR$/)[2][0] - 0.06);
  });
  it('side-tail: one round tail hanging on the left below the chin; the left side gathered into it', () => {
    const { h, mesh } = on('female', 'side-tail'), plain = on('female', 'side-parted').mesh;
    expect(h.parts.hairTail).toBeDefined(); expect(on('female', 'side-parted').h.parts.hairTail).toBeUndefined();
    const tail = box(mesh, /^hairTail$/), chin = box(mesh, /^face$/)[2][0];
    expect(tail[0][1]).toBeLessThan(0); expect(tail[2][0]).toBeLessThan(chin - 0.1);
    expect(tail[0][1] - tail[0][0]).toBeGreaterThan(0.06);   // round, not a ribbon, from the front
    expect(box(mesh, /^hairFormSideL$/)[2][0]).toBeGreaterThan(box(plain, /^hairFormSideL$/)[2][0] + 0.05);
    expect(box(on('female', ['side-tail', { sideTail: { amount: 1, side: 'right' } }]).mesh, /^hairTail$/)[0][0]).toBeGreaterThan(0);
  });
  it('the characters: each in ONE family — broku carrots, jinto bananas, kairo chili peppers; broku stands well above the crop', () => {
    const fam = (h) => [...new Set(Object.keys(h.parts).map((k) => k.match(/^hair(Pepper|Banana|Carrot)\d+$/)?.[1]).filter(Boolean))];
    const broku = on('male', 'broku'), crop = on('male', 'short');
    expect(fam(broku.h)).toEqual(['Carrot']); expect(fam(on('male', 'jinto').h)).toEqual(['Banana']); expect(fam(on('male', 'kairo').h)).toEqual(['Pepper']);
    // jingo: the same family as his cousin, FEW pieces placed with intent (about half jinto's count)
    const pieces = (h, re) => Object.keys(h.parts).filter((k) => re.test(k)).length;
    // jona: layered banana PEELS, a few of them
    const famP = (h) => [...new Set(Object.keys(h.parts).map((k) => k.match(/^hair(Pepper|Banana|Carrot|Peel)\d+$/)?.[1]).filter(Boolean))];
    const jona = on('male', 'jona'); expect(famP(jona.h)).toEqual(['Peel']); expect(pieces(jona.h, /^hairPeel\d+$/)).toBeLessThanOrEqual(24); expect(failures(jona.mesh)).toEqual([]);
    expect(validateAnimeHair({ shapes: { peels: [{ at: [0, 60] }], layers: [{ shape: 'peel', cup: 2 }] } }).map((e) => e.split(':')[0])).toEqual(['hair.shapes.peels[0].dir', 'hair.shapes.layers[0].cup']);
    expect(fam(on('male', 'jingo').h)).toEqual(['Banana']); expect(pieces(on('male', 'jingo').h, /^hairBanana\d+$/)).toBeLessThanOrEqual(pieces(on('male', 'jinto').h, /^hairBanana\d+$/) * 0.55);
    expect(broku.h.hairMeasures.top_m).toBeGreaterThan(crop.h.hairMeasures.top_m + 0.08);
    expect(box(broku.mesh, /^hair/)[0][1]).toBeGreaterThan(box(crop.mesh, /^hair/)[0][1] + 0.05);
    expect(Object.keys(broku.h.parts).some((k) => /^hair(Fringe|Temple|Back|Crown)/.test(k))).toBe(false);
    // kairo's weight is its count: a wolf cut of 205 thin strands in eleven layers (a short base for the mass, a rosette, a
    // rising front top and a crown for the shag, stepped sides, the nape to the collar, a parted fringe), one flick and two
    // sideburns
    const kairo = on('male', 'kairo'), jinto = on('male', 'jinto');
    expect(Object.keys(kairo.h.parts).filter((k) => /^hairPepper\d+$/.test(k)).length).toBe(208);
    // the pair kept apart by the nape: kairo's grows past jinto's tapered one
    expect(box(kairo.mesh, /^hairPepper/)[2][0]).toBeLessThan(box(jinto.mesh, /^hairBanana/)[2][0] - 0.03);
    expect(failures(kairo.mesh)).toEqual([]); expect(failures(jinto.mesh)).toEqual([]);
    // broku: no straight-up spike — every rising carrot leans ≥ 30° off the vertical from the front and from the side
    for (const K of ANIME_HAIR_MOVES.broku.hair.shapes.carrots) { const [x, y, z] = K.dir; if (y <= 0) continue; expect(Math.abs(x) / y, JSON.stringify(K.at)).toBeGreaterThanOrEqual(Math.tan(Math.PI / 6)); expect(Math.abs(z) / y, JSON.stringify(K.at)).toBeGreaterThanOrEqual(Math.tan(Math.PI / 6)); }
  });
  it('bidel, the first heroine: bananas only, cap locks, and her eyes clear — nothing but the fringe and the rosette rooted in front of the whorl', () => {
    const fam = (h) => [...new Set(Object.keys(h.parts).map((k) => k.match(/^hair(Pepper|Banana|Carrot)\d+$/)?.[1]).filter(Boolean))];
    // hair points in front of an iris, inside its box seen from the front
    const overEyes = (m) => ['L', 'R'].map((s) => { const b = box(m, new RegExp(`^iris${s}$`)); return m.vertices.filter((p, i) => /^hair/.test(m.pointIds[i]) && p[0] >= b[0][0] && p[0] <= b[0][1] && p[2] >= b[2][0] && p[2] <= b[2][1] && p[1] > b[1][0]).length; });
    const bidel = on('female', 'bidel');
    expect(fam(bidel.h)).toEqual(['Banana']);
    expect(Math.max(...overEyes(bidel.mesh))).toBeLessThanOrEqual(2);
    // the principle: a crown ring rooted ABOVE the whorl's elevation walks forward over the face and covers an eye
    const S = ANIME_HAIR_MOVES.bidel.hair.shapes, high = { ...S, layers: S.layers.map((l, i) => (i === 1 ? { ...l, az: [100, 260], el: [58, 82] } : l)) };
    expect(Math.max(...overEyes(on('female', ['bidel', { shapes: high }]).mesh))).toBeGreaterThan(4);
  });
  it('the face zones: red (each eye, the nose and mouth) and yellow (brows, lids, cheeks, jaw) read per view; the veil is the mystery lever', () => {
    const bidel = on('female', 'bidel').h.hairCoverage.face, jona = on('female', 'jona').h.hairCoverage.face;
    expect(Object.keys(bidel.views)).toEqual(['front', 'three-quarter', 'three-quarter-left']);
    expect(bidel.red.share).toBeLessThanOrEqual(0.15); expect(animeFaceZoneWarnings({ face: bidel })).toEqual([]);
    // jona's swoop veils his right eye: the open face speaks up; a veil lets that ONE eye go, never the other or the mouth
    expect(jona.views.front.eyeR).toBeGreaterThan(0.4);
    expect(animeFaceZoneWarnings({ face: jona }).length).toBeGreaterThan(0); expect(animeFaceZoneWarnings({ face: jona }, { veil: 1 })).toEqual([]);
    const both = { face: { views: { front: { eyeL: 0.5, eyeR: 0.6, center: 0.3, yellow: 0.5 } } } };
    expect(animeFaceZoneWarnings(both, { veil: 1 }).map((w) => w.match(/of (the [a-z ]+?) from/)[1])).toEqual(['the left eye', 'the nose and mouth']);
    expect(faceZoneAllowance(0)).toEqual({ red: 0.15, veiled: 0.15, yellow: 0.75 });
    // the veil is advice only: it never reaches the build, and it validates as a number in [0, 1]
    expect(animeHairForm(resolveAnimeHair(['jona', { veil: 0.8 }]))).toEqual(animeHairForm(resolveAnimeHair('jona')));
    expect(validateAnimeHair({ veil: 2 }).map((e) => e.split(':')[0])).toEqual(['hair.veil']);
  });
  it('selene: peels only, long and heavy on her right — that side falls lower and the mass below the chin sits right; her veil covers the swoop', () => {
    const { h, mesh } = on('female', 'selene');
    expect([...new Set(Object.keys(h.parts).map((k) => k.match(/^hair(Pepper|Banana|Carrot|Peel)\d+$/)?.[1]).filter(Boolean))]).toEqual(['Peel']);
    const hair = mesh.vertices.filter((_, i) => /^hairPeel/.test(mesh.pointIds[i])), low = (f) => Math.min(...hair.filter(f).map((p) => p[2]));
    expect(low((p) => p[0] > 0.04)).toBeLessThan(low((p) => p[0] < -0.04) - 0.05);
    const below = hair.filter((p) => p[2] < 0); expect(below.reduce((a, p) => a + p[0], 0) / below.length).toBeGreaterThan(0.025);
    expect(h.hairCoverage.face.red.zone).toBe('eyeR');
    expect(animeFaceZoneWarnings(h.hairCoverage)).not.toEqual([]); expect(animeFaceZoneWarnings(h.hairCoverage, { veil: h.hair.veil })).toEqual([]);
  });
  it('flick: a petal\'s end hooks out from the head (> 0) or curls under (< 0), the hem held; sintia wears petals kept off the body', () => {
    const lay = (flick) => box(on('female', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'peel', az: [80, 100], el: [50, 50], rows: 1, count: 1, length: 1.2, cap: 1, ...(flick != null ? { flick } : {}) }] } }]).mesh, /^hairPeel/);
    const plain = lay(), out = lay(0.8), under = lay(-0.8);
    expect(out[0][1]).toBeGreaterThan(plain[0][1] + 0.015);   // hooked out to her right
    expect(under[0][1]).toBeLessThan(plain[0][1] + 0.005);   // curled under, never out
    expect(Math.abs(out[2][0] - plain[2][0])).toBeLessThan(0.006); expect(Math.abs(under[2][0] - plain[2][0])).toBeLessThan(0.006);   // the hem held
    expect(validateAnimeHair({ shapes: { layers: [{ shape: 'peel', flick: 1.5 }] } }).map((e) => e.split(':')[0])).toEqual(['hair.shapes.layers[0].flick']);
    const sintia = on('female', 'sintia'), selene = on('female', 'selene');
    expect([...new Set(Object.keys(sintia.h.parts).map((k) => k.match(/^hair(Pepper|Banana|Carrot|Peel)\d+$/)?.[1]).filter(Boolean))]).toEqual(['Peel']);
    // manageable: below the chin less of her hair hangs before the body than selene's (the petals fall behind the shoulders)
    const chin = box(sintia.mesh, /^face$/)[2][0], fore = ({ mesh }) => { const ps = mesh.vertices.filter((p, i) => /^hairPeel/.test(mesh.pointIds[i]) && p[2] < chin); return ps.filter((p) => p[1] > 0.03).length / ps.length; };
    expect(fore(sintia)).toBeLessThan(0.28); expect(fore(sintia)).toBeLessThan(fore(selene));
    // the curtain bangs leave both eyes open: no veil asked, no advice
    expect(sintia.h.hair.veil).toBeUndefined(); expect(animeFaceZoneWarnings(sintia.h.hairCoverage)).toEqual([]);
  });
  it('gather: a lock walks the scalp into its tie and ends there, never falling past it; frieda wears twin tails, frieda-pony one', () => {
    const lay = (extra) => box(on('female', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'peel', az: [120, 240], el: [10, 80], rows: 2, count: 8, length: 1.2, cap: 1, ...extra }] } }]).mesh, /^hairPeel/);
    const free = lay({}), tied = lay({ gather: [180, 40] }), tie = box(on('female', 'short').mesh, /^face$/)[2];
    expect(tied[2][0]).toBeGreaterThan(free[2][0] + 0.05);   // the free locks fall; the gathered ones stop at the tie
    expect(tied[2][0]).toBeGreaterThan(tie[0]);   // above the chin: the tie, not a fall
    expect(validateAnimeHair({ shapes: { layers: [{ shape: 'peel', gather: [180, 95] }] } }).map((e) => e.split(':')[0])).toEqual(['hair.shapes.layers[0].gather']);
    for (const cut of ['frieda', 'frieda-pony']) {
      const { h, mesh } = on('female', cut), chin = box(mesh, /^face$/)[2][0];
      expect([...new Set(Object.keys(h.parts).map((k) => k.match(/^hair(Pepper|Banana|Carrot|Peel)\d+$/)?.[1]).filter(Boolean))], cut).toEqual(['Peel']);
      expect(box(mesh, /^hairPeel/)[2][0], cut).toBeLessThan(chin - 0.12);   // the tails hang well past the chin
      expect(animeFaceZoneWarnings(h.hairCoverage), cut).toEqual([]);
    }
    // frieda's twin tails are tied HIGH: from the front the hair beside the head rises far above where ties
    // behind the ears would put it
    const S = ANIME_HAIR_MOVES.frieda.hair.shapes, lowTie = (a) => [a[0] > 180 ? 212 : 148, 24];
    const low = { ...S, layers: S.layers.map((l) => (l.gather ? { ...l, gather: lowTie(l.gather) } : l)), peels: S.peels.map((p) => ({ ...p, at: lowTie(p.at) })) };
    const sideTop = ({ mesh }) => { const fx = Math.max(...box(mesh, /^face$/)[0].map(Math.abs)); return Math.max(...mesh.vertices.filter((p, i) => /^hairPeel/.test(mesh.pointIds[i]) && Math.abs(p[0]) > fx * 1.25).map((p) => p[2])); };
    expect(sideTop(on('female', 'frieda'))).toBeGreaterThan(sideTop(on('female', ['frieda', { shapes: low }])) + 0.08);
  });
  it('hem: a layer cut on a LEVEL line, the bangs on their own (fringeHem); blunt ends keep their width; hiraku and miwako are blunt bobs', () => {
    const cut = (extra) => on('male', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], whorl: [180, 88], layers: [{ shape: 'banana', az: [-20, 20], el: [80, 80], rows: 1, count: 2, length: 3, fringe: 3, cap: 1, droop: 1.4, ...extra }, { shape: 'banana', az: [85, 95], el: [80, 80], rows: 1, count: 1, length: 3, cap: 1, droop: 1.4, ...extra }] } }]).mesh;
    const low = (m, re) => Math.min(...m.vertices.filter((p, i) => re.test(m.pointIds[i].split('/')[0])).map((p) => p[2]));
    // the front and the side end on the same line, wherever they grew; a deeper hem cuts lower
    const m = cut({ hem: 1, blunt: 1 }); expect(Math.abs(low(m, /^hairBanana[01]$/) - low(m, /^hairBanana2$/))).toBeLessThan(0.008);
    expect(low(cut({ hem: 1.4, blunt: 1 }), /^hairBanana2$/)).toBeLessThan(low(m, /^hairBanana2$/) - 0.03);
    // fringeHem: the locks leaving over the face end at the brow, the side at its own hem
    const f = cut({ hem: 1.4, fringeHem: 0.38, blunt: 1 }); expect(low(f, /^hairBanana[01]$/)).toBeGreaterThan(low(f, /^hairBanana2$/) + 0.08);
    // blunt: the cut end keeps its width (a pointed lock narrows to nothing)
    const endWidth = (mm) => { const ps = mm.vertices.filter((p, i) => /^hairBanana2$/.test(mm.pointIds[i].split('/')[0])), z0 = Math.min(...ps.map((p) => p[2])), near = ps.filter((p) => p[2] < z0 + 0.012); return Math.max(...near.map((p) => p[1])) - Math.min(...near.map((p) => p[1])); };
    expect(endWidth(cut({ hem: 1, blunt: 1 }))).toBeGreaterThan(endWidth(cut({ hem: 1 })) * 1.5);
    expect(validateAnimeHair({ shapes: { layers: [{ shape: 'banana', hem: 7, blunt: 2 }] } }).map((e) => e.split(':')[0])).toEqual(['hair.shapes.layers[0].hem', 'hair.shapes.layers[0].blunt']);
    for (const [cut2, preset] of [['hiraku', 'male'], ['miwako', 'female']]) {
      const { h, mesh } = on(preset, cut2), chin = box(mesh, /^face$/)[2][0];
      expect([...new Set(Object.keys(h.parts).map((k) => k.match(/^hair(Pepper|Banana|Carrot|Peel)\d+$/)?.[1]).filter(Boolean))], cut2).toEqual(['Banana']);
      expect(animeFaceZoneWarnings(h.hairCoverage), cut2).toEqual([]);
      expect(box(mesh, /^hairBanana/)[2][0], cut2).toBeGreaterThan(chin - 0.12);   // a bob: nothing below the neck
    }
  });
  it('cap locks grow from the dome and lie over it: from the crown they come out longer, to the same hem; the fringe is cut shorter', () => {
    const cap = (el, extra = {}) => box(on('male', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'banana', az: [80, 280], el: [el, el], rows: 1, count: 6, length: 0.5, cap: 1, ...extra }] } }]).mesh, /^hairBanana/);
    const high = cap(75), low = cap(30);
    expect(high[2][1]).toBeGreaterThan(low[2][1] + 0.02);   // rooted higher
    expect(Math.abs(high[2][0] - low[2][0])).toBeLessThan(0.025);   // the same hem: so longer by the dome it crosses
    // a lock leaving over the face falls only its fringe
    const front = (fringe) => box(on('male', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'banana', az: [-20, 20], el: [70, 70], rows: 1, count: 3, length: 0.8, cap: 1, ...(fringe != null ? { fringe } : {}) }] } }]).mesh, /^hairBanana/)[2][0];
    expect(front(0.15)).toBeGreaterThan(front() + 0.03);
    // the volume sits where the locks leave the head (its widest), not on the dome: the hair stands furthest out there
    const m = on('male', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'banana', az: [0, 360], el: [70, 70], rows: 1, count: 8, length: 0.5, cap: 1 }] } }]).mesh;
    const ps = m.vertices.filter((_, i) => /^hairBanana/.test(m.pointIds[i])), zs = ps.map((p) => p[2]), [z0, z1] = [Math.min(...zs), Math.max(...zs)];
    const widest = ps.reduce((a, p) => (Math.hypot(p[0], p[1]) > Math.hypot(a[0], a[1]) ? p : a));
    expect(widest[2]).toBeLessThan(z1 - 0.35 * (z1 - z0));
  });
  it('the shaped hair never cuts through the body it is worn on: below the chin no hair point is inside the neck or torso', () => {
    const plan = humanoidPlan({ preset: 'male', head: 'anime', hair: 'kairo' }), mesh = compileLayered(expandPlan(plan));
    const part = (i) => mesh.pointIds[i].split('/')[0], chin = Math.min(...mesh.vertices.filter((_, i) => part(i) === 'face').map((v) => v[2]));
    const tris = mesh.faces.filter((f) => ['torso', 'neck'].includes(part(f[0]))).flatMap((f) => f.slice(1, -1).map((_, k) => [f[0], f[k + 1], f[k + 2]].map((i) => mesh.vertices[i])));
    // inside by ray parity (a ray along +x, nudged off the axes)
    const crosses = (o, [a, b, c]) => { const e1 = [0, 1, 2].map((k) => b[k] - a[k]), e2 = [0, 1, 2].map((k) => c[k] - a[k]), d = [1, 1e-4, 2e-4], cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dt = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      const p = cr(d, e2), det = dt(e1, p); if (Math.abs(det) < 1e-12) return false; const t0 = [0, 1, 2].map((k) => o[k] - a[k]), u = dt(t0, p) / det; if (u < 0 || u > 1) return false; const q = cr(t0, e1), v = dt(d, q) / det; return v >= 0 && u + v <= 1 && dt(e2, q) / det > 0; };
    const low = mesh.vertices.filter((v, i) => /^hairPepper/.test(part(i)) && v[2] < chin);
    expect(low.length).toBeGreaterThan(50);
    expect(low.filter((v) => tris.filter((t) => crosses(v, t)).length % 2 === 1).length).toBe(0);
  });
  it('the layers flow from the whorl along the head: their tips stay near the skull, never a sea urchin; scale grows the style', () => {
    const lay = (extra = {}) => on('male', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'pepper', az: [60, 300], el: [10, 40], rows: 2, count: 12, length: 0.9, ...extra }] } }]).mesh;
    const reach = (m) => Math.max(...box(m, /^hairPepper/)[0].map(Math.abs));
    expect(failures(lay())).toEqual([]);
    expect(reach(lay())).toBeLessThan(reach(lay({ lift: 1.5, droop: 0 })) - 0.02);
    // cover: bananas and peppers TILE by default — each widened at its root to overlap its row neighbours
    const rootW = (m) => { const ps = m.pointIds.map((id, i) => (id.startsWith('hairPepper0/') ? m.vertices[i] : null)).filter(Boolean); return Math.max(...ps.map((p) => p[0])) - Math.min(...ps.map((p) => p[0])); };
    expect(rootW(lay({ width: 0.02 }))).toBeGreaterThan(rootW(lay({ width: 0.02, cover: 0 })) * 1.5);
    // swirl turns a layer's flow one way: a front fringe swept toward the hero's right, never a validated twin past ±90°
    const fringe = (swirl) => box(on('male', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'pepper', az: [-30, 30], el: [30, 46], rows: 1, count: 5, length: 0.6, swirl }] } }]).mesh, /^hairPepper/)[0];
    expect(fringe(40)[0] + fringe(40)[1]).toBeGreaterThan(fringe(0)[0] + fringe(0)[1] + 0.02);
    expect(validateAnimeHair({ shapes: { layers: [{ shape: 'pepper', swirl: 120 }] } }).map((e) => e.split(':')[0])).toEqual(['hair.shapes.layers[0].swirl']);
    const big = on('male', ['broku', { shapes: { ...ANIME_HAIR_MOVES.broku.hair.shapes, scale: 1.6 } }]).h, small = on('male', ['broku', { shapes: { ...ANIME_HAIR_MOVES.broku.hair.shapes, scale: 1 } }]).h;
    expect(big.hairMeasures.top_m).toBeGreaterThan(small.hairMeasures.top_m + 0.02);
  });
  it('the sideburn patches: every anime head with hair covers the skin before each ear, in the hair colour; a bald head shows its skin', () => {
    // (the graphic face's ears sit EAR_INSET closer in than the studio's: snug against the patch)
    for (const [preset, hair] of [['male', 'short'], ['female', 'long'], ['male', 'jona']]) {
      const { h, mesh } = on(preset, hair);
      for (const s of ['L', 'R']) {
        const b = box(mesh, new RegExp(`^hairSideburn${s}$`)), ear = box(mesh, new RegExp(`^ear${s}$`));
        expect(h.parts[`hairSideburn${s}`].group, `${preset} ${hair}`).toBe('Hair');
        expect(b[1][1], `${preset} ${hair} ${s}`).toBeGreaterThan(ear[1][1]);   // reaches further forward than the ear: before it
        const span = ear[2][1] - ear[2][0]; expect(Math.abs(b[2][0] - ear[2][0])).toBeLessThan(0.12 * span); expect(b[2][1]).toBeGreaterThan(ear[2][1]);   // from above the ear (up under the hairline) down to the ear's bottom
      }
      expect(failures(mesh)).toEqual([]);
    }
    expect(Object.keys(animeHead({ preset: 'male', hair: 'none' }).parts).some((k) => /Sideburn/.test(k))).toBe(false);
  });
  it('the moustache: two locks on the upper lip, either side of the middle, in front of the face and below the eyes', () => {
    const plain = on('male', 'short'), mo = on('male', ['short', { moustache: { length: 0.5, width: 0.18, curl: 0.5 } }]);
    expect(Object.keys(plain.h.parts).filter((k) => /Moustache/.test(k))).toEqual([]);   // absent: no part
    expect(failures(mo.mesh)).toEqual([]);
    const [r, l] = [box(mo.mesh, /^hairMoustacheR$/), box(mo.mesh, /^hairMoustacheL$/)], face = box(mo.mesh, /^face$/), eye = box(mo.mesh, /^irisR$/);
    expect(r[0][1]).toBeGreaterThan(0); expect(l[0][0]).toBeLessThan(0);                  // one each side
    expect(r[1][1]).toBeGreaterThan(face[1][1] - 0.04 * (face[1][1] - face[1][0]));       // standing at the front of the face
    expect(r[2][1]).toBeLessThan(eye[2][0]); expect(r[2][0]).toBeGreaterThan(face[2][0]); // below the eyes, above the chin
    expect(on('male', ['short', { moustache: 0 }]).h.parts.hairMoustacheR).toBeUndefined();
    expect(validateAnimeHair({ moustache: { length: 3, wax: 1 } }).map((e) => e.split(':')[0])).toEqual(['hair.moustache.length', 'hair.moustache.wax']);
  });
  it('the sideburns: on any style, before the ears, in the family of the style; the shape and amount by word', () => {
    const plain = on('female', 'long'), burns = on('female', ['long', { sideburns: { length: 0.5 } }]);
    expect(Object.keys(plain.h.parts).filter((k) => /^hairBanana/.test(k))).toEqual([]);
    expect(['hairBanana0', 'hairBanana1'].every((k) => burns.h.parts[k])).toBe(true);
    expect(failures(burns.mesh)).toEqual([]);
    const [r, l] = [box(burns.mesh, /^hairBanana0$/), box(burns.mesh, /^hairBanana1$/)], ear = box(burns.mesh, /^earR$/);
    expect(r[0][0]).toBeGreaterThan(0); expect(l[0][1]).toBeLessThan(0); expect(r[1][1]).toBeGreaterThan(ear[1][0]);   // either side, in front of the ear
    expect(on('female', ['long', { sideburns: { length: 0.5, shape: 'carrot' } }]).h.parts.hairCarrot0).toBeDefined();
    expect(on('female', ['long', { sideburns: { amount: 0 } }]).h.parts.hairBanana0).toBeUndefined();
    expect(validateAnimeHair({ sideburns: { length: 2, shape: 'leek', tilt: 1 } }).map((e) => e.split(':')[0])).toEqual(['hair.sideburns.length', 'hair.sideburns.shape', 'hair.sideburns.tilt']);
    expect(validateAnimeHair({ shapes: { scale: 3, whorl: [0, 120], layers: [{ shape: 'leek' }, { shape: 'pepper', count: 200, el: [0, 100] }] } }).map((e) => e.split(':')[0])).toEqual(['hair.shapes.scale', 'hair.shapes.whorl', 'hair.shapes.layers[0]', 'hair.shapes.layers[1].el', 'hair.shapes.layers[1].count']);
    // a rosette about the whorl: the layer anchored by angle from the whorl, closed, covering the crown
    expect(validateAnimeHair({ shapes: { layers: [{ shape: 'pepper', around: [0, 120] }] } }).map((e) => e.split(':')[0])).toEqual(['hair.shapes.layers[0].around']);
    const rose = on('male', ['short', { shapes: { replace: ['fringe', 'temple', 'back', 'crown'], layers: [{ shape: 'banana', around: [4, 22], rows: 2, count: 12, length: 0.9 }] } }]);
    expect(failures(rose.mesh)).toEqual([]); expect(box(rose.mesh, /^hairBanana/)[2][1]).toBeGreaterThan(box(rose.mesh, /^face$/)[2][1]);
  });
  it('the shapes: validated by name, built closed, the replaced groups gone and the rest kept', () => {
    expect(validateAnimeHair({ shapes: { replace: ['fringe', 'mane'], peppers: [{ at: [0, 120] }], bananas: [{ at: [0, 10] }], carrots: [{ at: [0, 40], dir: [0, 0, 0], base: 2 }], beans: [] } }).map((e) => e.split(':')[0]))
      .toEqual(['hair.shapes.replace', 'hair.shapes.peppers[0].at', 'hair.shapes.bananas[0].dir', 'hair.shapes.carrots[0].dir', 'hair.shapes.carrots[0].base', 'hair.shapes.beans']);
    const one = on('male', ['short', { shapes: { replace: ['crown'], peppers: [{ at: [180, 60], length: 0.7, width: 0.08 }], bananas: [{ at: [0, 5], dir: [0, -1, -0.2] }], carrots: [{ at: [90, 50], dir: [1, 0.3, 0.3] }] } }]);
    expect(failures(one.mesh)).toEqual([]);
    expect(['hairPepper0', 'hairBanana0', 'hairCarrot0', 'hairFringe1', 'hairBack1'].every((k) => one.h.parts[k])).toBe(true);
    expect(one.h.parts.hairCrownL0).toBeUndefined(); expect(animeLockPart('carrot-12')).toBe('hairCarrot12');
    // a carrot reaches along its direction; a pepper stands off the head
    expect(box(one.mesh, /^hairCarrot0$/)[0][1]).toBeGreaterThan(box(one.mesh, /^face$/)[0][1] + 0.05);
  });
});

describe('anime head: the spine law (hair-spine.js) — a lock true to its length, a still wind', () => {
  const hairPts = (h) => { const m = compileLayered(h); return m.vertices.filter((_, i) => /^hair/.test(m.pointIds[i])); };
  const ext = (pts, k) => [Math.min(...pts.map((p) => p[k])), Math.max(...pts.map((p) => p[k]))];
  it('the word validates, composes and is sparse; absent, the head is the bytes it was', () => {
    expect(validateAnimeHair({ spine: 'elastica' })).toEqual([]);
    expect(validateAnimeHair({ spine: { stiffness: 'springy', wind: { R: 2, dir: 90 } } })).toEqual([]);
    expect(validateAnimeHair({ spine: { stiffness: 'floppy' } })[0]).toMatch(/hair\.spine\.stiffness/);
    expect('spine' in resolveAnimeHair('bob')).toBe(false);
    expect(resolveAnimeHair(['bob', { spine: { wind: { R: 1, dir: 0 } } }, { spine: { stiffness: 'stiff' } }]).spine).toEqual({ wind: { R: 1, dir: 0 }, stiffness: 'stiff' });
    expect(animeHairForm(resolveAnimeHair({ spine: 'elastica' })).spine).toEqual({ law: 'elastica' });
  });
  for (const preset of ['female', 'male']) it(`${preset}: a spine without wind moves no clump of the default; the wind streams the hair downwind, the eyes still read, the parts close`, () => {
    const still = animeHead({ preset }), word = animeHead({ preset, hair: { spine: 'elastica' } });
    expect(word.parts).toEqual(still.parts);   // the default grows no cap-lock fall: nothing for the length law to change
    const left = animeHead({ preset, hair: { spine: { wind: { R: 2, dir: 90 } } } }), face = animeHead({ preset, hair: { spine: { wind: { R: 2, dir: 0 } } } });
    const s = hairPts(still), l = hairPts(left), f = hairPts(face);
    expect(ext(l, 0)[1]).toBeGreaterThan(ext(s, 0)[1] + 0.005);   // from the left: the hair streams to +x
    expect(ext(f, 1)[0]).toBeLessThan(ext(s, 1)[0] - 0.003);      // from the face: the hair streams back (−y)
    expect(Object.keys(left.parts)).toEqual(Object.keys(still.parts));
    for (const h of [left, face]) {
      const mesh = compileLayered(h);
      expect(Object.entries(auditLayered(mesh)).filter(([, r]) => !r.pass).map(([n]) => n)).toEqual([]);
      const ex = layeredExposure(mesh, { res: 256 }); for (const e of ['irisR', 'irisL']) expect(ex.parts[e].flag).toBe('reads');
    }
  });
  it('stiffness: a stiff clump holds its shape in the wind, a springy one streams', () => {
    const still = hairPts(animeHead({ preset: 'female' })), stiff = hairPts(animeHead({ preset: 'female', hair: { spine: { stiffness: 'stiff', wind: { R: 2, dir: 90 } } } })), springy = hairPts(animeHead({ preset: 'female', hair: { spine: { stiffness: 'springy', wind: { R: 2, dir: 90 } } } }));
    expect(ext(springy, 0)[1] - ext(still, 0)[1]).toBeGreaterThan(2 * (ext(stiff, 0)[1] - ext(still, 0)[1]));
  });
  it('a cap-lock fall is its length: the spine word shortens a bent C to its length word', () => {
    // selene's peels walk the dome and fall; their fall's arc was the chord plus the bend's run
    const today = hairPts(animeHead({ preset: 'female', hair: 'selene' })), grown = hairPts(animeHead({ preset: 'female', hair: ['selene', { spine: 'elastica' }] }));
    expect(ext(grown, 2)[0]).toBeGreaterThan(ext(today, 2)[0]);   // the hem rises: the falls no longer run long
  });
  it('regions and clumps: a stiff front holds in the wind while the rest streams; a curl winds a lock into a drill, closed', () => {
    const still = animeHead({ preset: 'male' }), mixed = animeHead({ preset: 'male', hair: { spine: { wind: { R: 2, dir: 90 }, regions: { front: { stiffness: 'stiff' } } } } }), all = animeHead({ preset: 'male', hair: { spine: { wind: { R: 2, dir: 90 } } } });
    const fringe = (h) => { const m = compileLayered(h); return m.vertices.filter((_, i) => /^hairFringe/.test(m.pointIds[i])); };
    const moved = (a, b) => Math.max(...a.map((p, i) => Math.hypot(...p.map((v, k) => v - b[i][k]))));
    expect(moved(fringe(mixed), fringe(still))).toBeLessThan(moved(fringe(all), fringe(still)) * 0.7);   // measured 0.53
    const drill = animeHead({ preset: 'female', hair: ['side-tail', { spine: { regions: { tail: { curl: { radius: 0.015, turns: 4, from: 0.2 } } } } }] });
    const tail = animeHead({ preset: 'female', hair: 'side-tail' });
    expect(Object.keys(drill.parts.hairTail.offsets).length).toBeGreaterThan(Object.keys(tail.parts.hairTail.offsets).length);   // rings enough to draw the coil
    expect(Object.entries(auditLayered(compileLayered(drill))).filter(([, r]) => !r.pass).map(([n]) => n)).toEqual([]);
    expect(validateAnimeHair({ spine: { locks: { 'fringe-3': { stiffness: 'stiff' } } } })).toEqual([]);
  });
});

