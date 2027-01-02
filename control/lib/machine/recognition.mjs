// Only currently recorded observations count. An unrecorded step cannot prove
// a trend and a transparent margin cannot prove an occluded mark.
import {record} from './difference.mjs';

const series=['rising','falling','flat','settling','reversing'];
const layers=['hidden','partial','exposed'];
const keys=owner=>owner==='run_experiment_sweep'?series:layers;

function trend(trace,name){
  let up=false,down=false,last=trace[0]?.state[name],same=false;
  if(trace.length<2||!Number.isFinite(last))return;
  for(let i=1;i<trace.length;i++){
    const value=trace[i].state[name];
    if(!Number.isFinite(value))return;
    if(value>last)up=true;
    if(value<last)down=true;
    same=value===last;
    last=value;
  }
  if(up&&down)return 'reversing';
  if(!up&&!down)return 'flat';
  if(same)return 'settling';
  return up?'rising':'falling';
}

function observations(result){
  const {observe,measured,recipe,report}=result;
  if(recipe.journey)return;
  const facts=Object.fromEntries((observe?series:layers).map(k=>[k,[]]));
  if(observe){
    for(const name of observe){
      const key=trend(measured.trace,name);
      if(key)facts[key].push(name);
    }
  }else{
    for(const {id,covered,visible} of report.parts){
      if(!(covered>0)||!(visible>=0&&visible<=covered))continue;
      facts[visible===0?'hidden':visible===covered?'exposed':'partial'].push('visible.'+id);
    }
  }
  if(Object.values(facts).some(names=>names.length))return facts;
}

export function behavior(result){
  const facts=observations(result);
  if(facts)return Object.fromEntries(Object.entries(facts).map(([k,names])=>[k,names.length]));
}

// The word tokenizer cannot produce '@' or '='. Presence and exact counts
// therefore compose with the same posting lists without colliding with names.
const term=(key,value)=>'@'+key+(value===true?'':'='+value);
export function behaviorTerms(counts){
  return Object.entries(counts??{}).flatMap(([key,n])=>n?[term(key,true),term(key,n)]:[term(key,0)]);
}

export function behaviorQuery(owner,query){
  const allowed=keys(owner);
  if(!record(query)||!Object.keys(query).length||Object.entries(query).some(([k,v])=>
    !allowed.includes(k)||!(typeof v==='boolean'||(Number.isSafeInteger(v)&&v>=0))))
    throw Error('Use work:{find:{...}} with measured properties only. '+allowed.join(', ')+'. True means present, false absent, integers exact counts.');
  return allowed.filter(k=>Object.hasOwn(query,k)).map(k=>term(k,query[k]===false?0:query[k]));
}

// Keep the normal controls, protection notice and reference. Only the
// verified hit may disclose named observations. Full receipts remain
// available by reference, including the preceding edit and asset paths.
export function recognitionView({result,watch},inspection,counts,query){
  const {path,url,recipeFile,recover,evidence,layers:ids,...current}=inspection;
  const facts=observations(result);
  const matched=Object.fromEntries(Object.entries(facts).filter(([k])=>Object.hasOwn(query,k)));
  // Recent exceptions can concern a completely different measurement. Leave
  // their details on the full receipt. Preserve the selection and consent rule.
  if(watch?.book&&current.savedWatch){
    const {spent,...selection}=current.savedWatch;
    current.savedWatch={...selection,spentCount:spent?.length??0};
  }
  current.measured=counts;
  current.matched=matched;
  const {observe,measured,report}=result;
  if(observe){
    const end=measured.trace.at(-1).state;
    const final=Object.fromEntries(observe.map(name=>[name,end[name]]));
    return {...current,final};
  }
  const values=Object.fromEntries(report.parts.map(p=>['visible.'+p.id,p.visible]));
  return {...current,values,lastMoved:evidence?.layer,
    recover:'Preview with work:{from,preview:{move:{layer,by}}}. Reopen with work:{from} for files and details.'};
}

export function choice(card,terms){
  const measured={};
  for(const item of terms){
    const [key,n]=item.slice(1).split('=');
    if(n!==undefined&&keys(card.kind==='simulation'?'run_experiment_sweep':'design_game').includes(key))
      measured[key]=Number(n);
  }
  return {kind:card.kind,title:card.title,measured,last:card.last};
}
