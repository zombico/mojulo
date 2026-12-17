import {nodes,links,routes,planBiology} from './biology.js';
const presets = new Map(routes.map(r=>[r.title.toLowerCase().replaceAll(' ','-'),r]));
export function biologyCatalog(){
 return {
  tool:'run_experiment_sweep',
  example:{design:{lab:'biology',route:'journey-of-a-breath',preview:true}},
  publish:'Remove preview to publish. Or pass question, minutes and connected steps instead of route.',
  lesson:'Optional lesson:{className,objective,band}. The band adjusts print layout. Shared study text is secondary level.',
  routes:[...presets].map(([route,{question,steps,minutes}])=>({route,question,steps,minutes})),
  studies:Object.entries(nodes).map(([id,{name,type}])=>({id,name,type,
   next:Object.keys(nodes).filter(to=>Object.hasOwn(links,id+'-'+to))})),
 };
}
export function biologyDesign(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||input.lab!=='biology')throw Error('Expected a biology design.');
 for(const k of Object.keys(input))if(!['lab','route','question','minutes','steps','preview','lesson'].includes(k))
  throw Error('Unsupported biology field: '+k);
 if(input.preview!==undefined&&typeof input.preview!=='boolean')throw Error('Use a boolean preview.');
 const {route,steps,question,lesson}=input;
 if(lesson!==undefined){
  if(!lesson||typeof lesson!=='object'||Array.isArray(lesson)||Object.keys(lesson).some(k=>!['className','band','objective','minutes'].includes(k)))throw Error('Invalid lesson settings.');
  for(const field of ['objective','className'])if(field in lesson){
   const text=lesson[field];
   if(typeof text!=='string'||!text.trim()||text.length>240||/[\r\n]/.test(text))throw Error('Use a single line of 1–240 characters for '+field);
  }
  if('band' in lesson&&!['lower_primary','upper_primary','middle','secondary','undergrad','professional'].includes(lesson.band))throw Error('Unknown learner band.');
  if('minutes' in lesson&&'minutes' in input)throw Error('Pass minutes once.');
 }
 const minutes=input.minutes===undefined?lesson?.minutes:input.minutes;
 if(route===undefined&&steps===undefined&&minutes===undefined&&question===undefined&&lesson===undefined)return {catalog:biologyCatalog()};
 const base=presets.get(route);
 if(route!==undefined&&!base)throw Error('Choose a biology route from '+[...presets.keys()].join(', '));
 if(base&&steps!==undefined)throw Error('Use route or steps, not both.');
 const plan=planBiology({question:question===undefined?base?.question:question,minutes:minutes===undefined?base?.minutes:minutes,steps:base?.steps??steps});
 if(lesson){
  const {minutes:unused,...presentation}=lesson;
  plan.lesson=presentation;
 }
 const recipe={...(plan.lesson?{lesson:plan.lesson}:{}),lab:'biology',question:plan.question,minutes:plan.minutes,steps:plan.steps};
 return {recipe,plan:{...plan,stops:plan.stops.map(stop=>{
  const {name,type,scale,prompt,limit}=nodes[stop.id];
  return {...stop,name,type,scale,prompt,limit};
 })}};
}
