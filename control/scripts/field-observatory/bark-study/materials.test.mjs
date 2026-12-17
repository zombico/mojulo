import test from 'node:test';
import assert from 'node:assert/strict';
import {growth,fissures,raster} from './materials.js';
import {trunk} from './surface.js';

test('all materials share a finite 1728 triangle trunk',()=>{
  const vertices=trunk();
  assert.equal(vertices.length,1728*3*8);
  assert.ok(vertices.every(Number.isFinite));
});
test('growth produces continuous unwrapped paths',()=>{
  const lines=fissures(growth());
  assert.ok(lines.length>0);
  for(const {points,width} of lines){
    assert.ok(width>0 && Number.isFinite(width));
    for(let i=1;i<points.length;i++){
      assert.equal(points[i-1][1]-points[i][1],1);
      assert.ok(Math.abs(points[i-1][0]-points[i][0])<=256);
    }
  }
});
test('oak map contains relief in one RGBA8 tile',()=>{
  const {pixels}=raster();
  assert.equal(pixels.byteLength,512*512*4);
  assert.ok(pixels.some((v,i)=>i%4===3 && v!==pixels[3]));
});
