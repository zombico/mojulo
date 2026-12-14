// Lower a brief into the existing scout or Film Studio order. No persistence here.
import { orderErrors } from '../film/order.js';
import { composeDrama } from '../film/dramaturgy.js';
import { direct } from './director.js';
import { streamOf } from '../city/plan/dice.js';

const names = ['classic','pursuit','discovery','architecture','product','confrontation','fight','action'];
const paces = { suspense:[.42,.81], explosive:[.18,.53], measured:[.32,.72] };
const styles = ['classic','espionage','heroic','kinetic'];
const arcs = ['escalation','suspense','explosive','heroic','comedy','sakuga'];
const kinds = 'intent anticipation commitment release transit interruption contact reveal reversal reaction consequence resolution'.split(' ');
const seed = {type:'integer',minimum:0,maximum:4294967295};
const people = {type:'array',items:{type:'string',minLength:1},uniqueItems:true,minItems:1};
const words = {anyOf:[{type:'string'},people]};
const moment = {type:'object',additionalProperties:false,required:['type'],properties:{
  id:{type:'string'},type:{enum:kinds},who:people,notes:{type:'string'},importance:{type:'number',minimum:0,maximum:1},
  opens:words,delays:words,resolves:words,withhold:{type:'boolean'}
}};
const coverage = {
  intent:{enum:names},subjects:{...people,maxItems:2},style:{enum:styles},pace:{enum:Object.keys(paces)},seed,
  duration:{type:'number',minimum:1,maximum:60},start:{type:'number',minimum:0},preview:{type:'boolean'},
  size:{type:'object',required:['width','height'],properties:{width:{type:'integer',minimum:1},height:{type:'integer',minimum:1}}},
};
export const sequenceFields = {
  arc:{enum:arcs},subjects:people,seed,duration:{type:'number',minimum:2},blocking:{type:'boolean'},
  performance:{enum:[true,false,'expressive','restrained']},impactFrames:{type:'boolean'},
  moments:{type:'array',items:moment,minItems:1,maxItems:128}
};
export const directionSchema = {
  type:'object', description:'Read-only. With subject.world_ref, scout coverage for subjects. With moments, preview a sequence and get editable live beats and a film order. See cinematography and dramaturgy.',
  oneOf:[{type:'object',properties:coverage,required:['subjects','intent'],additionalProperties:false},
    {type:'object',properties:sequenceFields,required:['moments'],additionalProperties:false}]
};
function check(obj, fields) {
  if(!obj || typeof obj!=='object' || Array.isArray(obj)) throw Error('direct expects an object');
  for(const [k,v] of Object.entries(obj)){
    if(!Object.hasOwn(fields,k)) throw Error('Unknown direction field '+k);
    const f=fields[k];
    if ((f.enum && !f.enum.includes(v)) || (f.type==='boolean' && typeof v!=='boolean') ||
        (f.type==='string' && (typeof v!=='string'||!v.trim())) ||
        (f.type==='array' && (!Array.isArray(v)||v.length<f.minItems||v.length>f.maxItems)) ||
        (f.type==='integer' && !Number.isInteger(v)) ||
        (f.minimum!=null && (!Number.isFinite(v)||v<f.minimum||v>f.maximum))) throw Error('Invalid direction '+k);
    if(f.uniqueItems && (new Set(v).size!==v.length || v.some(s=>typeof s!=='string'||!s.trim()))) throw Error('Expected distinct actor names');
  }
}
export function coverageBrief(spec) {
  check(spec,coverage);
  const {intent,subjects,style='classic',pace,seed,start=0,duration=6,preview=true,size}=spec;
  if(!intent || !subjects || seed===undefined) throw Error('Direction requires intent, subjects and seed');
  const pair=subjects.length===2;
  if(pair ? !['fight','confrontation'].includes(intent) : intent==='fight') throw Error('Use fight or confrontation for two subjects, fight requires two');
  const preset=pair?'fight':intent==='action'?'pursuit':intent;
  const rng=streamOf(seed,'direction',intent+'-'+style);
  const rhythm=pace || ({espionage:'suspense',kinetic:'explosive',heroic:'measured'})[style];
  const timing=rhythm ? paces[rhythm] : null;
  if(size!==undefined) {
    check(size,coverage.size.properties);
    if(!size.width || !size.height) throw Error('Size needs width and height');
  }
  const scout={preset,on:subjects[0],seed,start,seconds:duration,preview,
    ...(pair?{against:subjects[1]}:{}),
    ...(intent==='action'?{action:{poses:['anticipation','leap','landing'],style:style==='kinetic'?'kinetic':style==='heroic'?'heroic':'athletic'}}:{}),
    direction:{offset:(rng()-.5)*14,style, timing:timing?.map(t=>t+(rng()-.5)*.04) ?? null}};
  return {scout,...(size?{size}:{})};
}

export function sequenceBrief(spec) {
  check(spec,sequenceFields);
  const {moments,subjects=['hero'],...dramaturgy}=spec;
  if(!moments) throw Error('Direction requires moments');
  const events=moments.map((m,i)=>{
    check(m,moment.properties);
    if(!m.type) throw Error('Each moment needs a type');
    const {id='beat'+(i+1),who=subjects,notes=m.type,...detail}=m;
    return {id,who,notes,moment:detail};
  });
  const plan=composeDrama(dramaturgy,events);
  const cast=Object.fromEntries([...new Set(events.flatMap(e=>e.who))].map(k=>[k,{}]));
  const errors=orderErrors({cast,dramaturgy,events});
  if(errors.length) throw Error(errors.join("; "));
  const live=plan.beats.map((b,i)=>({id:b.id,at:b.at,who:events[i].who,cinematic:b.cinematic,beats:direct(b.cinematic,events[i].who)}));
  const exhibit=plan.beats.length===3 ? {explain:{topic:'pendulum',cutscene:true,directionSeed:plan.seed,
    cuts:plan.beats.slice(1).map(b=>b.at/plan.duration)}} : undefined;
  return {plan,live,film:{order:{cast,dramaturgy,events}},...(exhibit?{exhibit}:{})};
}
