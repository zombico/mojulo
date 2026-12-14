import { describe, expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { expandOutfit } from '../outfit/expand.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { poseLayered } from './hero-gesture.js';

const have = new Set(['torso', 'upperArm', 'pelvis', 'thigh', 'shank', 'neck']);
const outfit = (fit, laws) => ({ type: 'outfit', style: 'casual', laws, language: {
  bottom: { family: 'woven', fit, leg: 'long' },
} });

describe('modern anime trousers', () => {
  it('preserves old, non-opted-in and relaxed cuts', () => {
    const pieces = (fit, laws, shirtSurface) => expandOutfit(outfit(fit, laws), { have, drawn: 'anime', shirtSurface }).garments.filter(p => p.id.startsWith('bottom'));
    for (const fit of ['skin', 'fitted']) {
      expect(pieces(fit, 11, false)).toEqual(pieces(fit, 10, false));
      expect(pieces(fit, 10, true).some(p => p.seatProfile)).toBe(false);
      expect(pieces(fit, 10, false)).toEqual(pieces(fit, 9, false));
      expect(pieces(fit, 9, true).some(p => p.thighFlex)).toBe(false);
      expect(pieces(fit, 10, true).filter(p => p.thighFlex).map(p => p.id)).toEqual(['bottomLeg']);
      expect(pieces(fit, 9, false)).toEqual(pieces(fit, 8, false));
      expect(pieces(fit, 8, true).some(p => p.seatSeam)).toBe(false);
      expect(pieces(fit, 8, false)).toEqual(pieces(fit, 7, false));
      expect(pieces(fit, 7, true).some(p => p.seatArc)).toBe(false);
      expect(pieces(fit, 7, false)).toEqual(pieces(fit, 6, false));
      expect(pieces(fit, 6, true).some(p => p.trouserFold)).toBe(false);
      expect(pieces(fit, 7, true).filter(p => p.trouserFold).map(p => p.id)).toEqual(['bottomLeg', 'bottomShin']);
      expect(pieces(fit, 6, false)).toEqual(pieces(fit, 5, true));
      expect(pieces(fit, 6, true).find(p => p.id === 'bottomLeg').joinSeat).toBe(true);
    }
    for (const fit of ['loose', 'eased']) expect(pieces(fit, 7, true)).toEqual(pieces(fit, 5, true));
  });

  for (const [cast, fit] of [['female', 'fitted'], ['male', 'skin']]) {
    it('keeps both half-rings on the pelvis through a crouch, ' + cast, () => {
      const hero = heroRecord({ cast, head: 'anime', animeStyle: 'modern-anime', animeBody: 'shonen-high',
        hair: 'none', outfit: outfit(fit, 6) });
      hero.animeStyleResolved.bodyContour = 3;
      const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
      const mesh = compileLayered(recipe);
      expect(Object.entries(auditLayered(mesh)).filter(([,a]) => !a.pass).map(([k]) => k)).toEqual([]);
      const posed = poseLayered(mesh, recipe, { stance: 1.55, crouch: .65, hinge: 16 }).mesh;
      const seat = recipe.parts.bottomSeat_pelvis;
      const point = (part, station, slot) => mesh.provenance.findIndex(p => !p.mix && p.part === part && p.station === station && p.slot === slot);
      for (const side of [1, -1]) {
        const leg = side === 1 ? 'bottomLeg_thighR' : 'bottomLeg_thighL';
        for (let j = 0; j <= 6; j++) {
          const a = point('bottomSeat_pelvis', 'st2_st3_g500', seat.slots[(12 + side*j) % 12]);
          const b = point(leg, 'st0', recipe.parts[leg].slots[(16 + side*(2*j-2)) % 16]);
          expect(Math.min(a,b)).toBeGreaterThanOrEqual(0);
          for (const m of [mesh, posed]) expect(Math.max(...m.vertices[a].map((x, k) => Math.abs(x - m.vertices[b][k])))).toBeLessThan(1e-7);
        }
      }
    }, 120000);
  }
});

// Sample front and back at 2 mm intervals. Test actual surfaces, including
// same-colour painted lining. The ankle and waistband are outside the probe.
function exposedLowerBody(mesh, side) {
  const width = 320, depth = new Float64Array(width * 550).fill(-Infinity);
  const visible = new Uint8Array(depth.length);
  const vertices = mesh.vertices.map(([x,y,z]) => [x * 500 + width / 2, z * 500, side * y]);
  for (const face of mesh.faces) {
    const [a,b,c] = face.map(i => vertices[i]);
    const low = Math.max(55, Math.ceil(Math.min(a[1],b[1],c[1])));
    const high = Math.min(549, Math.max(a[1],b[1],c[1]));
    if (low > high) continue;
    const left = Math.max(0, Math.ceil(Math.min(a[0],b[0],c[0])));
    const right = Math.min(width - 1, Math.max(a[0],b[0],c[0]));
    const bx = b[0]-a[0], by = b[1]-a[1], cx = c[0]-a[0], cy = c[1]-a[1];
    const det = bx*cy - by*cx;
    if (Math.abs(det) < 1e-9) continue;
    const body = /^(pelvis|thigh[RL]|shank[RL])$/.test(mesh.provenance[face[0]].part);
    for (let y = low; y <= high; y++) for (let x = left; x <= right; x++) {
      const u = ((x-a[0])*cy - (y-a[1])*cx) / det;
      const v = ((y-a[1])*bx - (x-a[0])*by) / det;
      if (u < 0 || v < 0 || u+v > 1) continue;
      const d = a[2] + u*(b[2]-a[2]) + v*(c[2]-a[2]), index = y*width+x;
      if (d > depth[index]) { depth[index] = d; visible[index] = Number(body); }
    }
  }
  return visible.reduce((sum,n) => sum+n, 0);
}

for (const cast of ['female','male']) {
  it('covers the seat and knees in the casual crouch, ' + cast, () => {
    const hero = heroRecord({ cast, head: 'anime', animeStyle: 'modern-anime', animeBody: 'shonen-high',
      hair: 'none', outfit: { type: 'outfit', style: 'casual', laws: 7 } });
    hero.animeStyleResolved.bodyContour = 3;
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const mesh = compileLayered(recipe);
    expect(Object.entries(auditLayered(mesh)).filter(([,a]) => !a.pass).map(([k]) => k)).toEqual([]);
    for (const side of ['R','L']) {
      const shaft = recipe.parts['bootShaft_shank' + side];
      expect(shaft.stations[1].u).toBeCloseTo(.94);
      expect(shaft.bind.blend[shaft.stations[0].id]).toEqual(shaft.bind.blend[shaft.stations[1].id]);
    }
    const posed = poseLayered(mesh, recipe, { stance: 1.55, crouch: .65, hinge: 16 }).mesh;
    for (const m of [mesh, posed]) for (const side of [-1,1]) expect(exposedLowerBody(m, side)).toBe(0);
  }, 120000);
}

it('keeps a close knit and its painted lining covered on a crouching Toji', () => {
  const hero = heroRecord({ cast: 'male', head: 'anime', animeStyle: 'modern-anime', animeBody: 'toji',
    hair: 'none', outfit: { type: 'outfit', style: 'yoga', laws: 7 } });
  hero.animeStyleResolved.bodyContour = 3;
  const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
  const mesh = compileLayered(recipe);
  const posed = poseLayered(mesh, recipe, { stance: 1.55, crouch: .65, hinge: 16 }).mesh;
  for (const side of [-1,1]) expect(exposedLowerBody(posed, side)).toBe(0);
}, 120000);

for (const cast of ['female','male']) {
  it('keeps the curved rear panels joined and covered in a crouch, ' + cast, () => {
    const hero = heroRecord({ cast, head: 'anime', animeStyle: 'modern-anime', animeBody: 'shonen-high',
      hair: 'none', outfit: { type: 'outfit', style: 'casual', laws: 8 } });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const seat = recipe.parts.bottomSeat_pelvis;
    const lip = seat.stations.find(s => s.u === 2.5).points;
    for (const side of ['R','L']) {
      const root = recipe.parts['bottomLeg_thigh' + side].stations[0].points;
      const inside = side === 'R' ? 'L' : 'R';
      expect(root['b2' + inside]).toEqual(lip.back);
      expect(root['b1' + inside]).toEqual(lip['innerSeat' + side]);
      expect(root['b1' + side]).toEqual(lip['outerSeat' + side]);
      expect(lip['back' + side][1]).toBeLessThan(lip.back[1]);
    }
    const mesh = compileLayered(recipe);
    expect(Object.entries(auditLayered(mesh)).filter(([,a]) => !a.pass).map(([k]) => k)).toEqual([]);
    const posed = poseLayered(mesh, recipe, { stance: 1.55, crouch: .65, hinge: 16 }).mesh;
    for (const m of [mesh, posed]) expect(exposedLowerBody(m, -1)).toBe(0);
  }, 120000);
}

for (const cast of ['female', 'male']) {
  it('keeps the centre seam closed as each leg advances, ' + cast, () => {
    const hero = heroRecord({ cast, head: 'anime', animeStyle: 'modern-anime', animeBody: 'shonen-high',
      hair: 'none', outfit: outfit('fitted', 9) });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const mesh = compileLayered(recipe);
    expect(Object.entries(auditLayered(mesh)).filter(([,a]) => !a.pass).map(([k]) => k)).toEqual([]);
    const indices = (side, slot) => recipe.parts['bottomLeg_thigh' + side].stations
      .filter(s => s.u <= 1).map(s => mesh.provenance.findIndex(p =>
        !p.mix && p.part === 'bottomLeg_thigh' + side && p.station === s.id && p.slot === slot));
    const right = indices('R', 'b2L'), left = indices('L', 'b2R');
    expect(right).toHaveLength(3);
    expect(left).toHaveLength(3);
    expect(Math.min(...left, ...right)).toBeGreaterThanOrEqual(0);
    for (const pose of [{}, { crouch: .65, stance: 1.55 }, { stagger: .74, crouch: .23 }, { stagger: -.74, crouch: .23 }]) {
      const m = poseLayered(mesh, recipe, pose).mesh;
      for (let i = 0; i < right.length; i++) expect(m.vertices[left[i]]).toEqual(m.vertices[right[i]]);
      expect(exposedLowerBody(m, -1)).toBe(0);
    }
  }, 120000);
}

it('keeps the front thigh covered on a crouching powerhouse', () => {
  const hero = heroRecord({ cast: 'male', head: 'anime', animeStyle: 'z-fighter', animeBody: 'armstrong',
    hair: 'none', outfit: { type: 'outfit', style: 'casual', laws: 10 } });
  const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
  const posed = poseLayered(compileLayered(recipe), recipe, { stance: 1.55, crouch: .65, hinge: 16 }).mesh;
  expect(exposedLowerBody(posed, 1)).toBe(0);
}, 120000);

it('rounds the trouser profile without moving the body or the shared hip seam', () => {
  const cut = laws => expandLayeredManifest({ kind: 'layered', hero: heroRecord({
    cast: 'female', head: 'anime', animeStyle: 'modern-anime', animeBody: 'maki', hair: 'none',
    outfit: { type: 'outfit', style: 'casual', laws },
  }) }).recipe;
  const before = cut(10), after = cut(11);
  expect(after.parts.pelvis).toEqual(before.parts.pelvis);
  const at = (recipe, name, u) => recipe.parts[name].stations.find(s => s.u === u).points;
  for (const side of ['L', 'R']) {
    const leg = 'bottomLeg_thigh' + side, seat = 'bottomSeat_pelvis';
    expect(at(after, seat, 2.5)).toEqual(at(before, seat, 2.5));
    expect(at(after, leg, 0)).toEqual(at(before, leg, 0));
    expect(at(after, seat, 3.5)['back' + side][1]).toBeLessThan(at(before, seat, 3.5)['back' + side][1]);
    expect(at(after, leg, .5).back[1]).toBeGreaterThan(at(before, leg, .5).back[1]);
    expect(at(after, leg, 1.5).back[1]).toBeGreaterThan(at(before, leg, 1.5).back[1]);
  }
  const mesh = compileLayered(after);
  for (const pose of [{}, { stance: 1.55, crouch: .65, hinge: 16 }]) {
    expect(exposedLowerBody(poseLayered(mesh, after, pose).mesh, -1)).toBe(0);
  }
}, 120000);

for (const cast of ['female', 'male']) {
  it('joins straight suit trousers without widening the lower leg, ' + cast, () => {
    const cut = laws => expandLayeredManifest({ kind: 'layered', hero: heroRecord({
      cast, head: 'anime', animeStyle: 'modern-anime', hair: 'none',
      outfit: { type: 'outfit', style: 'suit', laws },
    }) }).recipe;
    const old = cut(11), recipe = cut(12);
    expect(recipe.parts.pelvis).toEqual(old.parts.pelvis);
    const seat = recipe.parts.bottomSeat_pelvis;
    const at = u => seat.stations.find(s => s.u === u).points;
    expect(at(2.5).innerSeatR).toBeDefined();
    for (const side of ['R', 'L']) {
      const leg = recipe.parts['bottomLeg_thigh' + side];
      const root = leg.stations[0].points;
      expect(root.back).toEqual(at(2.5)['back' + side]);
      expect(root['b1' + side]).toEqual(at(2.5)['outerSeat' + side]);
      expect(recipe.parts['bottomShin_shank' + side]).toEqual(old.parts['bottomShin_shank' + side]);
    }
    expect(at(2.5).sideR[0] - at(3).sideR[0]).toBeLessThan(at(3).sideR[0] - at(3.5).sideR[0]);
    const mesh = compileLayered(recipe);
    expect(Object.entries(auditLayered(mesh)).filter(([,a]) => !a.pass).map(([k]) => k)).toEqual([]);
    for (const pose of [{}, { stagger: .74, crouch: .23 }, { stance: 1.55, crouch: .65, hinge: 16 }]) {
      expect(exposedLowerBody(poseLayered(mesh, recipe, pose).mesh, -1)).toBe(0);
    }
  }, 120000);
}
