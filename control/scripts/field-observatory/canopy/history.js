import {foliageState} from '../../../lib/graph/vegetation/foliage-state.js';
import {sites,keys} from './oak.js';
import {experiment,duration} from './air.js';

const layout={tree:'observatory:oak:41:v2',keys,width:14};
export function historyTrial(mode,spin,saved){
  const prior=foliageState(layout,saved?.foliage);
  const debris=saved?.debris??[];
  const run=experiment(sites,mode,spin,keys.map(prior.mask));
  const index=new Map(keys.map((key,i)=>[key,i]));
  const floor=debris.map(([key,slot,x,y,angle,size])=>{
    if(!index.has(key)||!Number.isInteger(slot)||slot<0||slot>=14||
      !(prior.mask(key)&(1<<slot))||![x,y,angle,size].every(Number.isFinite))throw Error('Invalid debris');
    return [x,y,0,angle,0,size,index.get(key)*14+slot,0];
  });
  const ids=new Set(floor.map(p=>p[6]));
  if(ids.size!==floor.length||keys.some((key,i)=>{
    let bits=0;
    for(let j=0;j<14;j++)if(ids.has(14*i+j))bits|=1<<j;
    return bits!==prior.mask(key);
  }))throw Error('Incomplete debris');
  function sample(t){
    const frame=run.sample(t);
    return {...frame,loose:floor.concat(frame.loose)};
  }
  // Starting another event settles only the releases already seen.
  function commit(t){
    const next=foliageState(layout,prior.snapshot()),landed=debris.slice();
    for(const d of run.drops){
      if(d.start>t)break;
      const key=keys[d.i],[x,y,,angle,,size]=d.path.at(-1);
      if(!next.detach(key,d.j))throw Error('Duplicate release');
      landed.push([key,d.j,x,y,angle,size]);
    }
    return {foliage:next.snapshot(),debris:landed};
  }
  function save(clock){
    return JSON.stringify({mode,spin,clock,base:commit(0)});
  }
  return {sample,commit,save};
}
export function restore(text){
  const {mode,spin,clock,base}=JSON.parse(text);
  if(!['gust','burst','spiral'].includes(mode)||![1,-1].includes(spin)||
     !Number.isFinite(clock)||clock<0||clock>duration||!base?.foliage)throw Error('Invalid replay');
  return {mode,spin,clock,trial:historyTrial(mode,spin,base)};
}
