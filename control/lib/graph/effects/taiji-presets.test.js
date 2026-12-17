import {it,expect} from 'vitest';
import * as THREE from '../../../public/vendor/three/three.module.min.js';
import {taijiPresets,taijiStamp} from './taiji-presets.js';
import {readWorldTaiji,makeWorldTaiji} from './world-taiji.js';
import {worldTaijiScript} from '../scene/channels/world-taiji.js';
import {taijiViewer} from '../scene/taiji-viewer.js';

const base={id:'trial',at:[0,0,0],seed:27};
const read=opts=>readWorldTaiji([{...base,...opts}])[0];
it.each(Object.keys(taijiPresets))('renders %s from the saved entry in both viewers',preset=>{
  const spec=[{...base,preset}];
  const field=read({preset});
  const {pixels}=taijiStamp(field.appearance);
  expect(pixels.length).toBe(64*64*4);
  expect(pixels.some((a,i)=>i%4===3 && a>0)).toBe(true);
  const scene=new THREE.Scene();
  const step=new Function('THREE','scene','window',worldTaijiScript(spec)+'return stepWorldTaiji;')(THREE,scene,{});
  step(1,{});
  expect(scene.children[0].material.map.image.data).toEqual(pixels);
  expect(taijiViewer(spec).report.tracers).toBe(field.dust+field.leaves);
  expect(spec).toEqual([{...base,preset}]);
});
it('changes appearance without changing motion and honours zero overrides',()=>{
  const a=read({preset:'rising-embers',lift:0});
  const b=read({preset:'rising-embers',lift:0,appearance:{opacity:0,angle:90}});
  expect(b.appearance.opacity).toBe(0);
  expect(b.appearance.color).toBe(a.appearance.color);
  expect(b.lift).toBe(0);
  function sample(f){
    const dst=new Float32Array(f.dust*3);
    makeWorldTaiji(f).write(1,null,dst);
    return dst;
  }
  expect(sample(a)).toEqual(sample(b));
  expect(taijiStamp(a.appearance).pixels).not.toEqual(taijiStamp(b.appearance).pixels);
  expect(read({}).appearance).toBeUndefined();
});
it('rejects invalid controls before either export',()=>{
  for(const appearance of [null,[],{color:'red'},{glow:2},{shape:'box'},{size:0},{angle:NaN},{streak:9},{tapper:1}])
    expect(()=>read({appearance})).toThrow(/appearance/);
  expect(()=>read({preset:'constructor'})).toThrow(/preset/);
});
