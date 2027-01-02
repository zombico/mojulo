// Local handler latency, including receipt validation and all continuations.
// No transport, host inference or new model execution during the timed reads.
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs';
const home=await mkdtemp(join(tmpdir(),'review-cost-'));
try{
  Object.assign(process.env,{MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:join(home,'art')});
  await registerMojuloLoader();
  const {modelWork}=await import('../../../control/lib/machine/model-work.mjs');
  const call=work=>modelWork({work});
  console.log('outputs,limit,selected,review_ms,impact_ms,difference_ms');
  for(const n of [1,3,12,31]){
    const observe=Array.from({length:n},(_,i)=>'x'+i);
    const initial=Object.fromEntries(observe.map(k=>[k,0]));
    initial.rate=1;
    const next=Object.fromEntries(observe.map((k,i)=>[k,i%3?k:'rate']));
    const {from:base}=await call({start:{model:{initial,next,steps:10,every:10}},observe});
    const {from}=await call({from:base,set:{rate:2}});
    for(const bytes of [4096,512]){
      const {selected}=await call({from,ask:{need:'review',bytes,quote:true}});
      const names=['review','impact','difference'];
      const times=names.map(()=>[]);
      for(let round=0;round<36;round++){
        for(let slot=0;slot<3;slot++){
          const i=(round+slot)%3;
          const start=performance.now();
          let offset=0;
          do{
            const page=await call({from,ask:{need:names[i],bytes,offset}});
            offset=page.nextOffset;
          }while(offset);
          if(round>=5)times[i].push(performance.now()-start);
        }
      }
      console.log([n,bytes,selected,...times.map(list=>list.sort((a,b)=>a-b)[15].toFixed(3))].join(','));
    }
  }
}finally{
  await rm(home,{recursive:true,force:true});
}
