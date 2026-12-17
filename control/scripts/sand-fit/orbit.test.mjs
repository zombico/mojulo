import test from 'node:test';
import assert from 'node:assert/strict';
import {measureOrbit} from './orbital-fit.mjs';
test('measure paired surfaces, exclude nose and chin',()=>{
 assert.deepEqual(measureOrbit([[0,115,-10],[33,97,24],[-32,103,-11],[33,108,-62]],33),{brow:97,pad:103,setback:10});
});
test('avoid forward movement and limit the maximum retreat',()=>{
 const fit=y=>measureOrbit([[32,95,26],[32,y,-11]],32).setback;
 assert.equal(fit(90),0);
 assert.equal(fit(125),12);
 assert.throws(()=>measureOrbit([],32),/Missing/);
});

import {fitOrbitalSurface} from '../../lib/graph/polygonizer/orbital-support.js';
test('fit the sampled head once, retaining anchors and topology',()=>{
 const verts=[[32,96,26],[32,103,-11],[-32,103,-11],[32,93,10],[0,115,-15],[0,97,-57],[32,92,-75],[32,-84,-16]];
 const head={verts,marks:{eyeR:[32,86,10],chR:[30,90,-57]},faces:[]};
 const fitted=fitOrbitalSurface(head);
 assert.equal(fitted.orbitalFit.setback,11);
 assert.ok(Math.abs(fitted.verts[1][1]-92)<.1);
 assert.equal(fitted.verts[2][1],fitted.verts[1][1]);
 assert.equal(verts[1][1],103);
 assert.deepEqual(fitted.verts[0],verts[0]);
 assert.deepEqual(fitted.verts.slice(3),verts.slice(3));
 assert.equal(fitted.faces,head.faces);
 assert.throws(()=>fitOrbitalSurface(fitted),/already fitted/);
});
