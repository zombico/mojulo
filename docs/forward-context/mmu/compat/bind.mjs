// The caller declares required semantics. Legacy sessions remain available unchanged.
import {spec} from './world.mjs';
import {session} from '../mmu.mjs';
export function bind(world,provider,request){
 if(!request||request.version!==spec.version||request.version!==provider.version)
   throw Error('incompatible observation version');
 if(provider.tickMs!==spec.tickMs)throw Error('incompatible clock');
 if(!Array.isArray(request.needs))throw Error('declare requirements');
 const offered=new Set([...provider.scope,...provider.optional]);
 for(const feature of request.needs)if(!offered.has(feature))throw Error('missing '+feature);
 // New budget profile only. Quantize before JSON charging, never simulation state.
 if(request.encoding!=='depth-nm/1')throw Error('unknown encoding');
 const view={
  sample(x,z){
    const row=world.sample(x,z);
    return row?{...row,depth:Math.round(row.depth*1e9)/1e9}:null;
  },
  state:()=>world.state(),apply:ops=>world.apply(ops)
 };
 return session(view,request.mode,request.budget);
}
