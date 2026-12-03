// EVERY PRAETOR'S PACE (praetors.js PRAETOR_STRIDE): the ground its walk covers a cycle, measured again on its cast's body
// as the hero door walks it on its row's dials, within a centimetre of the table's
import { describe, it, expect } from 'vitest';
import { PRAETOR_IDS, PRAETOR_STRIDE, praetorFigure } from './praetors.js';
import { motionPlan, heroLocomotion } from '../polygonizer/hero-motion.js';
import { validateRig } from '../polygonizer/station-loft-rig.js';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';

const walkGround = (id) => {
  const F = praetorFigure(id), R = validateRig(expandLayeredManifest({ kind: 'layered', hero: heroRecord({ cast: F.cast.pole, build: F.cast.build }) }).recipe.rig);
  const sp = motionPlan({ walk: F.motion.walk }).walk;
  return heroLocomotion(sp.spec, R, { frames: 24, tilt: sp.tilt }).v(sp.seconds) * sp.seconds;
};
describe('every Praetor\'s pace', () => {
  for (const id of PRAETOR_IDS) it(`${id}: its walk covers the ground the table says`, () => {
    expect(walkGround(id)).toBeCloseTo(PRAETOR_STRIDE[id], 2);
  }, 120_000);
});
