// outfit.test.js — OUTFIT BUILDS (outfit/expand.js): the cards, the laws, the dials and the passes, on the hero door.
import { describe, it, expect } from 'vitest';
import { SEEDED_OUTFITS, validateOutfitCard } from './styles.js';
import { expandOutfit, validateOutfitBuild, OUTFIT_LAWS_VERSION, GARMENT_ROLES, MOTIF_NAMES } from './expand.js';
import { stepLength, outfitProportion } from './principles.js';
import { heroRecord, heroPlanOf, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered, auditLayered } from '../polygonizer/station-loft.js';
import { bindLayered } from '../polygonizer/station-loft-rig.js';
import { dressSilhouette, SILHOUETTE_BANDS } from '../polygonizer/dress-silhouette.js';

const build = (style, more = {}) => ({ type: 'outfit', style, ...more });
const wear = (spec) => { const hero = heroRecord({ detail: 'swimsuit', ...spec }); const plan = heroPlanOf(hero); const recipe = expandPlan(plan); return { hero, plan, recipe, mesh: compileLayered(recipe) }; };
const groupsOf = (mesh) => new Set(mesh.groups);
const STRUCT = new Set(['torso', 'pelvis', 'neck', 'upperArm', 'foreArm', 'thigh', 'shank', 'foot', 'hallux', 'pectoral']);
// each garment piece and edge is its own pass, worn on each core and cast: the fewest card × core × cast cases that
// run every one (greedy cover over the cut's trace, in code; the trace costs nothing, a wear costs a mesh)
const WEARS = (() => {
  const cases = Object.keys(SEEDED_OUTFITS).flatMap((style) => ['structured', 'streamlined'].flatMap((core) => ['male', 'female'].map((cast) => [style, core, cast])));
  const traces = new Map(Object.keys(SEEDED_OUTFITS).map((id) => [id, expandOutfit(build(id), { have: STRUCT, scale: 1 }).trace]));
  const keysOf = ([style, core, cast]) => { const t = traces.get(style);
    return [...t.pieces.map((p) => `piece:${p}`), ...t.edges.map((e) => `edge:${e}`), `dress:${!!t.dress}`, `core:${core}`, `cast:${cast}`, `on:${core}/${cast}`]; };
  const left = new Set(cases.flatMap(keysOf)), picked = [];
  while (left.size) {
    const gain = (c) => keysOf(c).filter((k) => left.has(k)).length;
    const best = cases.reduce((a, b) => (gain(b) > gain(a) ? b : a));
    picked.push(best); for (const k of keysOf(best)) left.delete(k);
  }
  return picked;
})();

describe('the cards', () => {
  it('every seeded card is plain JSON and valid', () => {
    for (const [id, card] of Object.entries(SEEDED_OUTFITS)) {
      expect(JSON.parse(JSON.stringify(card)), id).toEqual(card);
      expect(validateOutfitCard(card), id).toEqual([]);
      expect(validateOutfitBuild(build(id)), id).toEqual([]);
    }
  });
  it('cuts a strapless top at the underarm and keeps the exposed shoulder as skin', () => {
    const outfit = build('casual', { language: { top: { neckline: 'strapless', sleeve: 'long', collar: true } } });
    expect(validateOutfitBuild(outfit)).toEqual([]);
    const cut = expandOutfit(outfit, {
      have: new Set([...STRUCT, 'shoulderCone', 'shoulderWeb', 'shoulderBall']),
      drawn: 'anime', shirtSurface: true,
    });
    const bodice = cut.garments.find(piece => piece.id === 'top');
    expect(bodice).toMatchObject({ u: [0, 2.5], bridgeChest: true });
    expect(bodice.shoulder).toBeUndefined();
    expect(cut.garments.some(piece => /^top(Sleeve|Cuff|Collar|Rib)/.test(piece.id))).toBe(false);
    expect(cut.paint).toEqual(expect.arrayContaining([
      { part: ['torso', 'neck', 'shoulderBall', 'shoulderCone', 'shoulderWeb', 'upperArm', 'foreArm'], group: 'Skin' },
    ]));
  });
  it('opts the fitted petal slip and shell into a common contour together at laws 20', () => {
    const surface = { have: new Set([...STRUCT, 'bust']), drawn: 'anime', shirtSurface: true };
    function panels(laws, construction) {
      const outfit = build('casual', { laws, language: {
        construction, dress: true, tuck: true, top: { neckline: 'strapless', fit: 'fitted' },
        bottom: { kind: 'skirt', leg: 'midi', cut: 'aline' },
        outer: { neckline: 'strapless', hem: 'knee', drapeCut: 'petal', cloth: 'silk' },
      } });
      return expandOutfit(outfit, surface).garments.filter(g => g.contourFront).map(g => g.id);
    }
    expect(panels(19, 'tailored')).toEqual([]);
    expect(panels(20)).toEqual([]);
    expect(panels(20, 'tailored')).toEqual(['top', 'outer']);
  });
  it('carries the diamond border with the pleats and dresses Iris without changing the studio light', () => {
    const language = {
      dress: true, tuck: true, top: { neckline: 'strapless', fit: 'fitted' },
      bottom: { kind: 'skirt', leg: 'midi', cut: 'aline' },
      outer: { neckline: 'strapless', hem: 'knee', drapeCut: 'petal', petalTrim: 'diamond' },
    };
    const outfit = build('casual', { language, materials: { Outer: 'silk', Buckle: 'gold' } });
    expect(validateOutfitBuild(outfit)).toEqual([]);
    expect(validateOutfitBuild({ ...outfit, materials: { Outer: 'missing' } })[0]).toMatch(/materials/);
    const hero = heroRecord({ cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: ['heroine'],
      hair: { ripple: 0.52 }, outfit });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    expect(recipe.parts.hairFormBackC.hairRipple).toBe(0.52);
    expect(recipe.surfaces.Outer).toBe('silk');
    const mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe);
    const i = mesh.pointIds.indexOf('skirt_skirt/st_welt.front');
    expect(i).toBeGreaterThan(-1);
    expect(skin.weights[i][1]).toBeGreaterThan(0);
    const audit = auditLayered(mesh);
    const band = recipe.parts.petalWaist, skirt = recipe.parts.outerSkirt_skirt;
    const bottom = band.stations.at(-1).points;
    expect(bottom.front[2]).toBeLessThan(bottom.back[2]);
    expect(bottom.front[2]).toBeGreaterThan(recipe.parts.petalClasp.stations[1].points.front[2]);
    expect(band.bandGroups['st3-st4']).toContain('Buckle');
    expect(Object.keys(band.bind.blend)).toHaveLength(band.slots.length * band.stations.length);
    const piping = skirt.stations.findIndex(s => s.id === 'st_piping');
    const back = offset => skirt.stations[piping + offset].points.back[1];
    // The gold cord stands proud of the straight line to the hem.
    expect(back(0)).toBeLessThan(back(-1) * .14 + back(2) * .86);
    const bodice = recipe.parts.outer_torso;
    expect(recipe.parts.top_torso.slots).not.toContain('frontJoinR');
    expect(bodice.slots).toContain('frontJoinR');
    const half = bodice.slots.length / 2;
    const path = bodice.slots.slice(0, half + 1).map(s => bodice.slotT[s]);
    for (let j = 1; j < half; j++) {
      expect(bodice.slots.at(-j)).toBe(bodice.slots[j].replace(/R$/, 'L'));
      expect(path[j]).toBeGreaterThan(path[j - 1]);
    }
    const facing = bodice.stations.slice(-5);
    expect(bodice.bandGroups['st_neck0-st_neck1']).toEqual(Array(half).fill('Buckle'));
    for (const row of facing.slice(1, -1)) {
      for (const slot of bodice.slots) {
        const weights = bodice.bind.blend[row.id + '.' + slot];
        expect(Object.values(weights).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      }
    }
    const lip = facing.at(-1).points.front;
    expect(bodice.caps.tip[2]).toBeLessThan(lip[2]);
    const slip = recipe.parts.top_torso.stations.map(row => row.points.front);
    const k = slip.findIndex(p => p[2] >= lip[2]);
    expect(k).toBeGreaterThan(0);
    const lo = slip[k - 1], hi = slip[k];
    expect(lip[1]).toBeGreaterThan(lo[1] + (hi[1] - lo[1]) * (lip[2] - lo[2]) / (hi[2] - lo[2]));
    for (const id of ['outer_torso', 'petalWaist', 'skirt_skirt', 'outerSkirt_skirt', 'hairFormBackC']) expect(audit[id].pass).toBe(true);
  });
  it('fits both library cards on the authored anime rig and keeps narrow trim above the ankle', () => {
    const outfit = build('casual', { language: { hands: 'vesperGloves', feet: 'vesperBoots' } });
    const hero = heroRecord({ cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: ['heroine'], outfit });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const mesh = compileLayered(recipe), audit = auditLayered(mesh);
    bindLayered(mesh, recipe);
    for (const side of ['R', 'L']) {
      for (const name of ['vesperGloves_hand', 'vesperGloves_index', 'vesperGlovesCuff_foreArm', 'vesperBootsHeel_foot', 'vesperBootsBand0_shank']) {
        expect(audit[name + side]?.pass, name + side).toBe(true);
      }
      const band = recipe.parts['vesperBootsBand0_shank' + side];
      const [a, b] = band.stations.map(st => st.points.front);
      expect(Math.hypot(...a.map((x, i) => x - b[i]))).toBeLessThan(0.009);
      expect(band.bind.bone).toBe('shank' + side);
      expect(Object.values(band.bind.blend).some(weights => weights['foot' + side])).toBe(false);
    }
  });
  it('opens the petal hem at the front and keeps the pleated slip underneath', () => {
    const language = {
      dress: true, tuck: true,
      top: { neckline: 'strapless', fit: 'fitted' },
      bottom: { kind: 'skirt', leg: 'midi', cut: 'aline' },
      outer: { neckline: 'strapless', hem: 'knee', drapeCut: 'petal' },
    };
    const outfit = build('casual', { language });
    expect(validateOutfitBuild(outfit)).toEqual([]);
    const { recipe, mesh } = wear({ cast: 'female', head: 'anime', animeStyle: 'modern-anime', outfit });
    const { outerSkirt_skirt: outer, skirt_skirt: slip } = recipe.parts;
    const hem = outer.stations[11].points;
    const width = s => Math.max(...Object.values(s.points).map(p => Math.abs(p[0])));
    const above = recipe.parts.outer_torso.stations[1];
    const waist = outer.stations[0];
    expect(width(waist)).toBeLessThan(width(above) + 0.6 * (above.points.front[2] - waist.points.front[2]));
    expect(width(waist)).toBeLessThan(width(outer.stations[1]));
    expect(recipe.parts.petalWaist).toBeUndefined();
    expect(recipe.parts.outer_torso.slots).not.toContain('frontJoinR');
    expect(recipe.parts.petalClasp.stations[1].points.front[1]).toBeGreaterThan(hem.front[1]);
    expect(hem.front[2]).toBeGreaterThan(hem.back[2]);
    expect(hem.back[2]).toBeGreaterThan(slip.stations[11].points.back[2]);
    expect(slip.bandGroups['st9-st10']).toContain('TopFold');
    const audit = auditLayered(mesh);
    for (const id of ['outer_torso', 'outerSkirt_skirt', 'skirt_skirt', 'petalClasp']) expect(audit[id].pass).toBe(true);
    expect(validateOutfitBuild(build('casual', { language: { ...language, dress: false } }))[0]).toMatch(/drapeCut/);
  });
  it('cuts a shorter strapless dress over a separate slip', () => {
    const language = {
      dress: true, tuck: true,
      top: { neckline: 'strapless' },
      bottom: { kind: 'skirt', leg: 'midi' },
      outer: { neckline: 'strapless', hem: 'knee' },
    };
    const outfit = build('casual', { language });
    const cut = expandOutfit(outfit, { have: STRUCT, drawn: 'anime', shirtSurface: true });
    const pieces = Object.fromEntries(cut.garments.map(piece => [piece.id, piece]));
    expect(pieces.top).toMatchObject({ u: [0, 2.5], bridgeChest: true, group: 'Top' });
    expect(pieces.outer).toMatchObject({ u: [0, 2.16], bridgeChest: true, group: 'Outer' });
    expect(pieces.outer.shoulder).toBeUndefined();
    expect(pieces.skirt.to).toEqual({ part: 'shank', run: 0.5 });
    expect(pieces.outerSkirt.to).toEqual({ part: 'thigh', run: 1 });
    expect(pieces.outerTail).toBeDefined();
    expect(cut.garments.indexOf(pieces.skirt)).toBeLessThan(cut.garments.indexOf(pieces.outerSkirt));
    expect(validateOutfitBuild(build('casual', { language: { ...language, top: false } }))).toEqual(
      [expect.stringMatching(/outer.neckline.*strapless top/)],
    );
  });
  it('refuses by name', () => {
    expect(validateOutfitBuild(build('gala'))[0]).toMatch(/'gala' is not a sample/);
    expect(validateOutfitBuild(build('casual', { dials: { fit: 2 } }))).toEqual(['outfit.dials.fit: a number 0–1']);
    expect(validateOutfitBuild(build('casual', { dials: { drape: 1 } }))[0]).toMatch(/not a dial/);
    expect(validateOutfitBuild(build('casual', { language: { top: { sleeve: 'puffed' } } }))[0]).toMatch(/sleeve: 'puffed'/);
    expect(validateOutfitBuild(build('casual', { laws: 99 }))[0]).toMatch(/outfit laws 1/);
    expect(() => heroRecord({ outfit: build('gala') })).toThrow(/'gala' is not a sample/);
  });
});

describe('the laws as arithmetic', () => {
  it('law 3: coverage steps a length shorter per third, never past the shortest', () => {
    expect(stepLength('sleeve', 'long', 1)).toBe('long');
    expect(stepLength('sleeve', 'long', 0.67)).toBe('threeQuarter');
    expect(stepLength('leg', 'short', 0)).toBe('brief');
  });
  it('laws 1, 2, 8: fit and stylize move ease, hang and trims one way', () => {
    const a = outfitProportion({ fit: 0, stylize: 0 }), b = outfitProportion({ fit: 1, stylize: 0 }), c = outfitProportion({ fit: 1, stylize: 1 });
    expect(b.ease).toBeGreaterThan(a.ease); expect(b.hang).toBeGreaterThan(a.hang); expect(c.ease).toBeGreaterThan(b.ease); expect(c.trim).toBeGreaterThan(b.trim);
  });
});

describe('the passes', () => {
  it('every piece and edge, on both casts and both cores: built, audit clean, bound, laws stamped, the edges in the readout', () => {
    for (const [style, core, cast] of WEARS) {
      const { hero, recipe, mesh } = wear({ cast, core, outfit: build(style) });
      expect(hero.outfit.laws, style).toBe(OUTFIT_LAWS_VERSION);
      expect(Object.entries(auditLayered(mesh)).filter(([, r]) => !r.pass).map(([n]) => n), `${style} ${core} ${cast}`).toEqual([]);
      expect(() => bindLayered(mesh, recipe)).not.toThrow();
    }
  });
  it('the card\'s tones reach the recipe (through the head\'s include too), beneath the operator\'s', () => {
    expect(wear({ cast: 'male', outfit: build('adventurer') }).recipe.palette.Top).toBe(SEEDED_OUTFITS.adventurer.tones.Top);
    expect(wear({ cast: 'male', outfit: build('adventurer'), palette: { Top: '#123456' } }).recipe.palette.Top).toBe('#123456');
  });
  it('the CUT: language and coverage set the pieces', () => {
    const t = (o) => expandOutfit(build('office', o), { have: STRUCT, scale: 1 }).trace;
    expect(t().lengths).toEqual({ sleeve: 'long', hem: 'hip', leg: 'long' });
    expect(t({ dials: { coverage: 0.34 } }).lengths).toEqual({ sleeve: 'elbow', hem: 'crop', leg: 'knee' });
    expect(t({ language: { top: { sleeve: 'short' }, feet: 'boots' } }).pieces).toEqual(expect.arrayContaining(['topSleeve', 'bootShaft', 'boot']));
    expect(t({ language: { top: { sleeve: 'short' } } }).pieces).not.toContain('topCuff');
  });
  it('the FIT: a looser fit stands further off the body', () => {
    const top = (fit) => expandOutfit(build('casual', { dials: { fit } }), { have: STRUCT, scale: 1 }).garments.find((E) => E.id === 'top').ease;
    expect(top(1)).toBeGreaterThan(top(0.5)); expect(top(0.5)).toBeGreaterThan(top(0));
  });
  it('the LAYER: worn out, the bottom first and the top\'s tail over it; tucked, the reverse', () => {
    const order = (tuck) => expandOutfit(build('casual', { language: { tuck } }), { have: STRUCT, scale: 1 }).garments.map((E) => E.id);
    expect(order(false).indexOf('bottomSeat')).toBeLessThan(order(false).indexOf('topTail'));
    expect(order(true).indexOf('topTail')).toBeLessThan(order(true).indexOf('bottomSeat'));
  });
  it('the ORNAMENT budget: 0 the construction alone, 1 the focal, 2 the edges, 3 the seams; a knit waist takes no belt', () => {
    const edges = (style, ornament) => expandOutfit(build(style, { dials: { ornament } }), { have: STRUCT, scale: 1 }).trace.edges;
    expect(edges('office', 0)).toEqual(['placket']);
    expect(edges('office', 1)).toEqual(['placket', 'collar']);
    expect(edges('office', 2)).toEqual(expect.arrayContaining(['buttons', 'belt', 'cuffs', 'waistband'])); expect(edges('office', 2)).not.toContain('seams');
    expect(edges('office', 3)).toContain('seams');
    expect(edges('athlete', 3)).not.toContain('belt');
    const m = wear({ cast: 'male', outfit: build('office') }).mesh;
    for (const g of ['Placket', 'Button', 'Collar', 'Trim', 'Seam', 'Waistband', 'Leather', 'Buckle']) expect(groupsOf(m).has(g), g).toBe(true);
    expect(groupsOf(wear({ cast: 'male', outfit: build('office', { dials: { ornament: 0 } }) }).mesh).has('Button')).toBe(false);
  });
  it('the LEDGER: what this body could not wear is said, never refused', () => {
    const tr = expandOutfit(build('adventurer'), { have: new Set(['torso', 'neck', 'upperArm', 'foreArm', 'thigh', 'shank', 'foot', 'toes']), scale: 1 }).trace;
    expect(tr.warnings.join(' ')).toMatch(/no pelvis to belt/);
    expect(tr.warnings.join(' ')).toMatch(/focal: 'belt'/);
  });
  it('a skirt: one hull round the hips and both legs, holding them at rest, never narrowing below the hips, open beneath', () => {
    // each cut once, the cores taken in turn
    for (const [i, cut] of ['pencil', 'aline', 'full'].entries()) {
      const core = ['structured', 'streamlined'][i % 2];
      const { recipe, mesh } = wear({ cast: 'female', core, outfit: build('blouse', { language: { bottom: { cut } } }) });
      const S = recipe.parts.skirt_skirt, outer = S.stations.slice(0, 12), rad = (st) => Object.values(st.points).map((p) => Math.hypot(p[0], p[1] - outer[0].points.front[1] + (outer[0].points.front[1] - outer[0].points.back[1]) / 2));
      // below the hips' widest ring each ring is at least as wide as the one above it, everywhere round
      const mean = (st) => rad(st).reduce((a, b) => a + b, 0); let hip = 0; outer.forEach((st, i) => { if (mean(st) > mean(outer[hip])) hip = i; });
      for (let i = hip + 1; i < 12; i++) rad(outer[i]).forEach((r, k) => expect(r, `${core} ${cut} ring ${i}`).toBeGreaterThanOrEqual(rad(outer[i - 1])[k] - 1e-6));
      // folded at the hem: an inner wall back up, so the skirt is open beneath
      expect(S.stations.length).toBeGreaterThan(12);
      // the thighs' points between the waist and the hem lie inside the outer rings (each ring's support, in plan)
      const zw = outer[0].points.front[2], zh = outer[11].points.front[2];
      for (const n of ['thighR', 'thighL']) for (const st of recipe.parts[n].stations) for (const p of Object.values(st.points)) {
        if (p[2] > zw || p[2] < zh) continue; const i = Math.min(11, Math.max(0, Math.round((zw - p[2]) / (zw - zh) * 11)));
        const ring = Object.values(outer[i].points), cy = (outer[i].points.front[1] + outer[i].points.back[1]) / 2;
        const ang = Math.atan2(p[0], p[1] - cy), r = Math.hypot(p[0], p[1] - cy), near = ring.reduce((b, q) => { const a2 = Math.atan2(q[0], q[1] - cy); return Math.abs(a2 - ang) < Math.abs(Math.atan2(b[0], b[1] - cy) - ang) ? q : b; });
        expect(r, `${core} ${cut} ${n}`).toBeLessThanOrEqual(Math.hypot(near[0], near[1] - cy) + 0.02);
      }
      expect(Object.entries(auditLayered(mesh)).filter(([, r2]) => !r2.pass).map(([n]) => n)).toEqual([]);
    }
  });
  it('the skirt skins by nearness: its weights sum to one, the cloth over a leg follows that leg, over the seat the pelvis, below it the cloth between them hangs from both thighs', () => {
    const { recipe } = wear({ cast: 'female', outfit: build('sundress', { language: { bottom: { leg: 'midi' } } }) });
    const B = recipe.parts.skirt_skirt.bind.blend;
    for (const [k, w] of Object.entries(B)) expect(Object.values(w).reduce((a, b) => a + b, 0), k).toBeCloseTo(1, 9);
    expect(B['st9.sideR'].thighR ?? 0).toBeGreaterThan(B['st9.sideR'].pelvis ?? 0);
    expect((B['st9.back'].thighR ?? 0) + (B['st9.back'].thighL ?? 0)).toBeGreaterThan(B['st9.back'].pelvis ?? 0);   // a hip hinge never swings it into the legs
    expect(B['st9.back'].thighR).toBeCloseTo(B['st9.back'].thighL, 6);   // between them: evenly
    expect(B['st2.back'].pelvis ?? 0).toBeGreaterThan(0.9);   // over the seat it goes back with the pelvis
    expect(B['st0.front']).toEqual({ pelvis: 1 });
  });
  it('a dress is one garment: the skirt in the top\'s cloth, no waistband, no placket, the belt its focal', () => {
    const { trace, garments } = expandOutfit(build('sundress'), { have: STRUCT, scale: 1 });
    expect(trace.dress).toBe(true); expect(garments.find((E) => E.id === 'skirt').group).toBe('Top');
    expect(trace.edges).toEqual(['belt']);
    expect(validateOutfitBuild(build('casual', { language: { dress: true } }))[0]).toMatch(/a dress is a top and a skirt/);
  });
  it('the top drapes from what holds it out: under the bust the shirt comes in no faster than its drape', () => {
    const { recipe } = wear({ cast: 'female', outfit: build('blouse') });
    const T = recipe.parts.top_torso, front = (id) => T.stations.find((s) => s.id === id).points.front[1];
    // slack 1 → 1.5 cm: the girth targets (09180c24) cinch the under-bust ring by design, 1.5 mm past the old slack
    expect(front('st1')).toBeGreaterThan(front('st2') - 0.35 * Math.abs(T.stations.find((s) => s.id === 'st2').points.front[2] - T.stations.find((s) => s.id === 'st1').points.front[2]) - 0.015);
  });
  it('deterministic: the same words, the same recipe', () => {
    const a = JSON.stringify(wear({ cast: 'female', outfit: build('casual') }).recipe);
    expect(JSON.stringify(wear({ cast: 'female', outfit: build('casual') }).recipe)).toBe(a);
  });
});

describe('the outer layer, fit by zone, and the detail on the garment\'s roles', () => {
  const ctx = { have: STRUCT, scale: 1 };
  const coat = { type: 'outfit', style: { id: 'x', dials: { ornament: 2 }, language: { top: { family: 'woven', sleeve: 'long', hem: 'hip', fit: 'skin' }, bottom: { family: 'woven', leg: 'long', fit: 'fitted' }, outer: { family: 'woven', sleeve: 'long', hem: 'knee', open: true }, feet: 'boots', tuck: true, focal: 'belt' } } };
  it('a jacket\'s FRONT words: refused by name, carried as tailoring with their defaults, absent nothing', () => {
    const jacket = (o) => ({ type: 'outfit', style: { id: 'j', language: { top: { family: 'woven', sleeve: 'long', hem: 'hip' }, bottom: { family: 'woven', leg: 'long' }, outer: { family: 'woven', sleeve: 'long', hem: 'tunic', ...o }, feet: 'shoes', tuck: true } } });
    expect(validateOutfitBuild(jacket({ front: 'triple' })).join(' ')).toMatch(/outer\.front: 'triple'/);
    expect(validateOutfitBuild(jacket({ lapel: 'wide' })).join(' ')).toMatch(/outer\.lapel: 'wide'/);
    expect(validateOutfitBuild(jacket({ buttons: 4 })).join(' ')).toMatch(/outer\.buttons/);
    expect(validateOutfitBuild(jacket({ shoulder: 'padded' })).join(' ')).toMatch(/outer\.shoulder: 'padded'/);
    expect(validateOutfitBuild(jacket({ waist: 'tight' })).join(' ')).toMatch(/outer\.waist: 'tight'/);
    expect(expandOutfit(jacket({ shoulder: 'structured', waist: 'straight' }), ctx).tailoring.outer).toEqual({ shoulder: 'structured', waist: 'straight' });
    expect(expandOutfit(jacket({}), ctx).tailoring).toBeUndefined();
    expect(expandOutfit(jacket({}), ctx).tones.Lapel).toBeUndefined();
    expect(expandOutfit(jacket({ front: 'double' }), ctx).tailoring.outer).toEqual({ front: 'double', lapel: 'peak', buttons: 3, open: false });
    const sb = expandOutfit(jacket({ lapel: 'shawl', buttons: 1, open: true }), ctx);
    expect(sb.tailoring.outer).toEqual({ front: 'single', lapel: 'shawl', buttons: 1, open: true });
    expect(sb.tones.Lapel).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('a cropped woven top keeps its buttons on its own window', () => {
    const crop = { type: 'outfit', style: { id: 'c', language: { top: { family: 'woven', hem: 'crop' }, bottom: { family: 'woven', leg: 'long' }, focal: 'placket' } } };
    const X = expandOutfit(crop, ctx), row = X.rows.find((R) => R.group === 'Button');
    expect(row.s[0]).toBeGreaterThanOrEqual(X.garments.find((E) => E.id === 'top').u[0]);
    expect(() => wear({ cast: 'female', outfit: crop })).not.toThrow();
  });

  it('a WAISTCOAT: refused by name; between the shirt and the jacket, the jacket eased over it, no belt, its front as tailoring', () => {
    const suit = (w) => ({ type: 'outfit', style: { id: 'w', language: { top: { family: 'woven', sleeve: 'long', hem: 'hip' }, bottom: { family: 'woven', leg: 'long' }, outer: { family: 'woven', sleeve: 'long', hem: 'tunic' }, feet: 'shoes', tuck: true, focal: 'belt', ...(w === undefined ? {} : { waistcoat: w }) } } });
    expect(validateOutfitBuild(suit('yes')).join(' ')).toMatch(/waistcoat: true, false or/);
    expect(validateOutfitBuild(suit({ buttons: 9 })).join(' ')).toMatch(/waistcoat\.buttons/);
    expect(validateOutfitBuild(suit({ front: 'triple' })).join(' ')).toMatch(/waistcoat\.front: 'triple'/);
    expect(validateOutfitBuild(suit({ lapel: 'notch' })).join(' ')).toMatch(/waistcoat\.lapel: not a waistcoat field/);
    const bare = expandOutfit(suit(), ctx), W = expandOutfit(suit(true), ctx), ids = W.garments.map((E) => E.id);
    expect(ids.indexOf('vest')).toBeGreaterThan(ids.indexOf('bottomSeat')); expect(ids.indexOf('vest')).toBeLessThan(ids.indexOf('outer'));
    expect(W.garments.find((E) => E.id === 'outer').ease).toBeGreaterThan(bare.garments.find((E) => E.id === 'outer').ease);
    expect(bare.kit.some((A) => A.id === 'belt')).toBe(true); expect(W.kit.some((A) => A.id === 'belt')).toBe(false);
    expect(W.tailoring.vest).toEqual({ front: 'single', buttons: 5 }); expect(W.tones.Waistcoat).toMatch(/^#[0-9a-f]{6}$/);
    expect(expandOutfit(suit({ front: 'double' }), ctx).tailoring.vest).toEqual({ front: 'double', buttons: 3 });
    expect(bare.tailoring).toBeUndefined(); expect(bare.tones.Waistcoat).toBeUndefined();
  });

  it('an outer layer over a second skin: the coat its skirt and sleeves, the undershirt paint, the trousers fitted without a hang', () => {
    const out = expandOutfit(coat, ctx), ids = out.garments.map((E) => E.id);
    expect(ids).toEqual(expect.arrayContaining(['outer', 'outerSkirt', 'outerSleeve', 'outerCuff', 'bottomLeg']));
    expect(ids).not.toContain('top');                                                    // a second skin is not cloth
    expect(out.paint.some((P) => [P.part].flat().includes('torso') && P.group === 'Top')).toBe(true);
    expect(out.garments.find((E) => E.id === 'bottomShin').flare).toBeUndefined();        // fitted: no hang at the hem
    expect(out.trace.outer).toEqual({ open: true });
  });
  it('the roles sit on the outermost layer; the detail list owns the bindings and the budget keeps the construction', () => {
    const bare = expandOutfit({ ...coat, detail: [] }, ctx);
    expect(bare.trace.roles).toEqual(expect.arrayContaining(['opening', 'hem', 'cuffs', 'waist', 'yoke', 'chest', 'back', 'sleeveBand', 'skirtField']));
    expect(bare.paint.filter((P) => P.group === 'Trim')).toEqual([]);                    // no bindings asked: none drawn
    expect(bare.kit.map((A) => A.id)).toContain('belt');                                  // the focal's construction stays
    const bound = expandOutfit({ ...coat, detail: [{ prim: 'binding', role: 'hem' }, { prim: 'binding', role: 'cuffs', group: 'Accent' }] }, ctx);
    expect(bound.paint).toContainEqual({ part: 'outerSkirt_skirt', u: [10.6, 11], group: 'Trim' });   // the coat's hem, not the shirt's
    expect(bound.paint).toContainEqual({ part: 'outerCuff_foreArm', run: [0.998, 1], group: 'Accent' });
    expect(bound.trace.detail).toEqual(['binding@hem', 'binding@cuffs']);
    // a role nothing worn covers is skipped with a word, never forced
    expect(expandOutfit({ ...coat, detail: [{ prim: 'binding', role: 'skirtHem' }] }, ctx).trace.warnings).toEqual(expect.arrayContaining([expect.stringMatching(/no skirtHem/)]));
    // absent, the budget spends the bindings as before
    expect(expandOutfit(coat, ctx).paint.filter((P) => P.group === 'Trim').length).toBeGreaterThan(0);
    expect(expandOutfit(coat, ctx).trace.roles).toBeUndefined();
  });
  it('piping down the drape panels\' seams: a binding on the panel edges lays a stripe on each panel\'s two long edges', () => {
    const paneled = { ...coat, style: { ...coat.style, language: { ...coat.style.language, panels: [{ at: 'sides', length: 'knee' }] } } };
    const piped = expandOutfit({ ...paneled, detail: [{ prim: 'binding', role: 'panelEdge', group: 'Piping' }] }, ctx);
    const stripes = piped.paint.filter((P) => P.group === 'Piping');
    expect(stripes.length).toBe(2 * piped.trace.panels.length);                               // two edges a panel
    for (const Q of piped.trace.panels) expect(stripes.filter((P) => P.part === `${Q}_panel`).map((P) => P.t[0] < 0.5)).toEqual([true, false]);
    // no panels worn: the role is absent and the binding skipped with a word; an embroidery has no worked seat there
    expect(expandOutfit({ ...coat, detail: [{ prim: 'binding', role: 'panelEdge' }] }, ctx).trace.warnings).toEqual(expect.arrayContaining([expect.stringMatching(/no panelEdge/)]));
    expect(expandOutfit({ ...paneled, detail: [{ prim: 'embroidery', role: 'panelEdge' }] }, ctx).trace.warnings).toEqual(expect.arrayContaining([expect.stringMatching(/no worked seat on the panelEdge/)]));
  });
  it('refuses a detail by name: an unknown primitive or role, a binding on a field', () => {
    expect(validateOutfitBuild({ ...coat, detail: [{ prim: 'sequins', role: 'hem' }] })[0]).toMatch(/prim: one of binding/);
    expect(validateOutfitBuild({ ...coat, detail: [{ prim: 'binding', role: 'pocket' }] })[0]).toMatch(/role: one of/);
    expect(validateOutfitBuild({ ...coat, detail: [{ prim: 'binding', role: 'chest' }] })[0]).toMatch(/sits on an edge role; 'chest' is a field/);
    expect(Object.values(GARMENT_ROLES).every((k) => ['edge', 'field'].includes(k))).toBe(true);
    expect(validateOutfitBuild({ ...coat, style: { ...coat.style, language: { ...coat.style.language, outer: { ...coat.style.language.outer, fit: 'skin' } } } })[0]).toMatch(/outer.fit/);
  });
  it('embroidery: a motif worked in thread on a role, a border on an edge and an emblem on a field, on both sleeves', () => {
    const emb = { ...coat, detail: [{ prim: 'embroidery', role: 'hem', motif: 'vine' }, { prim: 'embroidery', role: 'cuffs', motif: 'key' }, { prim: 'embroidery', role: 'chest', motif: 'star', group: 'Accent' }, { prim: 'embroidery', role: 'opening', motif: 'chevron' }] };
    expect(validateOutfitBuild(emb)).toEqual([]);
    const out = expandOutfit(emb, ctx), K = Object.fromEntries(out.kit.map((A) => [A.id, A]));
    // a ghost carrier in share windows, the thread its signature
    for (const A of out.kit.filter((A) => A.id.startsWith('emb'))) { expect(A.ghost).toBe(true); expect(A.share).toBe(true); expect(A.signature.kind).toBe('motif'); }
    expect(K.emb0hem.part).toBe('outerSkirt_skirt');
    expect([K.emb1cuffsR.part, K.emb1cuffsL.part]).toEqual(['outerCuff_foreArmR', 'outerCuff_foreArmL']);   // a limb's work on both sides
    expect(K.emb2chest.signature).toMatchObject({ mode: 'emblem', at: 'front', name: 'star', group: 'Accent' });
    expect([K.emb3openingR.side, K.emb3openingL.side]).toEqual(['R', 'L']);
    expect(validateOutfitBuild({ ...coat, detail: [{ prim: 'embroidery', role: 'hem', motif: 'paisley' }] })[0]).toMatch(/motif: one of vine/);
    expect(validateOutfitBuild({ ...coat, detail: [{ prim: 'binding', role: 'hem', motif: 'vine' }] })[0]).toMatch(/an embroidery's/);
    expect(MOTIF_NAMES).toEqual(expect.arrayContaining(['vine', 'knot', 'key', 'wave', 'chevron', 'diamond', 'dots', 'star']));
  });
  it('embroidery builds on the hero: the thread in its group, no carrier plate drawn', () => {
    const { mesh } = wear({ cast: 'female', outfit: { ...coat, detail: [{ prim: 'embroidery', role: 'hem', motif: 'wave' }, { prim: 'embroidery', role: 'back', motif: 'knot', group: 'Accent' }] } });
    expect(groupsOf(mesh).has('Accent')).toBe(true);
    expect(Object.keys(mesh.parts || {}).some((n) => /^adorn\.emb\d+hem$/.test(n))).toBe(false);
  });
});

// LAW 2 as it stands: cloth hugs and tapers; a hem falls away only where it is cut to; the flow is in panels cut to hang.
describe('law 2: the cut, the panels and the dressed silhouette', () => {
  const pieces = (lang) => expandOutfit(build('casual', { language: lang }), { have: STRUCT, scale: 1 }).garments;
  it('trousers taper by default: no hang at the hem; straight and wide fall away, wide the most; skinny lies closest', () => {
    const shin = (cut) => pieces({ bottom: { cut } }).find((E) => E.id === 'bottomShin');
    expect(shin(undefined).flare).toBeUndefined(); expect(shin('tapered').flare).toBeUndefined();
    expect(shin('wide').flare[1]).toBeGreaterThan(shin('straight').flare[1]);
    expect(shin('skinny').ease).toBeLessThan(shin('tapered').ease);
    expect(validateOutfitBuild(build('casual', { language: { bottom: { cut: 'baggy' } } }))[0]).toMatch(/bottom\.cut: 'baggy'/);
  });
  it('every copy piece keeps the body\'s ratios on a dense ring; a skirt, a shoe and a panel are their own constructions', () => {
    for (const E of expandOutfit(build('traveler'), { have: STRUCT, scale: 1 }).garments) {
      if (E.fit) { expect(E.proportional).toBeUndefined(); continue; }
      expect(E.proportional).toBeGreaterThan(0); expect(E.dense).toBe(true);
    }
  });
  it('panels: an arc per panel at its place, two tails side by side apart, the belt over their tops, a hem trim, a tone', () => {
    const X = expandOutfit(build('casual', { language: { panels: [{ at: 'back', length: 'knee', split: 2 }, { at: 'sides', length: 'mini', width: 0.3 }] } }), { have: STRUCT, scale: 1 });
    const P = X.garments.filter((E) => E.fit === 'panel'), mid = (E) => (E.around[0] + E.around[1]) / 2;
    expect(P.map((E) => E.id)).toEqual(['panel0a', 'panel0b', 'panel1R', 'panel1L']);
    expect(P[0].around[1]).toBeLessThan(P[1].around[0]);   // a gap between the tails
    expect(mid(P[2])).toBe(90); expect(mid(P[3])).toBe(270);
    expect(P.every((E) => E.rigidity === 'soft')).toBe(true);
    expect(X.kit.find((A) => A.id === 'belt').over).toEqual(expect.arrayContaining(P.map((E) => `${E.id}_panel`)));
    expect(X.paint.filter((Q) => /_panel$/.test(Q.part)).length).toBe(4); expect(X.tones.Panel).toMatch(/^#/);
    expect(validateOutfitBuild(build('casual', { language: { panels: [{ at: 'up', length: 'knee' }] } }))[0]).toMatch(/panels\[0\]\.at/);
  });
  it('the dressed silhouette: the dials\' own cut keeps the waist and the taper; a loose top and a wide leg are said, never refused', () => {
    const read = (lang) => wear({ cast: 'female', head: 'anime', outfit: build('casual', lang ? { language: lang } : {}) }).recipe;
    const fine = dressSilhouette(read({ top: { fit: 'eased' } })), loose = dressSilhouette(read({ top: { fit: 'loose' }, bottom: { cut: 'wide' } }));
    expect(fine.advice).toEqual([]); expect(fine.waist.cloth).toBeLessThan(fine.waist.body + SILHOUETTE_BANDS.waist);
    expect(Math.abs(fine.taper.cloth - fine.taper.body)).toBeLessThan(SILHOUETTE_BANDS.taper);
    expect(loose.advice.map((a) => a.split(':')[0]).sort()).toEqual(['taper', 'waist']);
    expect(dressSilhouette({ parts: {} })).toBeNull();
  });
});

describe('law 10: the drawn figure', () => {
  it('on an anime hero a top or trousers with no fit of their own lie close (knit a second skin, woven fitted); a fit word, the outer layer and a skirt keep theirs; elsewhere as before', () => {
    const X = (style, lang, drawn = 'anime') => expandOutfit(build(style, lang ? { language: lang } : {}), { have: STRUCT, scale: 1, drawn });
    expect(X('casual').trace.fits).toEqual({ top: 'skin', bottom: 'fitted' });
    expect(X('casual').garments.some((E) => E.id === 'top')).toBe(false);   // painted, no shell
    expect(X('casual', { top: { fit: 'loose' } }).trace.fits.top).toBe('loose');
    expect(X('casual', { bottom: { cut: 'wide' } }).trace.fits.bottom).toBe('eased');   // a cut to fall away keeps it
    expect(X('traveler').trace.fits.outer).toBe('fitted');   // its card's own word
    expect(X('sundress').garments.find((E) => E.id === 'skirt').fit).toBe('skirt');
    expect(X('casual', null, null)).toEqual(expandOutfit(build('casual'), { have: STRUCT, scale: 1 }));
    expect(X('casual', null, null).trace.fits).toBeUndefined();
  });
});

// THE STORM FLAP (an outer layer's `stormFlap`): a cape of the coat's cloth over its upper back, from the yoke to below
// the shoulder blades, over the coat (more ease), the trunk's alone, toned a shade under the coat; absent, none
describe('a coat\'s storm flap', () => {
  const coat = (o = {}) => build('casual', { language: { outer: { family: 'woven', sleeve: 'elbow', hem: 'knee', open: true, ...o } } });
  it('hangs a flap over the coat\'s upper back, across the back only, toned a shade down; a coat without one has none', () => {
    const E = expandOutfit(coat({ stormFlap: true }), { have: STRUCT, scale: 1 }), flap = E.garments.find((g) => g.id === 'stormFlap'), body = E.garments.find((g) => g.id === 'outer');
    expect(flap).toMatchObject({ fit: 'cape', part: ['torso'], arms: false, group: 'Flap' });
    expect(flap.around[0]).toBeGreaterThan(45); expect(flap.around[1]).toBeLessThan(315);
    expect(flap.ease).toBeGreaterThan(body.ease);
    expect(expandOutfit(coat(), { have: STRUCT, scale: 1 }).garments.some((g) => g.id === 'stormFlap')).toBe(false);
    expect(validateOutfitBuild(coat({ stormFlap: 'yes' })).join()).toMatch(/stormFlap: true/);
  });
  it('a posed coat asks the tailor for it on an open coat; on a closed one, refused', () => {
    expect(expandOutfit(coat({ posed: true }), { have: STRUCT, scale: 1 }).tailoring?.jacket?.posed).toBe(true);
    expect(expandOutfit(coat(), { have: STRUCT, scale: 1 }).tailoring?.jacket?.posed).toBeUndefined();
    expect(validateOutfitBuild(coat({ posed: true, open: false })).join()).toMatch(/posed: true/);
    expect(validateOutfitBuild(coat({ posed: true }))).toEqual([]);
  });
});

describe('tailored construction on adult anime outfits', () => {
  const cases = [
    ['jacket', 'suit', { outer: { fit: 'fitted', front: 'zip', cloth: 'canvas' } }],
    ['blouse', 'blouse', { top: { fit: 'fitted', cloth: 'cotton' } }],
    ['coat', 'suit', { outer: { hem: 'knee', cloth: 'wool', front: 'double', lapel: 'peak', buttons: 3 } }],
  ];
  it.each(cases)('finishes the visible layer of the %s and preserves skinning', (name, style, language) => {
    const outfit = build(style, { language: { ...language, construction: 'tailored' } });
    const hero = heroRecord({ cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: ['heroine'], outfit });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const mesh = compileLayered(recipe), audit = auditLayered(mesh);
    bindLayered(mesh, recipe);
    const layer = name === 'blouse' ? 'top' : 'outer';
    const torso = recipe.parts[layer + '_torso'];
    expect(torso.slots.filter(s => s.endsWith('FoldR'))).toHaveLength(2);
    expect(Object.values(torso.bandGroups).flat()).toContain('PanelSeam');
    expect(audit[layer + '_torso'].pass).toBe(true);
    for (const side of ['R', 'L']) {
      const id = layer + 'Cuff_foreArm' + side;
      expect(recipe.parts[id].stations.some(s => s.id === 'st_cuff1')).toBe(true);
      expect(audit[id].pass).toBe(true);
    }
    if (name === 'jacket') {
      expect(recipe.parts.outerZipTape).toBeDefined();
      expect(recipe.parts.topCollar_neck).toBeUndefined();
    }
    if (name === 'coat') expect(audit.outerSkirt_skirt.pass).toBe(true);
  }, 120000);
  it('requires explicit selection on the anime surface', () => {
    const surface = { have: new Set(['torso', 'pelvis', 'neck', 'upperArm', 'foreArm']), drawn: 'anime', shirtSurface: true };
    const outfit = build('blouse', { language: { construction: 'tailored' } });
    expect(expandOutfit(build('blouse'), surface).tailoring?.finish).toBeUndefined();
    expect(expandOutfit(outfit, { ...surface, drawn: null }).tailoring?.finish).toBeUndefined();
    expect(expandOutfit(outfit, { ...surface, shirtSurface: false }).tailoring?.finish).toBeUndefined();
    expect(validateOutfitBuild(build('blouse', { language: { construction: 'missing' } })).join()).toMatch(/construction/);
  });
});
