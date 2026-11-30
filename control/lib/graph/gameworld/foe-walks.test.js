// THE WALKS a foe may be made with (foe-families.js FOE_WALKS, a bestiary entry's `walk`): each a walk and a jog in the
// hero door's own dials, read by the door's own reader and compiled on a rig as a hero's gaits are; each moves apart from
// the studied walk, and apart from the others. A foe that names none walks as it always did.
import { describe, it, expect } from 'vitest';
import { FOE_WALKS, FOE_WALK_IDS, foeWalkOf, FOE_GAITS } from './foe-families.js';
import { validateHeroMotion, motionPlan, locomotionClips } from '../polygonizer/hero-motion.js';
import { validateRig, rigNodesAt } from '../polygonizer/station-loft-rig.js';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { readBestiary } from './foes.js';

const R = validateRig(expandLayeredManifest({ kind: 'layered', title: 't', hero: heroRecord({ cast: 'male' }) }).recipe.rig);
// (where the wrists and the ankles are a quarter into the walk: what a body's way of walking moves)
const sample = (motion) => {
  const L = locomotionClips(motionPlan(motion), R), fn = L.clips.walk;
  const { nodes } = rigNodesAt(R, fn(0.25));
  return { at: ['wristR', 'wristL', 'ankleR', 'ankleL', 'head'].filter((k) => nodes[k]).map((k) => nodes[k].map((v) => Math.round(v * 100) / 100)), s: L.seconds.walk, jog: L.seconds.jog };
};

describe('a foe\'s walk', () => {
  it('each style is the door\'s own: read clean, compiled to a walk and a jog on a rig', () => {
    for (const id of FOE_WALK_IDS) {
      const M = foeWalkOf({ walk: id });
      expect(validateHeroMotion(M), id).toEqual([]);
      expect(Object.keys(M)).toEqual(['walk', 'jog']);
      expect(FOE_WALKS[id].reads).toBeTruthy();
    }
    expect(foeWalkOf({})).toBe(FOE_GAITS);
  });
  it('each moves apart from the studied walk, and from every other', () => {
    const base = sample(FOE_GAITS), seen = [JSON.stringify(base.at)];
    for (const id of FOE_WALK_IDS) {
      const S = sample(foeWalkOf({ walk: id })), k = JSON.stringify(S.at);
      expect(seen, id).not.toContain(k);
      seen.push(k);
      expect(S.s).toBe(FOE_WALKS[id].walk.seconds);
    }
    // (a lumber is slower than a skitter, every cycle)
    expect(FOE_WALKS.lumber.walk.seconds).toBeGreaterThan(FOE_WALKS.skitter.walk.seconds);
  }, 60_000);
  it('a bestiary entry names one, or is taught the ones there are', () => {
    expect(readBestiary({ g: { class: 'pursuer', walk: 'prowl' } }).g.walk).toBe('prowl');
    expect(() => readBestiary({ g: { class: 'pursuer', walk: 'moonwalk' } })).toThrow(/walk is how it walks: prowl, swagger, lumber, skitter, march/);
  });
});
