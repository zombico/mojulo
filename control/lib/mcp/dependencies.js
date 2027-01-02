// Task-sized explanations over the caller's visible fields. Facts come from
// the owning cards and schemas. The explanatory links are authored.
import { publicFaculties } from './operating-manual.js';

const topics={
  'flight.gates':['run_experiment_sweep','play.flight','flight-handling'],
  'flight.landing':['run_experiment_sweep','play.flight','flight-handling'],
  'journey.season':['design_game','journey','sword-journey'],
  'journey.controls':['design_game','journey','sword-journey']
};
function next(topic,when){
  const args={dependencies:{topic}};
  return {when,cli:"mojulo call forward_context --json '"+JSON.stringify(args)+"'",
    mcp:{tool:'forward_context',args}};
}
export async function explainDependencies(request,context){
  if(!request||typeof request!=='object'||Array.isArray(request))
    throw Error('Use dependencies alone with {}, {intent}, {topic} or {tool,field}.');
  const {carry,since,...query}=request;
  const keys=Object.keys(query);
  const single=keys.length===1&&['intent','topic'].includes(keys[0]);
  const pair=keys.length===2&&keys.includes('tool')&&keys.includes('field');
  if(keys.length&&!single&&!pair)
    throw Error('Use dependencies alone with {}, {intent}, {topic} or {tool,field}.');
  if((carry!==undefined&&carry!==true)||(since!==undefined&&
      (typeof since!=='string'||!/^[a-f0-9]{64}$/.test(since)))||
      (carry&&since)||(!keys.length&&(carry||since)))
    throw Error('Add carry:true to one lookup or since:ticket while holding the complete guidance.');
  const visible=publicFaculties(context);
  // The saved-work field is local to the operator. Exclude its notes from
  // both the direct lookup and the lexical fallback in other spaces.
  if(pair||Object.hasOwn(query,'intent')){
    const {localWorkAllowed}=await import('./relationships/index.js');
    if(!localWorkAllowed(context))for(const item of visible){
      if(!item.extra?.handoffs?.work)continue;
      const {work,...handoffs}=item.extra.handoffs;
      item.extra={...item.extra,handoffs};
    }
  }
  const answer=await resolve(query,context,visible);
  if(!carry&&!since)return answer;
  const {reviewGuidance}=await import('./relationships/review.js');
  return reviewGuidance(answer,visible,since);
}

async function resolve(request,context,visible){
  if(Object.hasOwn(request,'tool')){
    const {tool,field}=request;
    if([tool,field].some(k=>typeof k!=='string'||!k.trim()||k.length>160))
      throw Error('Use one tool and field name of up to 160 characters each.');
    const {handoffFor}=await import('./relevance.js');
    const entries=new Map(visible.map(t=>[t.face.name,t]));
    const owner=entries.get(tool);
    const link=handoffFor(owner,field,entries);
    if(!link)return {basis:'No published handoff here. Try a manual search. No operation run.',more:{tool:'forward_context',args:{manual:{}}}};
    const {note,schema}=link;
    return {tool,field,pack:owner.pack,basis:'Declared guidance only. Inspect the actual work. No operation run.',
      knowledge:note.knowledge,change:note.changes,limits:note.limits,keep:note.preserve,check:note.outcome,
      inherit:note.inherit,full:schema.guide,more:{tool:'forward_context',args:{manual:{tool,field}}}};
  }
  const find=name=>visible.find(t=>t.face.name===name);
  const vocab=find('get_game_vocab');
  function route([name,path,id]){
    const owner=find(name);
    const [parent,key]=path.split('.');
    const field=owner?.extra?.fields?.[parent];
    const schema=key?field?.properties?.[key]:field;
    if(!vocab?.face.inputSchema.properties?.id||!owner?.face.inputSchema.properties?.[parent]||
        schema?.guide?.tool!==vocab.face.name||schema.guide.args.id!==id)return null;
    return {owner,schema};
  }
  if(Object.hasOwn(request,'intent')){
    const {relatedWork}=await import('./relationships/index.js');
    const saved=relatedWork(request.intent,visible,context);
    if(saved)return saved;
    const {readingFor}=await import('./relevance.js');
    const {getRoutingCardCatalog}=await import('./routing-cards/loader.js');
    const available=Object.fromEntries(Object.entries(topics).filter(([,entry])=>route(entry)));
    return readingFor(request.intent,visible,getRoutingCardCatalog().values(),available,
      topic=>resolve({topic},context,visible));
  }
  const {topic}=request;
  if(topic===undefined)return {topics:Object.keys(topics).filter(k=>route(topics[k])),
    use:'Use dependencies:{topic}, {intent} or {tool,field} for one handoff. Add carry:true for a ticket. Use since:ticket only with the complete previous guidance. Omit both to recover. No operations run.'};
  if(typeof topic!=='string'||!Object.hasOwn(topics,topic)||!route(topics[topic]))
    throw Error('Dependency guide unavailable. Read dependencies:{} for available topics.');
  const [tool,field,id]=topics[topic];
  const {owner,schema}=route(topics[topic]);
  const notes=owner.extra.handoffs[field];
  const common={topic,tool,pack:owner.pack,field,
    full:{tool:vocab.face.name,pack:vocab.pack,args:{id}},basis:'Guidance only. No operation run.'};
  if(field==='play.flight'){
    const {flightCard}=await import('../graph/skyscape/flight-study.js');
    const c=flightCard();
    if(topic==='flight.landing')return {...common,depends:'Landing uses a separate scenario. A gate finish gives no runway evidence.',
      settings:c.runway,check:c.precision,example:c.landing.play.flight};
    return {topic,more:next('flight.landing','For runway or landing criteria only, use this shorter lookup. The full vocabulary also loads pursuit, formations and spacecraft.'),...common,depends:'Gate order, start and craft determine the trajectory. Replay reuses inputs from a lower trial index in the same call.',
      keep:notes.preserve,check:notes.outcome,units:c.units,options:c.options,
      craft:Object.fromEntries(Object.entries(c.defaults).map(([k,v])=>[k,v.craft.map(row=>row.name.toLowerCase())])),
      bounds:notes.limits,example:c.example,scope:c.limits};
  }
  const {journeyCard}=await import('../world/journey/contract.mjs');
  const c=journeyCard();
  if(topic==='journey.controls')return {...common,controls:c.controls,play:c.play,route:c.route,example:c.firstVisit};
  return {topic,more:next('journey.controls','For movement and rewards use this shorter lookup.'),
    ...common,depends:'The recording replays controller inputs against the exact world and rule identity. Season affects appearance only. Preserve the checkpoint even if the original recipe was saved earlier.',
    change:'Submit journey alone. Copy world and checkpoint. Set journey.season. The result includes the playable page and recipe.',
    choices:schema.properties.season.enum,keep:notes.preserve,check:notes.outcome,
    verify:'Use a separate request with journey.play as an array of key runs. Each next guard is world.spacing × 20 ticks from the previous duel. W advances, dot waits. Each hit changes HP.'};
}
