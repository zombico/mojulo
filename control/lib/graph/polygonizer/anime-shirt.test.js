import { describe, expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { expandOutfit } from '../outfit/expand.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { poseLayered } from './hero-gesture.js';

const have = new Set(['torso', 'bust', 'pectoral', 'upperArm', 'pelvis', 'thigh', 'shank', 'neck']);
const build = (fit, laws) => ({ type: 'outfit', style: 'casual', laws, language: {
  top: { family: 'knit', fit, hem: 'hip', sleeve: 'short' },
  bottom: { family: 'woven', leg: 'long', fit: 'fitted' }, tuck: false,
} });

// Project each chest vertex onto the actual shirt triangles from the front.
// A matching paint group would hide an intersection in a colour comparison.
function exposed(mesh, jacket = false) {
  const shirt = [], chest = new Set();
  for (const face of mesh.faces) {
    const name = mesh.provenance[face[0]].part;
    if (name === (jacket ? 'outer_torso' : 'top_torso')) shirt.push(face.map(i => mesh.vertices[i]));
    if (jacket && name === 'top_torso') {
      for (const i of face) if (/st1_st2_50_st2_g500\.front[RL]$/.test(mesh.pointIds[i])) chest.add(i);
    }
    if (!jacket && /^bust[RL]$/.test(name)) for (const i of face) chest.add(i);
  }
  expect(chest.size).toBeGreaterThan(0);
  return [...chest].filter(i => {
    const [x, y, z] = mesh.vertices[i];
    return !shirt.some(([a, b, c]) => {
      const dx = x-a[0], dz = z-a[2], bx = b[0]-a[0], bz = b[2]-a[2], cx = c[0]-a[0], cz = c[2]-a[2];
      const det = bx*cz - bz*cx;
      if (Math.abs(det) < 1e-12) return false;
      const u = (dx*cz - dz*cx)/det, v = (dz*bx - dx*bz)/det;
      return u >= -1e-6 && v >= -1e-6 && u+v <= 1.000001 && (1-u-v)*a[1] + u*b[1] + v*c[1] > y;
    });
  }).length;
}

describe('modern anime shirt', () => {
  it('keeps stored and other builds on their authored fit', () => {
    const pieces = (fit, laws, shirtSurface = true) => expandOutfit(build(fit, laws), { have, drawn: 'anime', shirtSurface }).garments;
    expect(pieces('skin', 4)).toEqual(pieces('skin', 5, false));
    expect(pieces('eased', 5)).toEqual(pieces('eased', 4));
    expect(pieces('skin', 5).find(p => p.id === 'top')).toMatchObject({ bridgeChest: true, over: ['pectoral','bust'] });
  });

  it('covers a male waist under the belt and keeps the sleeve on the upper arm', () => {
    const hero = heroRecord({ cast: 'male', head: 'anime', animeStyle: 'modern-anime', hair: 'none',
      outfit: { type: 'outfit', style: 'casual' } });
    const { recipe, plan } = expandLayeredManifest({ kind: 'layered', hero });
    expect(plan.adorn.find(a => a.id === 'belt').onTop).toBe(true);
    const { top_torso: shirt, topTail_pelvis: tail, topSleeve_upperArmR: sleeve, upperArmR: arm } = recipe.parts;
    expect(tail.stations.at(-1).points.front[2]).toBeGreaterThan(shirt.stations[0].points.front[2]);
    expect(sleeve.bind.blend.st0).toEqual(arm.bind.blend.st0);
  }, 120000);

  for (const fit of ['skin', 'fitted']) it('covers the chest at rest and overhead with ' + fit, () => {
    const hero = heroRecord({ cast: 'female', head: 'anime', animeStyle: 'modern-anime', animeBody: 'shonen-high', hair: 'none', outfit: build(fit, 5) });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const mesh = compileLayered(recipe);
    expect(Object.entries(auditLayered(mesh)).filter(([,a]) => !a.pass).map(([k]) => k)).toEqual([]);
    expect(recipe.parts.top_torso.bind.blend.st0).toEqual(recipe.parts.topTail_pelvis.bind.blend.st5);
    expect(exposed(mesh)).toBe(0);
    expect(exposed(poseLayered(mesh, recipe, { armR: { x: .5, y: .08, z: .86 }, armL: { x: -.5, y: .08, z: .86 } }).mesh)).toBe(0);
  }, 120000);
});

describe('shared bust contour', () => {
  it('selects close adult anime tops and preserves explicit cuts and older stamps', () => {
    const front = (fit, laws, drawn = 'anime', shirtSurface = true) =>
      expandOutfit(build(fit, laws), { have, drawn, shirtSurface }).garments.find(p => p.id === 'top')?.contourFront;
    expect(front('skin')).toBe(true);
    expect(front('fitted')).toBe(true);
    expect(front('fitted', 12)).toBeUndefined();
    expect(front('loose')).toBeUndefined();
    expect(front('eased')).toBeUndefined();
    expect(front('fitted', undefined, null)).toBeUndefined();
    expect(front('fitted', undefined, 'anime', false)).toBeUndefined();
  });

  it.each([{ hem: 'crop' }, { neckline: 'strapless' }])('fits extra edge rows for %o', cut => {
    const outfit = build('fitted');
    outfit.language.top = { family: 'woven', ...cut };
    const hero = heroRecord({ cast: 'female', head: 'anime', animeStyle: 'modern-anime', hair: 'none', outfit });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const rows = recipe.parts.top_torso.stations;
    const apex = rows.find(row => row.u === 1.75).points;
    expect(apex.frontR[1]).toBeGreaterThan(apex.front[1]);
    expect(rows.some(row => row.u > 1 && row.u < 2.5 && !Number.isInteger(row.u * 4))).toBe(true);
    const audit = auditLayered(compileLayered(recipe));
    expect(Object.keys(audit).filter(key => !audit[key].pass)).toEqual([]);
  }, 60000);

  for (const [style, animeBody] of [['casual', 'shonen-high'], ['blouse', 'maki'], ['office', 'maki'], ['suit', 'mizuki'], ['sundress', 'kale']]) {
    it('covers ' + style + ' on ' + animeBody + ' through bend and reach', () => {
      const hero = heroRecord({ cast: 'female', head: 'anime', animeStyle: 'modern-anime', animeBody,
        hair: 'none', outfit: { type: 'outfit', style } });
      const { recipe, plan } = expandLayeredManifest({ kind: 'layered', hero });
      expect(plan.garments.find(p => p.id === 'top')?.contourFront).toBe(true);
      const mesh = compileLayered(recipe);
      for (const pose of [{}, { spine: { curl: .57 } }, { armR: { x: .5, y: .08, z: .86 } }]) {
        const posed = poseLayered(mesh, recipe, pose).mesh;
        expect(exposed(posed), JSON.stringify(pose)).toBe(0);
        if (style === 'suit') expect(exposed(posed, true), 'jacket ' + JSON.stringify(pose)).toBe(0);
      }
    }, 120000);
  }
});

it('keeps the far panel behind the centre from the high shoulder view', () => {
  const fit = laws => {
    const hero = heroRecord({ cast: 'female', head: 'anime', animeStyle: 'modern-anime',
      look: 'heroine', hair: 'none', outfit: { type: 'outfit', style: 'casual', laws } });
    return expandLayeredManifest({ kind: 'layered', hero }).recipe.parts;
  };
  const old = fit(19), revised = fit(20);
  // At 79 degrees of yaw the far panel used to extend beyond the
  // centre. Downward pitch separates the peaks vertically on screen.
  const yaw = 79 * Math.PI / 180;
  const screenX = ([x, y]) => x * Math.cos(yaw) + y * Math.sin(yaw);
  const at = (parts, u) => parts.top_torso.stations.find(row => row.u === u).points;
  const overhang = parts => screenX(at(parts, 1.75).frontL) - screenX(at(parts, 1.75).front);
  expect(overhang(old)).toBeGreaterThan(0);
  expect(overhang(revised)).toBeLessThan(0);
  for (const side of ['L', 'R']) {
    const depth = u => at(revised, u)['frontSide' + side][1];
    expect(depth(2.25) - depth(2.5)).toBeLessThan(.015);
    expect(at(revised, 1.75)['front' + side][1]).toBeGreaterThan(at(revised, 1.75).front[1]);
    expect(revised['topSleeve_upperArm' + side]).toEqual(old['topSleeve_upperArm' + side]);
  }
  expect(at(revised, 3)).toEqual(at(old, 3));
  expect(at(revised, 1)).toEqual(at(old, 1));
}, 60000);
