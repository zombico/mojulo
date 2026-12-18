import { describe, expect, it } from 'vitest';
import { projection } from './sky-comparison.js';
import { normalizeRelativisticDress, planRelativisticWorld } from './world.js';

describe('straight sky reference and lensed probe',()=>{
  it('round trips pixel centers at the poles and equator',()=>{
    for(const tilt of [0,Math.PI/2,Math.PI]){
      const p=projection(512,333,.51,tilt);
      for(const [x,y] of [[0,0],[256,166],[511,332]]){
        const d=p.direction(x,y);
        const [u,v]=p.project(d);
        expect(u).toBeCloseTo((x+.5)/512,12);
        expect(v).toBeCloseTo((y+.5)/333,12);
        expect(p.inspect(x,y,[...d,0]).separation).toBeLessThan(.000002);
      }
    }
  });
  it('reports principal angles through longitude wrap and handles an undefined pole longitude',()=>{
    const p=projection(101,101,.5,Math.PI/2);
    expect(p.inspect(50,50,[0,0,1,0])).toMatchObject({lon:null,lat:90,point:null});
    expect(p.inspect(50,50,[0,0,1,0]).separation).toBeCloseTo(90,10);
    expect(p.inspect(50,50,[1,0,0,0])).toMatchObject({separation:180,point:null});
    expect(p.inspect(50,50,[1,-.001,0,0]).lon).toBeGreaterThan(359);
    expect(p.inspect(50,50,[1,.001,0,0]).lon).toBeLessThan(1);
    for(const tag of [1,2,3])expect(p.inspect(50,50,[0,0,0,tag])).not.toHaveProperty('separation');
  });
  it('keeps other light recipes opt-in and rejects disk or non-light comparisons',()=>{
    expect(normalizeRelativisticDress({},'light')).not.toHaveProperty('compareSky');
    expect(()=>normalizeRelativisticDress({compareSky:true},'orbit')).toThrow(/compareSky/);
    expect(()=>normalizeRelativisticDress({compareSky:'yes'},'light')).toThrow(/compareSky/);
    const model={system:'light',laws:[{law:'schwarzschild',mass:'10 M☉'},
      {law:'observer',distance:'30 Rs'},{law:'disk',inner:'3 Rs',outer:'12 Rs'}]};
    expect(()=>planRelativisticWorld({model,dress:{compareSky:true}})).toThrow(/disk law/);
  });
});
