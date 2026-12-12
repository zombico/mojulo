import { expect, it } from 'vitest';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered, skinLayered } from '../polygonizer/station-loft-rig.js';
import { speciesPlan, speciesParams } from './species.js';
import { faunaBones, withMotion, packFaunaRig } from './rig.js';
import { gaitFrames } from './gait.js';
import { buildWing } from './wing.js';
import { flightWings } from './flight-wings.js';
import { sub, norm } from './vec.js';

it.each([['macaw','walk'],['fruitBat','crawl']])('opens one %s wing per side and keeps each support at the shoulder', (id, ground) => {
  const p = speciesParams(id), rig = faunaBones(id);
  const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(speciesPlan(id),id,[ground,'fly'],8))));
  const mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,rig);
  const flight = flightWings(id,mesh,skin,rig.bones);
  const spread = gaitFrames(id,'fly',8)[2], posed = flight.pose(spread);
  const vertices = skinLayered(mesh,flight.skin,flight.bones.map(b => ({...posed[b.id],restHead:b.head})));
  const expected = buildWing(p.wings.wing,[0,0,0],0);
  const width = Math.max(...Object.values(expected.parts).flatMap(part =>
    Object.values(part.points).map(v => v[0]))) * (p.scale ?? 1);
  for (const side of ['R','L']) {
    const root = p.wings.wing.arm[0].id+side, sign = side === 'R' ? 1 : -1;
    const shoulder = spread.bones[root].head;
    const samples = name => mesh.provenance.flatMap((v,i) => v.part === name+side ? [i] : []);
    const fan = samples('wing'), core = samples('wingCore');
    expect(core.length).toBeGreaterThan(0);
    expect(Math.max(...fan.map(i => sign*(vertices[i][0]-shoulder[0])))).toBeCloseTo(width,3);
    for (const i of core) {
      const pivot = rig.bones[rig.boneIndex[root]];
      expect(norm(sub(vertices[i],shoulder))).toBeCloseTo(norm(sub(mesh.vertices[i],pivot.head)),5);
    }
  }
  const pack = packFaunaRig(mesh,skin,recipe.motion);
  for (const gait of [ground,'fly']) {
    expect(pack.clips[gait].b).toHaveLength(pack.bones.length*7*8);
    expect(pack.clips[gait].b.every(Number.isFinite)).toBe(true);
  }
}, 30000);

it.each(['macaw','fruitBat','greatHornedOwl','flamingo','swan'])('streamlines %s in flight and holds its gaze', id => {
  const frames = gaitFrames(id,'fly',8);
  for (const {bones} of frames) {
    const [x,y,z] = sub(bones.neck0.head,bones.spine0.head);
    expect(Math.abs(z)).toBeLessThan(.22*y);
    expect(x).toBeCloseTo(0);
    expect(bones.head.m).toEqual([[1,0,0],[0,1,0],[0,0,1]]);
    const leg = bones.tarsusR ?? bones.shinR;
    expect(leg.tail[1]).toBeLessThan(leg.head[1]);
  }
});
