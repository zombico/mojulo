import { it, expect } from 'vitest';
import { stampAuthoredMotion } from './motion-stamp.js';
import { withFigureDefaults } from './figure-defaults.js';

const anime = { cast:'female', head:'anime', form:'tiered' };
const realistic = { cast:'female', form:'realistic' };

it('stamps new inline heroes once and leaves stored world figures untouched', () => {
  const old = { hero:realistic }, prev = { figures:{ old } };
  const world = stampAuthoredMotion({ figures:{ old, a:{hero:anime}, r:{hero:realistic} } },prev);
  expect(world.figures.old).toBe(old);
  expect(world.figures.r.hero.physique).toEqual({ from:'athletic', laws:90 });
  expect(world.figures.a.hero).toMatchObject({ animeNeck:'segmented', animeElbows:'rotor',
    animeWrists:true, animeShoulders:true, animeKnees:true, animePelvis:true });
  expect(stampAuthoredMotion(world,world)).toBe(world);
});

it('respects explicit choices and excludes incompatible frames', () => {
  for (const change of [{cast:'chibi'},{cast:{build:'child'}},{look:['kid']},{statue:true},
    {core:'streamlined'},{laws:21},{proportions:'hero'},{form:'classic'},{animeStyle:'school-kid-hero'}]) {
    const spec = {...anime,...change};
    expect(withFigureDefaults(spec)).toBe(spec);
  }
  expect(withFigureDefaults({...anime,animePelvis:false,animeNeck:true})).toMatchObject({
    animePelvis:false,animeNeck:true,animeKnees:true });
  expect(withFigureDefaults({...realistic,physique:{laws:77}}).physique.laws).toBe(77);
});
