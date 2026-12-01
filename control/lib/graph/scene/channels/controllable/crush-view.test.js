// GALAXY CRUSH on the page (crush-view.js) and in the side map's HUD (side-map/hud.js): a page whose hero carries `crush`
// brings its runtime, its press (the transform press) and its black hole; one without carries none of it. A side map's
// HUD with a Crush draws its column, a block a hit; without, its spec is as it was.
import { describe, it, expect } from 'vitest';
import { controllableChannelScript } from './index.js';
import { crushViewScript } from './crush-view.js';
import { sideMapHud } from '../../../gameworld/side-map/hud.js';
import { GEAR_PLAY, galaxyGearRule } from '../../../gameworld/galaxy-gear.js';
import { feelRule } from '../../../gameworld/feel/lower.js';

const hero = (rule = {}) => ({ id: 'hero', pilotable: true, rule: { type: 'platform', ...rule }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.7] }, transform: { pos: [0, 0, 0], heading: 0 } });

describe('Galaxy Crush on the page', () => {
  it('a hero with it brings its runtime, its press and its black hole; one without, none', () => {
    const page = controllableChannelScript([hero({ crush: GEAR_PLAY.chest.crush })], null, {}), plain = controllableChannelScript([hero()], null, {});
    expect(page).toContain('stepWithCrush'); expect(page).toContain('__mojCrush'); expect(page).toContain(crushViewScript());
    expect(plain).not.toContain('stepWithCrush'); expect(plain).not.toContain('__mojCrush');
  });
  it('its passes write the page\'s logarithmic depth (the hero stands before the hole)', () => {
    expect(crushViewScript()).toContain('logdepthbuf_fragment');
  });
});

describe('Galaxy Crush in the side map\'s HUD', () => {
  const find = (n, id) => (n && typeof n === 'object' ? (n.id === id ? n : Object.values(n).reduce((f, v) => f || (Array.isArray(v) ? v.reduce((g, x) => g || find(x, id), null) : find(v, id)), null)) : null);
  it('with it, a column of a block a hit, fed its hits; without, the spec as it was', () => {
    const plain = sideMapHud({ theme: 'galaxy', lives: 3, energy: 28 }), withC = sideMapHud({ theme: 'galaxy', lives: 3, energy: 28, crush: 8 });
    expect(find(plain.spec, 'crush')).toBeNull();
    expect(find(withC.spec, 'crush').props).toMatchObject({ max: 8, segments: 8 });
    expect(withC.feed.sidemap.crush).toBe(8);
    expect(plain.feed.sidemap.crush).toBeUndefined();
    expect(sideMapHud({ theme: 'galaxy', lives: 3, energy: 28, crush: 0 })).toEqual(plain);
  });
});

describe('the Galaxy Shot on the page', () => {
  it('a buster with it draws its round\'s head a dark starfield orb; a buster without, the glowing ball alone', () => {
    const R = feelRule({ pole: 'galaxy-boy', takes: true });
    const gal = controllableChannelScript([hero({ buster: galaxyGearRule(R, ['buster']).buster })], null, {}), plain = controllableChannelScript([hero({ buster: R.buster })], null, {});
    expect(gal).toContain('__galOrbMat'); expect(plain).toContain('__rlRound'); expect(plain).not.toContain('__galOrbMat');
  });
});
