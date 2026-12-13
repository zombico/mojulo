import {it,expect} from 'vitest';
import * as T from '../../../../../public/vendor/three/three.core.min.js';
import {mountCuts,slashGeometry,slashSurface} from './slash-light.js';
import {SLASH_LOOK,blastLook,BLAST_LOOK} from '../../../gameworld/feel/round-look.js';
import {controllableChannelScript} from './index.js';
import {saberRule} from '../../../gameworld/feel/saber.js';

it('keeps the moving tip and the root on the authored arc',()=>{
  for(const arc of Object.values(SLASH_LOOK.arcs)){
    const g=slashGeometry(T,arc,2,.6,SLASH_LOOK.crescent),p=g.attributes.position;
    expect(Math.max(...g.index.array)).toBeLessThan(p.count);
    for(let i=0;i<p.count;i+=2){
      expect(Math.hypot(p.getX(i+1),p.getY(i+1))).toBeCloseTo(2);
      expect(Math.hypot(p.getX(i),p.getY(i))).toBeLessThanOrEqual(2.00001);
    }
    g.dispose();
  }
});
it('emits valid saber code and preserves framebuffer alpha on all three surfaces',()=>{
  const s=controllableChannelScript([{id:'player',pilotable:true,rule:{type:'platform',...saberRule()},
    transform:{pos:[0,0,0],heading:0}}],null,{});
  expect(s).toContain('__cuts.draw(__world)');
  expect(()=>Function(s)).not.toThrow();
  for(const [trail,wave] of [[false,false],[true,false],[false,true]]){
    const m=slashSurface(T,blastLook(0xff2233,'impact',BLAST_LOOK),.16,trail,wave);
    expect(m.blendSrcAlpha).toBe(T.ZeroFactor);
    expect(m.blendDstAlpha).toBe(T.OneFactor);
    expect(m.depthWrite).toBe(false);
    m.dispose();
  }
});
it('draws only confirmed cuts, follows the target, rewinds and caps the batch',()=>{
  const scene=new T.Scene(),fx=mountCuts(T,scene);
  const tg={transform:{pos:[0,2,1]}},hit={target:'tg',t:.1,pos:[0,1,1],dir:[0,-1]};
  const world={byId:{tg},time:.22,clashes:[hit]};
  fx.draw(world);expect(scene.children).toHaveLength(0);
  hit.cut={swing:'left',size:1,offset:[0,-1,0]};
  fx.draw(world);
  const m=scene.children[0],q=m.quaternion.clone();
  expect(m.position.toArray()).toEqual([0,1,1]);
  tg.transform.pos[0]=4;fx.draw(world);expect(m.position.x).toBe(4);
  world.time=.6;fx.draw(world);expect(m.visible).toBe(false);
  world.time=.22;world.clashes=Array(12).fill(hit);fx.draw(world);
  expect(m.quaternion.equals(q)).toBe(true);expect(scene.children).toHaveLength(8);
  fx.dispose();expect(scene.children).toHaveLength(0);
});
