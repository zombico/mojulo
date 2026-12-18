import * as T from '../../../public/vendor/three/three.core.min.js';
import { motesScript } from './channels/motes.js';
import { expect, it } from 'vitest';
import { juiceOfGame } from '../gameworld/juice.js';
import { juiceFloor, particleDirection } from './juice-style.js';
import { styleEvents } from './effect-style.js';
import { effectRequest } from '../vfx-shelf/cues.js';
import { readCastEffect } from '../playscape/ui/cast.js';
import { fineSource } from './channels/light-profile.js';

it('uses the game direction and actual output era for ambient effects', () => {
  const auto = tradition => juiceOfGame({ juice:'auto', characters:{direction:{tradition}} }).fxStyle;
  const anime = auto('anime'), material = auto('western');
  expect(particleDirection(anime,'gen-7')).toMatchObject({fineness:.92, density:1.4});
  expect(particleDirection(material,'gen-7').fineness).toBe(.88);
  expect(particleDirection(anime,'gen-6')).toMatchObject({fineness:.72, density:1});
  expect(particleDirection(false)).toBeNull();
});
it('keeps explicit zeros, validates the dials and lets a preview override detail', () => {
  const p = particleDirection({fineness:0,density:0,sparks:0,rate:1.3});
  expect(p).toMatchObject({fineness:0,density:0,sparks:0,rate:1.3});
  const read = new Function('__mojParticles','globalThis','return '+fineSource);
  expect(read(p,{})).toBe(0);
  expect(read(p,{location:{search:'?fineness=.5'}})).toBe(.5);
  expect(()=>juiceFloor({density:-1})).toThrow();
  expect(()=>juiceFloor({fineness:1.2})).toThrow();
});
it('inherits only unpinned solar detail and retains the summon cue', () => {
  const run = fineness => {
    const {then,reveal} = effectRequest({recipe:'solar-invocation',who:'hero',event:9,fineness}).spectacle;
    expect(reveal).toBe(2.68);
    const puff = readCastEffect('puff',then,'test');
    const floor = juiceFloor({look:'material',flavor:'realistic',rate:1.2,sparks:.5});
    return styleEvents({reactions:[{...puff,op:'puff'}]},floor).reactions[0].spec;
  };
  const spec = run();
  expect(spec).toMatchObject({dur:7,fineness:.76,sparkCount:150,driftRate:1.2});
  expect(run(0)).toEqual({...spec,fineness:0});
});

it('changes actual emitted texture detail independently of the seeded dust', () => {
  const script = motesScript({ count:12, boxes:[[0,0,0,2,2,2]], lights:[], color:[1,.9,.7], size:.1, drift:.3 });
  const emit = new Function('THREE','scene','window','requestAnimationFrame','__mojParticles',script);
  function sample(fineness, density=1) {
    const scene = new T.Scene();
    emit(T,scene,{__mojClock:1234},()=>{},particleDirection({fineness,density}));
    const points = scene.children[0];
    return points && { positions:points.geometry.attributes.position.array, size:points.material.map.image.width };
  }
  const low = sample(0), high = sample(1);
  expect(high.size).toBeGreaterThan(low.size);
  expect(high.positions).toEqual(low.positions);
  expect(sample(1,.5).positions).toEqual(high.positions.slice(0,18));
  expect(sample(1,0)).toBeUndefined();
});
