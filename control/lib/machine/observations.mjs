// Host-side, per caller and immutable installation. Only the trusted local
// executor can seed a row. Never accept an agent's claimed result as evidence.
import {isDeepStrictEqual as equal} from 'node:util';

export function observationBook(execute){
  const rows=new Map();
  async function measure(tool,args){
    const q=structuredClone(args);
    if(tool==='run_experiment_sweep'&&q.play?.flight?.targets&&q.play.trials?.length){
      const r=await execute(tool,structuredClone(q));
      if(!r.ok||r.saved!==false||r.trials.length!==q.play.trials.length||
          !r.trials.every(t=>Number.isFinite(t.seconds)&&Number.isInteger(t.reached)))throw Error('Missing gate observations.');
      rows.set(tool,{q,results:r.trials.map(({craft,end,reached,of,seconds})=>({craft,end,reached,of,seconds}))});
    }else if(tool==='design_game'&&q.journey?.checkpoint){
      const r=await execute(tool,structuredClone(q));
      if(!r.ok||!r.inherited||!r.state||q.journey.checkpoint.identity!==r.identity)throw Error('Missing journey observation.');
      rows.set(tool,{q,results:structuredClone({opening:r.inherited,after:r.state})});
    }else throw Error('Unsupported observation.');
  }
  function recall(tool,q){
    const row=rows.get(tool);
    if(!row)return null;
    if(equal(row.q,q))return {basis:'Measured previously on this installation with the exact request.',results:structuredClone(row.results)};
    // A gate trial can refer only to earlier trials. Reuse the matching prefix,
    // never a changed trial or replay after a divergence. No season shortcut.
    if(tool!=='run_experiment_sweep'||!Array.isArray(q?.play?.trials)||!q.play.trials.length)return null;
    const earlier=structuredClone(row.q),later=structuredClone(q);
    const a=earlier.play.trials,b=later.play.trials;
    delete earlier.play.trials;delete later.play.trials;
    if(!equal(earlier,later))return null;
    let i=0;
    while(i<Math.min(a.length,b.length)&&equal(a[i],b[i]))i++;
    return i?{basis:'Earlier measurement of the matching prefix only. Run the full new request to create replay inputs.',
      unchanged:i,results:structuredClone(row.results.slice(0,i))}:null;
  }
  return {measure,recall};
}
