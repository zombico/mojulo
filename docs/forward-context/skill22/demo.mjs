import {trial,kinds} from './harness.mjs';
import {watch} from './4/operator.mjs';
for(const k of [...kinds,'noRescue']){
 const r=trial(watch,'D',k);
 console.log(k,r.answer,r.bytes+' bytes',r.log.filter(e=>e.op==='read').map(e=>[e.id,e.min,e.verified]));
}
