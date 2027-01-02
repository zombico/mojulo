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
  if(!request||typeof request!=='object'||Array.isArray(request)||
    Object.keys(request).some(k=>k!=='topic'&&k!=='intent')||Object.keys(request).length>1)
    throw Error('Use dependencies alone with {}, {intent} or {topic}.');
  const visible=publicFaculties(context);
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
      topic=>explainDependencies({topic},context));
  }
  const {topic}=request;
  if(topic===undefined)return {topics:Object.keys(topics).filter(k=>route(topics[k])),
    use:'Use forward_context with dependencies:{topic}. For other tasks use manual:{query}. No operations run.'};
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
