import {test} from 'node:test';
import assert from 'node:assert/strict';
import motion from './bend.json' with {type:'json'};
import bed from './catchment.json' with {type:'json'};
import {localWaterPlan} from '../../lib/graph/scene/local-water.js';
import {waterField,stepWater,impactProfiles} from '../../lib/graph/rupa/water-field.js';
import {surface} from '../../lib/graph/rupa/water-impact.js';

// Reactive seed 41. The old flat fill left several metres of dry riverbed
// below the cut plane at y=23.5. Exercise the exported heights and path.
test('Bend stays wet from upstream to the pool before and after a minute of rain',()=>{
  const plan=localWaterPlan({nx:233,ny:246,x0:-39.5,y0:-25.5,dx:.5,dressing:{motion}},{});
  const heights=Array.from({length:plan.nx*plan.ny},(_,k)=>{
    const i=(plan.west-bed.west)/bed.cell+k%plan.nx;
    const j=(bed.north-plan.north)/bed.cell+Math.floor(k/plan.nx);
    return bed.low+bed.samples[j*80+i]*(bed.high-bed.low)/65535;
  });
  const s=waterField(plan,heights,impactProfiles(plan.cell));
  assert.ok(s.inlets.length>1);
  for(let i=0;i<=1200;i++){
    if(i%20===0){
      for(let j=0;j<plan.ny-1;j++){
        const [x,z]=plan.river.rows[j];
        const point=surface(s,x,plan.north-j*plan.cell);
        assert.ok(point.depth>.1,'dry river at row '+j+' step '+i);
        if(j===0)assert.ok(Math.abs(point.z-z)<.02);
      }
    }
    if(i<1200)stepWater(s,{rate:plan.rate,rain:true});
  }
  assert.ok(s.input>60*(plan.rate+.003*plan.nx*plan.ny*plan.cell**2));
  assert.ok(s.out>0);
  assert.ok(Math.abs(s.initial+s.input-s.stored-s.out)<1e-6);
});
