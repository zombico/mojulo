import { it } from 'vitest';
import assert from 'node:assert/strict';
import * as T from '../../../public/vendor/three/three.core.min.js';
import { regolith } from './regolith.js';

it('repeats on a sloped tile and leaves the reserved corridor clear',()=>{
  const ground=(x,y)=>3+x*.1-y*.03;
  const options={size:16,ground,keep:x=>Math.abs(x)<2?1:0};
  const a=regolith(T,options),b=regolith(T,options);
  const m=new T.Matrix4();
  for(const [i,mesh] of a.root.children.entries()){
    assert.ok(mesh.count>0);
    assert.deepEqual(mesh.instanceMatrix.array,b.root.children[i].instanceMatrix.array);
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,m);
      const [x,y,z]=m.elements.slice(12);
      assert.ok(Math.abs(x)>=2);
      assert.ok(Math.abs(z+.26*m.elements[10]-ground(x,y))<1e-5);
    }
  }
  a.dispose();b.dispose();
});

it('accepts full exclusion and rejects invalid tile extent',()=>{
  const a=regolith(T,{size:8,ground:()=>0,keep:()=>1});
  assert.ok(a.root.children.every(m=>m.count===0));
  a.dispose();
  assert.throws(()=>regolith(T,{size:Infinity,ground:()=>0}),RangeError);
});

it('adds a repeatable fissure mask without changing ground queries or instances',()=>{
  const calls=[];
  const opts={size:12,ground:(x,y)=>{calls.push([x,y]);return 2;}};
  const a=regolith(T,opts),baseline=calls.splice(0);
  const fissures=[{x:-4,y:0,angle:0,length:8,width:.1}];
  const b=regolith(T,{...opts,fissures});
  assert.deepEqual(calls,baseline);
  for(const [i,m] of a.root.children.entries())
    assert.deepEqual(m.instanceMatrix.array,b.root.children[i].instanceMatrix.array);
  function uniforms(tile){
    const mat=new T.MeshStandardMaterial(),sh={uniforms:{},vertexShader:'',fragmentShader:''};
    tile.surface(mat);mat.onBeforeCompile(sh);mat.dispose();
    return sh.uniforms;
  }
  assert.equal(uniforms(a).uFaults,undefined);
  const c=regolith(T,{...opts,fissures}),u=uniforms(b);
  const pixels=u.uFaults.value.image.data;
  assert.ok(pixels.some(v=>v>100));
  assert.deepEqual(pixels,uniforms(c).uFaults.value.image.data);
  b.showFissures(false);assert.equal(u.uFaultStrength.value,0);
  b.showFissures(true);assert.equal(u.uFaultStrength.value,1);
  a.dispose();b.dispose();c.dispose();
  assert.throws(()=>regolith(T,{...opts,fissures:[{...fissures[0],length:Infinity}]}),RangeError);
});
