import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.module.min.js';
import {boltMesh,iceRidges} from './element-strokes.js';
import {strokeRule} from './stroke.js';
import {strikeBolt} from '../../playscape/elements/moments.js';
import {statusScript} from './status-channel.js';
import {LOOKS} from '../../playscape/elements/elements.js';

it('writes a single trunk and attached forks without changing the target',()=>{
  const camera=new T.PerspectiveCamera(),opts={deform:1,strokeSeed:11};
  camera.position.set(0,-14,6);camera.lookAt(0,0,5);camera.updateMatrixWorld();
  const mesh=boltMesh(T,camera,strokeRule(camera,null,opts),23,[.55,.7,1],10);
  const b=strikeBolt([0,0,0],14,2),source=structuredClone(b);
  const draw=t=>mesh.drawBolt(b,.045,3,1,.4,.08,t);
  draw(.06);expect(mesh.geometry.drawRange.count).toBeLessThan(78);
  draw(.7);expect(mesh.geometry.drawRange.count).toBe(138);
  const pos=mesh.geometry.attributes.position;
  const center=i=>new T.Vector3().fromBufferAttribute(pos,2*i).lerp(new T.Vector3().fromBufferAttribute(pos,2*i+1),.5);
  expect(center(13).length()).toBeLessThan(.0001);
  for(const [i,j] of [[14,1],[20,2]]){
    const k=b[0].nodes.findIndex(v=>v[2]===b[j].nodes[0][2]);
    expect(center(i).distanceTo(center(k))).toBeLessThan(.0001);
  }
  const first=pos.array.slice();opts.strokeSeed=91;draw(.7);expect(pos.array).not.toEqual(first);
  opts.strokeSeed=11;draw(.7);expect(pos.array).toEqual(first);expect(b).toEqual(source);
});

it.each([true,false])('integrates ridge shading on the original triangles, shard=%s',shard=>{
  const g=new T.IcosahedronGeometry(1,1),o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
  const opts={strokePx:2,strokeGain:.6};
  iceRidges(T,o,shard,opts,{height:1200,clientHeight:600});
  const s={...T.ShaderLib.basic,uniforms:{}};
  o.material.onBeforeCompile(s);o.ridgeStep(1,.5);
  expect(s.vertexShader).toContain('vIce=iceBary');
  expect(s.fragmentShader).toContain('dFdx(vIce)');
  expect(s.fragmentShader.includes('edge=min(edge,dist.z)')).toBe(!shard);
  expect(s.uniforms.iceWidth.value).toBe(4);
  expect(s.uniforms.iceGain.value).toBe(.3);
  const first=g.attributes.position.array.slice();
  opts.strokeGain=0;opts.strokeSeed=19;o.ridgeStep(2,1);
  expect(s.uniforms.iceGain.value).toBe(0);
  expect(g.attributes.position.array).toEqual(first);
  expect(o.children).toHaveLength(0);
});
it('emits ridge shading only when ice is present',()=>{
  expect(statusScript({ice:LOOKS.ice})).toContain('function iceRidges');
  expect(statusScript({frost:LOOKS.frost})).toContain('function iceRidges');
  expect(statusScript({shock:LOOKS.shock})).not.toContain('function iceRidges');
});
