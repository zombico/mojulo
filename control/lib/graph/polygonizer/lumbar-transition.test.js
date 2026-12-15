import { expect, it } from 'vitest';
import { lumbarTransition } from './lumbar-transition.js';

const mesh = {
  joints:{ pelvisHub:[0,0,0], navel:[0,0,1] }, indices:{pelvis:0,torso:1},
  pointIds:['pelvis/belt','torso/low','torso/high','upperArmR/wrist'],
  vertices:[[0,.24,.8],[0,.24,.8],[0,.24,1.6],[.5,.2,.8]],
};
function frame(angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return {head:[0,0,1],restHead:[0,0,1],m:[[1,0,0],[0,c,-s],[0,s,c]]};
}

it('leaves a rigid hinge alone and fits both sides of the waist on a relative bend', () => {
  const {vertices} = mesh;
  for (const angle of [0,.4,-.6]) {
    expect(lumbarTransition(mesh,{vertices,bones:[frame(angle),frame(angle)]})).toBe(vertices);
  }
  const result = lumbarTransition(mesh,{vertices,bones:[frame(0),frame(.55)]});
  expect(result[0]).not.toEqual(vertices[0]);
  expect(result[0]).toEqual(result[1]);
  expect(result.flat().every(Number.isFinite)).toBe(true);
  expect(result.slice(2)).toEqual(vertices.slice(2));
});
