import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import {sceneCaptureScript} from './aqua-glsl.js';
import {mountLens} from './status-optics.js';
import {statusScript} from './status-channel.js';
import {LOOKS,readLook} from '../../playscape/elements/elements.js';
import {mountChips} from './status-debris.js';
import {sampleLooseDebris} from '../../rupa/loose-debris.js';

it('includes only requested response layers',()=>{
  expect(()=>readLook({refraction:3},'x')).toThrow(/refraction/);
  expect(()=>readLook({debris:'lifted'},'x')).toThrow(/debris/);
  expect(statusScript({a:LOOKS.rise})).not.toContain('__aqHooked');
  expect(statusScript({a:LOOKS.kokusen})).not.toContain('__aqHooked');
  expect(statusScript({a:LOOKS.ward})).not.toContain('solveLooseDebris');
  expect(()=>Function(statusScript(LOOKS))).not.toThrow();
});
it('shares one capture with water and restores visibility on errors',()=>{
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(),win={};
  let target=null,fail=false;
  const renders=[];
  const renderer={getRenderTarget:()=>target,setRenderTarget:r=>target=r,
    getDrawingBufferSize:v=>v.set(400,200),render:()=>{
      renders.push(scene.children.map(o=>o.visible));
      if(fail)throw Error('interrupted');
    }};
  const attach=Function('THREE','renderer','scene','window',sceneCaptureScript());
  attach(T,renderer,scene,win);
  const shared=win.__aqShared,first=renderer.render;
  attach(T,renderer,scene,win);expect(renderer.render).toBe(first);
  const lens=mountLens(T,scene,shared,null,1);
  renderer.render(scene,cam);expect(renders).toHaveLength(1);
  const water=new T.Mesh();shared.meshes.push(water);scene.add(water);
  lens.draw([0,0,0],.5,1,true);
  renderer.render(scene,cam);
  expect(renders.slice(1)).toEqual([[false,false],[true,true]]);
  fail=true;expect(()=>renderer.render(scene,cam)).toThrow('interrupted');
  expect(target).toBeNull();
  expect(scene.children.every(m=>m.visible)).toBe(true);
  lens.dispose();expect(shared.meshes).toEqual([water]);
});
it('reuses one mesh and releases instanced debris when a look ends',()=>{
  const scene=new T.Scene();
  const track={start:0,seconds:1,radius:.1,hz:60,samples:[3,4,5,0]};
  const chips=mountChips(T,scene,[track],sampleLooseDebris,'steel',[1,1,1]);
  chips.draw(.2,1,true);
  const m=scene.children[0],matrix=new T.Matrix4();
  m.getMatrixAt(0,matrix);
  expect(matrix.elements.slice(12,15)).toEqual([3,4,5]);
  chips.draw(1.3,1,true);expect(m.visible).toBe(false);
  chips.dispose();expect(scene.children).toHaveLength(0);
});
