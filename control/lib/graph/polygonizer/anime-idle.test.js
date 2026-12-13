import { expect, it } from 'vitest';
import { heroRecord, heroPlanOf, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { heroClipSeconds } from './hero-gesture.js';
import { layeredClip, rigNodesAt, validateRig } from './station-loft-rig.js';

const make = opts => heroRecord({ head: 'anime', animeStyle: 'modern-anime', ...opts });

for (const cast of ['male', 'female']) for (const gesture of ['relaxed', 'proud', 'reserved']) {
  it(`${cast} ${gesture} breathes over fixed feet and returns to the stand`, () => {
    const hero = make({ cast, gesture });
    const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
    const R = validateRig(recipe.rig), { idle, gesture: stand } = recipe.clips;
    expect(heroClipSeconds(hero, recipe.clips).idle).toBe(8);
    const sample = layeredClip(idle, R);
    const rest = rigNodesAt(R, layeredClip(stand, R)(0)).nodes;
    let travel = 0, drift = 0;
    for (let i = 0; i <= 128; i++) {
      const nodes = rigNodesAt(R, sample(i / 128)).nodes;
      travel = Math.max(travel, Math.abs(nodes.pelvisHub[0] - rest.pelvisHub[0]));
      for (const joint of ['toeBaseL', 'toeBaseR', 'toeTipL', 'toeTipR', 'ankleL', 'ankleR']) {
        drift = Math.max(drift, ...nodes[joint].map((v, k) => Math.abs(v - rest[joint][k])));
      }
      if (!i || i === 128) for (const joint of ['headTop', 'wristR', 'pelvisHub']) {
        nodes[joint].forEach((v, k) => expect(v).toBeCloseTo(rest[joint][k], 5));
      }
    }
    expect(travel).toBeGreaterThan(.005);
    expect(drift).toBeLessThan(.0001);
  });
}

it('respects authored and disabled idles, children and pre-version stamps', () => {
  const idle = { seconds: 3, keys: [{ crouch: .1 }] };
  const hero = make({ clips: { idle } });
  expect(heroPlanOf(hero).clips.idle).toEqual(idle.keys);
  expect(heroClipSeconds(hero, heroPlanOf(hero).clips).idle).toBe(3);
  expect(heroPlanOf(make({ clips: { idle: false } })).clips.idle).toBeUndefined();
  const old = make({});
  delete old.animeStyleResolved.idleVersion;
  for (const h of [old, make({ cast: 'child' }), make({ gesture: 'rest' })]) {
    expect(heroClipSeconds(h, heroPlanOf(h).clips).idle).toBe(4);
  }
});
