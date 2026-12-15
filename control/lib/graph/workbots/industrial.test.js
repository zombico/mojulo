import * as T from '../../../public/vendor/three/three.core.min.js';
import { describe, expect, it } from 'vitest';
import { industrialWorker, readIndustrialSites, mountIndustrialSites } from './industrial.js';

describe('industrial sites', () => {
  it('defaults to no scene changes and copies only supported visual fields', () => {
    expect(readIndustrialSites()).toEqual([]);
    const pos = [1,2,3];
    const [row] = readIndustrialSites([{ kind:'mule',pos,team:'foes' }]);
    pos[0] = 9;
    expect(row).toEqual({ kind:'mule',pos:[1,2,3],phase:0,open:1,yaw:0,paint:0xe3982b });
  });
  it('rejects bad world coordinates, unknown machines and invalid settings', () => {
    for (const patch of [{pos:[1,2]}, {yaw:Infinity}, {open:1.1}, {kind:'unknown'}, {paint:-1}]) {
      expect(()=>readIndustrialSites([{kind:'candle',pos:[0,0,0],...patch}])).toThrow();
    }
  });
  it('embeds without a module closure, samples absolute seconds and releases the site', () => {
    const embed = fn => new Function('return (' + fn.toString() + ')')();
    expect(()=>embed(industrialWorker)(null,{kind:'unknown'})).toThrow(/Unknown/);
    const calls = [];
    const root = {position:{fromArray(){}}, rotation:{}, traverse(){}};
    const sites = readIndustrialSites([{kind:'candle',pos:[1,2,3],open:.7,yaw:.5}]);
    const site = embed(mountIndustrialSites)(null,{add(){}},sites,()=>({
      root, sample:(...args)=>calls.push(args), dispose:()=>calls.push('done'),
    }));
    site.sample(5200);
    site.sample(200);
    site.dispose();
    expect(root.rotation.z).toBe(.5);
    expect(calls).toEqual([[0,.7],[5.2,.7],[.2,.7],'done']);
  });
});

describe('two-station transfers', () => {
  it('reserves cargo for mobile workers', () => {
    const site = {kind:'mule',pos:[0,0,0],cargo:true};
    expect(readIndustrialSites([site])[0].cargo).toBe(true);
    expect(()=>readIndustrialSites([{...site,kind:'candle'}])).toThrow(/cargo/);
    expect(()=>readIndustrialSites([{...site,cargo:1}])).toThrow(/cargo/);
  });
  for (const kind of ['mule','lamplighter']) {
    it(kind+' holds its load level and leaves it on the saddle when open', () => {
      const unit=industrialWorker(T,{kind,cargo:true});
      const {root}=unit, mule=kind==='mule';
      const pack=root.getObjectByName(mule?'ore-pallet':'cell');
      const grip=root.getObjectByName(mule?'jaw':'grip');
      function at(t) {
        unit.sample(t);
        root.updateMatrixWorld(true);
        return pack.position.clone();
      }
      const from=at(0), to=at(8);
      expect(to.distanceTo(from)).toBeGreaterThan(5);
      expect(at(4).z-from.z).toBeGreaterThan(1);
      for(let i=0;i<=480;i++) {
        const t=i/30, pos=at(t), {lift,grip:clamp}=root.userData.transfer;
        if (!lift) expect(Math.min(pos.distanceTo(from),pos.distanceTo(to))).toBeCloseTo(0,6);
        else {
          expect(clamp).toBe(1);
          const tip=grip.localToWorld(mule?new T.Vector3(.77,0,-.44):new T.Vector3(-.22,.5,-2.284));
          expect(tip.z).toBeCloseTo(pos.z-(mule?0:.494),6);
        }
        expect(pos.distanceTo(at(16-t))).toBeCloseTo(0,6);
      }
      unit.dispose();
    });
  }
});

import { industrialFinish, frameFinish } from './finish.js';

describe('industrial finishes',()=>{
  it('checks weathering settings before embedding',()=>{
    const row={kind:'mule',pos:[0,0,0]};
    for(const weathering of [null,{age:2},{grime:-1},{markings:'yes'},{maintenance:NaN},{environment:'bad'},{seed:.1},{art:1}]){
      expect(()=>readIndustrialSites([{...row,weathering}])).toThrow(/weathering/);
    }
  });
  for(const kind of ['mule','lamplighter','candle','limpet']) it(kind+' keeps joint-local wear through the transfer without a texture',()=>{
    const rows=readIndustrialSites([{kind,pos:[0,0,0],weathering:{art:true,grime:.74,markings:true},cargo:['mule','lamplighter'].includes(kind)}]);
    const scene=new T.Scene();
    const site=mountIndustrialSites(T,scene,rows,industrialWorker,industrialFinish);
    const meshes=[];
    scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)meshes.push(o);});
    const attrs=meshes.map(m=>m.geometry.attributes.wearDistance);
    for(const ms of [0,4000,8000,12000,16000]){
      site.sample(ms);
      meshes.forEach(({geometry:g},i)=>{
        expect(g.attributes.wearDistance).toBe(attrs[i]);
        expect(attrs[i].count).toBe(g.attributes.position.count);
      });
    }
    const shader={vertexShader:'',fragmentShader:'',uniforms:{}};
    meshes[0].material.onBeforeCompile(shader);
    expect(shader.uniforms.wearLoad.value).toBe(.74);
    expect(shader.uniforms.wearInk.value).toBe(1);
    expect(shader.uniforms.wearArt.value).toBe(0);
    expect(shader.uniforms.wearLevel.value).toBeGreaterThan(0);
    site.dispose();
  });
});

describe('industrial lamp output',()=>{
  it('changes only the lamp material and restores the normal display path',()=>{
    const row={kind:'lamplighter',pos:[0,0,0],radiance:5};
    for(const radiance of [0,NaN,17,'4']) expect(()=>readIndustrialSites([{...row,radiance}])).toThrow(/radiance/);
    const rig=industrialWorker(T,readIndustrialSites([row])[0]);
    const lamps=new Set();
    rig.root.traverse(o=>{
      if(o.material?.isMeshBasicMaterial) lamps.add(o.material);
      if(o.material?.isMeshStandardMaterial) expect(o.material.color.r).toBe(1);
    });
    expect(lamps.size).toBe(1);
    const [light]=lamps;
    expect(light.color.r).toBe(5);
    expect(light.toneMapped).toBe(false);
    rig.setRadiance(1);
    expect(light.color.r).toBe(1);
    expect(light.toneMapped).toBe(true);
    rig.dispose();
  });
});

it('isolates frame wear, preserves lamps and keeps armour coordinates on the moving bone',()=>{
  const shared=new T.MeshStandardMaterial();
  const root=new T.Group(),foot=new T.Mesh(new T.BoxGeometry(),shared);
  const glow=new T.MeshStandardMaterial(),paint=new T.MeshStandardMaterial();
  const core=new T.Mesh(new T.BoxGeometry(),[paint,glow]);
  root.add(foot,core);
  const spec={bones:[{id:'footR'},{id:'core'}],parts:[{}, {form:{mats:['paint','glow']}}]};
  const set=frameFinish(T,root,spec,[foot,core],industrialFinish);
  set('worked');
  const attr=foot.geometry.attributes.wearPart;
  foot.rotation.x=.7;
  root.updateMatrixWorld();
  expect(attr.getZ(0)).toBe(9);
  expect(foot.geometry.attributes.wearPart).toBe(attr);
  expect(foot.material===shared).toBe(false);
  expect(glow.onBeforeCompile===shared.onBeforeCompile).toBe(true);
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  paint.onBeforeCompile(shader);
  expect(shader.uniforms.wearLevel.value).toBeGreaterThan(0);
  set('factory');
  expect(shader.uniforms.wearLevel.value).toBe(0);
});

it('keeps mineral bands local to the ore on both Mule load mounts',()=>{
  for(const cargo of [true,false]){
    const mule=industrialWorker(T,{kind:'mule',cargo});
    industrialFinish(T,mule.root)({condition:'worked'});
    let rocks=0;
    mule.root.traverse(o=>{
      const g=o.geometry;
      if(!g?.userData.oreRanges)return;
      const zone=g.attributes.wearPart;
      const ranges=g.userData.oreRanges;
      rocks+=ranges.length;
      for(let i=0;i<zone.count;i++){
        const ore=ranges.some(([start,count])=>i>=start&&i<start+count);
        if(ore)expect(zone.getZ(i)).toBe(cargo?-1:-2);
        else expect(zone.getZ(i)).toBeGreaterThanOrEqual(0);
      }
      const shader={uniforms:{},vertexShader:'',fragmentShader:''};
      o.material.onBeforeCompile(shader);
      expect(shader.defines.WORKER_ORE).toBe(1);
    });
    expect(rocks).toBeGreaterThan(0);
    mule.dispose();
  }
});
