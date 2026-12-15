import { it } from 'vitest';
import assert from 'node:assert/strict';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import { accelerationLens } from './g-force.js';
import { framePassScript } from './frame-pass.js';

it('projects launch, braking and lateral load and settles on coast', () => {
  const lens = accelerationLens(T), camera = new T.PerspectiveCamera();
  const body = { v: [0, 0, 0] };
  lens.sample(body, 0);
  body.v[2] = -70;
  lens.sample(body, .05);
  assert.ok(lens.project(camera).z > .8);
  assert.equal(lens.project(camera, 0).length(), 0);
  body.v[2] = 0;
  lens.sample(body, .1);
  assert.ok(lens.project(camera).z < -.8);
  body.v[0] = 70;
  lens.sample(body, .15);
  assert.ok(lens.project(camera).x > .8);
  camera.rotation.y = Math.PI / 2;
  for (let i = 4; i < 25; i++) lens.sample(body, i * .05);
  assert.ok(lens.project(camera).length() < .001);
  lens.sample({ v: [-100, 0, 0] }, 1.25);
  assert.equal(lens.project(camera).length(), 0);
});

it('only includes the force uniform when requested', () => {
  const bloom = { strength: 1, radius: 1, levels: 5 };
  assert.doesNotMatch(framePassScript({ bloom }), /uForce/);
  assert.match(framePassScript({ bloom, gForce: true }), /uForce/);
});

it('gates the assault lens on acceleration along travel above skate speed', () => {
  const lens = accelerationLens(T, true), camera = new T.PerspectiveCamera();
  const body = { v: [0, 0, 0], ab: false };
  function sample(i, x, y = 0) {
    body.v = [x, y, 0];
    lens.sample(body, i * .05);
    return lens.project(camera).length();
  }
  sample(0, 0);
  assert.equal(sample(1, 0, 98), 0);
  body.ab = true;
  assert.equal(sample(2, 45), 0);
  assert.ok(sample(3, 62) > 0);
  assert.equal(sample(4, 63), 0);
  assert.equal(sample(5, 58), 0);
});
