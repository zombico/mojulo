import { it } from 'vitest';
import assert from 'node:assert/strict';
import * as T from '../../../public/vendor/three/three.core.min.js';
import { prospectSeam, SURVEY_CLIFFS } from './prospect-seam.js';

it('repeats a seam on a GeoCube tile and samples hits in local coordinates',()=>{
  const make=()=>prospectSeam(T,{seed:29,ground:(x,y)=>7+.02*x-.01*y});
  const a=make(),b=make(),mesh=a.root.children[0];
  assert.deepEqual(mesh.geometry.attributes.position.array,b.root.children[0].geometry.attributes.position.array);
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  assert.equal(a.sample(0,0,12.4).metallicContent,.9);
  assert.equal(a.sample(0,0,21).metallicContent,0);
  a.root.position.set(30,20,7);
  a.root.updateMatrixWorld();
  const ray=new T.Raycaster(new T.Vector3(30,-14,19.4),new T.Vector3(0,1,0));
  const hit=ray.intersectObject(mesh)[0];
  assert.ok(hit);
  const local=mesh.worldToLocal(hit.point.clone());
  assert.deepEqual(a.probe(hit),a.sample(local.x,local.y,local.z));
  assert.equal(b.probe(hit),null);
  a.dispose();b.dispose();
});

it('allows barren rock and rejects invalid concentrations',()=>{
  assert.throws(()=>prospectSeam(T,{richness:1.2}),RangeError);
  const s=prospectSeam(T,{richness:0});
  assert.equal(s.sample(0,0,5.4).metallicContent,0);
  s.dispose();
});

it('picks a hanging face only when the scarp is visible',()=>{
  const profile=SURVEY_CLIFFS[0];
  const a=prospectSeam(T,{cliffs:[profile]});
  const mesh=a.root.children[0],g=mesh.geometry;
  const ray=new T.Raycaster(new T.Vector3(profile.x,-60,28),new T.Vector3(0,1,0));
  const hit=ray.intersectObject(mesh)[0];
  assert.ok(hit && hit.point.y<profile.y-profile.depth/2);
  assert.deepEqual(a.probe(hit),a.sample(...hit.point.toArray()));
  a.showCliffs(false);
  assert.equal(ray.intersectObject(mesh).length,0);
  const count=g.drawRange.count;
  a.showCliffs(true);
  assert.ok(g.drawRange.count>count);
  assert.equal(ray.intersectObject(mesh)[0].distance,hit.distance);
  a.dispose();
  assert.throws(()=>prospectSeam(T,{cliffs:[{...profile,height:0}]}),RangeError);
});
