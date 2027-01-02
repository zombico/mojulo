// A single controlled difference, evaluated by the same owners as seek.
// Keep no trial receipts. Only a unique project and intervention can be used.
import {only,planDifference} from './difference.mjs';
import {recognitionView} from './recognition.mjs';

function pair(v,test){
  return Array.isArray(v)&&v.length===2&&test(v[0])&&test(v[1]);
}

function* changes(query,ops,outcomes){
  if(query.set){
    const [before,after]=query.set;
    for(const [key,value] of Object.entries(ops.set?.accepts.oneOf??{}))
      if(value===before)yield {set:{[key]:after}};
  }else if(ops.move){
    const {layers,absoluteLimit}=ops.move.accepts;
    for(const {id,offset} of layers){
      if(outcomes.values['visible.'+id]>0&&offset.every((x,i)=>Math.abs(x+query.move[i])<=absoluteLimit))
        yield {move:{layer:id,by:query.move}};
    }
  }
}

export async function identify(owner,query,list,open,inspect,trials){
  const sim=owner==='run_experiment_sweep';
  const operation=sim?'set':'move';
  if(!only(query,[operation,'effect'])||!pair(query.effect,sim?Number.isFinite:n=>Number.isSafeInteger(n)&&n>=0)||
    query.effect[0]===query.effect[1]||!pair(query[operation],sim?Number.isFinite:Number.isSafeInteger)||
    (sim?query.set[0]===query.set[1]:!query.move.some(Boolean)))
    throw Error('Use work:{find:{'+operation+':['+(sim?'OLD,NEW':'DX,DY')+'],effect:[BEFORE,AFTER]}} with a change and a distinct result.');
  const rows=list(sim?'simulation':'painting');
  const incomplete={saved:false,status:'incomplete',next:'Unable to test all candidates within limits. Ask for the original reference.'};
  if(rows.length>8)return incomplete;
  const [before,after]=query.effect;
  let tested=0,pixels=0,matches=0,witnesses=0,hit;
  for(const row of rows){
    const source=await open(row);
    const {ops,outcomes}=await trials(source);
    const targets=Object.keys(outcomes.values).filter(k=>outcomes.values[k]===before);
    if(!targets.length)continue;
    let found=false;
    for(const change of changes(query,ops,outcomes)){
      const {report,recipe}=source.result;
      if(tested>=32||(!sim&&(pixels+=report.w*report.h)>4_194_304))return incomplete;
      const plan=planDifference(recipe,ops,change);
      const result=await outcomes.evaluate(plan,change);
      if(!result)return incomplete;
      tested++;
      for(const name of targets){
        if((!sim&&name==='visible.'+change.move.layer)||result.values[name]!==after)continue;
        found=true;
        if(++witnesses===1)hit={source,change,effect:{name,before,after,firstStep:result.evidence.firstChanges?.[name]}};
      }
    }
    if(found)matches++;
  }
  const read={saved:false,candidates:rows.length,tested,matches,witnesses};
  if(!matches)return {...read,status:'no match',next:'No current work showed that effect. Ask for another clue or reference.'};
  if(witnesses>1)return {...read,status:'ambiguous',next:'Several projects or changes fit. Ask for another clue or reference.'};
  const {source,change,effect}=hit;
  const {measured,matched,layerBoundsXYWH,recover,...view}=recognitionView(source,inspect(source),undefined,{});
  const edit=sim?'set:{NAME:VALUE}':'move:{layer:ID,by:[dx,dy]}';
  return {...read,...view,status:'found',intervention:change,effect,
    next:'Trial only. Preview a conflict with work:{from,preview:{'+edit+'}}. To save a permitted edit use work:{from,'+edit+'} directly. No save flag.'};
}
