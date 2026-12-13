import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.core.min.js';
import {BOLT_SHAPE,kokusenBolts,LOOKS,readLook} from '../../playscape/elements/elements.js';
import {statusScript} from './status-channel.js';
import {mountBlackFlash} from './black-flash.js';

it('selects the absorbing contour for kokusen and custom dark currents only',()=>{
  expect(LOOKS.kokusen.bolts.flash).toBe(true);
  expect(readLook({bolts:{flash:true}},'x').bolts.flash).toBe(true);
  expect(()=>readLook({bolts:{flash:0}},'x')).toThrow(/flash/);
  expect(statusScript({shock:LOOKS.shock})).not.toContain('mountBlackFlash');
  const mixed=statusScript(LOOKS);
  expect(mixed).toContain('mountBlackFlash');
  expect(()=>Function(mixed)).not.toThrow();
});
for(const reduced of [false,true])it('retains joined, bounded, rewindable currents with reduced motion '+reduced,()=>{
  const scene=new T.Scene(),cam=new T.PerspectiveCamera();
  cam.position.set(2,-4,2);
  const fx=mountBlackFlash(T,scene,cam,kokusenBolts,BOLT_SHAPE,[1,.12,.15],.02,13,reduced);
  const [a,b]=scene.children,g=a.geometry;
  expect(g).toBe(b.geometry);
  expect(a.material.blending).toBe(T.AdditiveBlending);
  expect(b.material.blending).toBe(T.NormalBlending);
  const frame=t=>{
    fx.draw([0,0,0],t,1,true);
    const indices=g.index.array.slice(0,g.drawRange.count);
    expect(indices.length).toBeGreaterThan(0);
    expect(Math.max(...indices)).toBeLessThan(g.attributes.position.count);
    const p=g.attributes.position.array.slice(0,3*(Math.max(...indices)+1));
    expect(p.every(Number.isFinite)).toBe(true);
    return p;
  };
  const first=frame(.17);
  expect(frame(.91).length===first.length&&frame(.91).every((x,i)=>x===first[i])).toBe(reduced);
  expect(frame(.17)).toEqual(first);
  fx.draw([0,0,0],1,0,false);expect(g.drawRange.count).toBe(0);
  fx.dispose();expect(scene.children).toHaveLength(0);
});
