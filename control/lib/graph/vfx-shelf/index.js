// Presentation plans. The event owns time, targets, gameplay and damage.
import { BEAMS } from '../playscape/elements/beams.js';
import { MOMENTS } from '../playscape/elements/moments.js';
import { EXPLOSIONS } from '../playscape/elements/explosions.js';
import { AURAS } from '../playscape/elements/aura.js';
import { LOOKS } from '../playscape/elements/elements.js';
import { POWER_WAKES, readPowerWake } from '../effects/power-wake.js';
import { juiceFloor } from '../scene/juice-style.js';
import { styleBeam, styleExplosion } from '../scene/effect-style.js';
import { elementSound, ELEMENTS } from '../sfx-shelf/magic-sounds.js';

const sources = {beam: BEAMS, moment: MOMENTS, explosion: EXPLOSIONS,
  aura: AURAS, look: LOOKS, wake: Object.fromEntries(POWER_WAKES.map(k=>[k,readPowerWake(k)]))};
export const inventory = () => Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,Object.keys(v)]));
import { OEM, hash } from './score-data.js';
export { OEM, hash };
for (const {layers} of Object.values(OEM)) for (const {kind,name} of layers)
  if (!Object.hasOwn(sources[kind],name)) throw Error(kind + '.' + name);
export function findEffects(filter={}){
  for(const key of Object.keys(filter)) if(!['family','anchor','element','tier','kind','cue'].includes(key)) throw Error('Unknown facet '+key);
  const {kind,cue,...facets}=filter;
  return Object.values(OEM).filter(r=>Object.entries(facets).every(([k,v])=>r[k]===v)
    &&r.layers.some(l=>(kind===undefined||kind===l.kind)&&(cue===undefined||cue===l.cue)));
}
function key(v){return (typeof v==='string'&&v.length>0)||Number.isSafeInteger(v)}
export function resolveEffect(id,opts={}){
  const {world=0,actor=0,event=0,style={},replace={}}=opts;
  for(const k of Object.keys(opts))if(!['world','actor','event','style','replace'].includes(k))throw Error('Unknown option '+k);
  if(!Object.hasOwn(OEM,id)||![world,actor,event].every(key))throw Error('Expected recipe id and stable keys');
  const recipe=OEM[id],floor=juiceFloor(style);
  const identity=hash('oem-v1',world,actor,id),cast=hash(identity,event);
  const unit=label=>hash(cast,label)/4294967296;
  for(const cue of Object.keys(replace))if(!recipe.layers.some(l=>l.cue===cue))throw Error('Unknown cue '+cue);
  const layers=recipe.layers.map(({cue,kind,name})=>{
    if(Object.hasOwn(replace,cue)){
      if(!['look','moment','wake','aura'].includes(kind)||typeof replace[cue]!=='string'||!Object.hasOwn(sources[kind],replace[cue]))throw Error('Expected a compatible decorative replacement for '+cue);
      name=replace[cue];
    }
    const raw=structuredClone(sources[kind][name]);
    const spec=kind==='beam'?styleBeam(raw,identity,null,floor):kind==='explosion'?styleExplosion(raw,identity,floor):raw;
    return {cue,kind,name,spec,seed:hash(cast,cue,kind,name)};
  });
  const {element,tier}=recipe;
  if(element&&!Object.hasOwn(ELEMENTS,element))throw Error(element);
  const sound=element?{cast:elementSound(element,{phase:'cast',tier}),land:elementSound(element,{phase:'land',tier})}:null;
  return {...recipe,identity,cast,layers,sound,style:{look:floor.look,flavor:floor.flavor},
    accents:{phase:unit('phase')*2*Math.PI,brush:.84+.32*unit('brush'),flecks:hash(cast,'flecks'),stones:hash(cast,'stones')}};
}
