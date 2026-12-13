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
      expect(pieces(fit, 6, false)).toEqual(pieces(fit, 5, true));
      expect(pieces(fit, 6, true).find(p => p.id === 'bottomLeg').joinSeat).toBe(true);
    }
    for (const fit of ['loose', 'eased']) expect(pieces(fit, 6, true)).toEqual(pieces(fit, 5, true));
  });

  for (const [cast, fit] of [['female', 'fitted'], ['male', 'skin']]) {
    it('keeps both half-rings on the pelvis through a crouch, ' + cast, () => {
      const hero = heroRecord({ cast, head: 'anime', animeStyle: 'modern-anime', animeBody: 'shonen-high',
        hair: 'none', outfit: outfit(fit, 6) });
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
