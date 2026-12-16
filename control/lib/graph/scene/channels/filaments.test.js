import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import {LOOKS,readLook,wavePoints,FILAMENTS} from '../../playscape/elements/elements.js';
import {beadsFor,resolveSpriteSfxLayers} from '../../game/glyph-sfx-sprites.js';
import {mountFilaments} from './filaments.js';
import {spriteSfxChannelScript} from './sprite-sfx.js';
import {statusScript} from './status-channel.js';

const foot=[0,0,0];
const cam=new T.PerspectiveCamera();
cam.position.set(1,-5,2);
it('emits the mesh only for participating looks and supports custom layers',()=>{
  expect(statusScript({fire:LOOKS.fire})).not.toContain('mountFilaments');
  expect(readLook({filaments:'hit'},'x').filaments).toBe('hit');
  expect(()=>readLook({filaments:'unknown'},'x')).toThrow(/filaments/);
  expect(new Set(Object.values(LOOKS).map(x=>x.filaments).filter(Boolean))).toEqual(new Set(FILAMENTS));
});
for(const [name,L] of Object.entries(LOOKS).filter(([,l])=>l.filaments)){
  it(name+' has finite bounded geometry, scrubs and releases buffers',()=>{
    const scene=new T.Scene(),w=L.motes[0];
    const fx=mountFilaments(T,scene,cam,L.filaments,L.color);
    const mesh=scene.children[0],g=mesh.geometry;
    const frame=t=>{
      const light=fx.draw(foot,t,1,true,w?wavePoints(w,foot,t):[],{trail:w?.trail,cycle:w?.cycle,r:L.shield?.r});
      expect(Number.isFinite(light)).toBe(true);
      const indices=g.index.array.slice(0,g.drawRange.count);
      expect(indices.length).toBeLessThanOrEqual(g.index.count);
      if(!indices.length)return [];
      const n=1+Math.max(...indices);
      expect(n).toBeLessThanOrEqual(g.attributes.position.count);
      const points=g.attributes.position.array.slice(0,3*n);
      expect(points.every(Number.isFinite)).toBe(true);
      return points;
    };
    const a=frame(.19);
    expect(a.length).toBeGreaterThan(0);
    frame(0);frame(1.3);frame(6.2);
    expect(frame(.19)).toEqual(a);
    fx.draw(foot,0,0,false);
    expect(mesh.visible).toBe(false);
    expect(g.drawRange.count).toBe(0);
    fx.dispose();
    expect(scene.children).toHaveLength(0);
  });
}
it('gathers inward and resolves the previously deferred golden aura',()=>{
  const radius=t=>Math.hypot(...beadsFor('accumulate',foot,t)[0].p.slice(0,2));
  expect(radius(1)).toBeGreaterThan(radius(4));
  expect(resolveSpriteSfxLayers([{verb:'ssj-aura',at:foot}])).toHaveLength(1);
});
it('runs the emitted game channel with reduced motion and hides rolled-out effects',()=>{
  const layers=resolveSpriteSfxLayers(FILAMENTS.map(verb=>({verb,at:foot})));
  const source=spriteSfxChannelScript(layers,{rollItems:true});
  const win={matchMedia:()=>({matches:true})},scene=new T.Scene();
  const ctx={beginPath(){},arc(){},fill(){},createRadialGradient(){return {addColorStop(){}}}};
  const doc={createElement:()=>({getContext:()=>ctx})};
  const step=Function('THREE','scene','camera','window','document','let stepSpriteSfx;'+source+';return stepSpriteSfx')(T,scene,cam,win,doc);
  step(80);
  const data=()=>scene.children.filter(o=>o.isMesh).map(o=>o.geometry.attributes.position.array.slice());
  const first=data();
  expect(first.length).toBe(layers.length);
  step(850);expect(data()).toEqual(first);
  win.__mojSfxOff([foot]);step(900);
  expect(scene.children.every(o=>!o.visible)).toBe(true);
});
