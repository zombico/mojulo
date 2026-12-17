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
// id, family, anchor, element, tier, named presentation cues
const rows = [
 ['solar-invocation','summon','ground','light','ultimate','gather:wake.gather open:look.ring rise:look.column reveal:moment.radiance after:look.embers'],
 ['winter-gate','summon','ground','ice','ultimate','gather:look.converge open:look.ring rise:wake.twin reveal:moment.freeze after:look.snow'],
 ['wyrm-call','summon','ground','fire','ultimate','gather:wake.spiral open:look.ring rise:look.blaze reveal:explosion.blast after:look.embers'],
 ['azure-helix','attack','hand','arcane','major','cast:beam.braid'],
 ['forked-storm','attack','hand','thunder','major','cast:beam.lightning'],
 ['hunting-flame','attack','hand','fire','minor','cast:beam.fireball'],
 ['comet-swarm','attack','weapon','arcane','ultimate','cast:beam.itano'],
 ['tidal-strike','impact','contact','water','minor','contact:moment.splash after:look.wet'],
 ['forge-hit','impact','contact',null,'minor','contact:moment.sparks after:moment.smoke'],
 ['fault-break','impact','ground','earth','major','contact:explosion.blast after:moment.dust'],
 ['vacuum-collapse','impact','contact','dark','ultimate','gather:look.converge contact:explosion.implode after:moment.eclipse'],
 ['storm-step','movement','feet','wind','minor','start:moment.dust travel:wake.twin stop:moment.sparks'],
 ['jet-start','movement','engine',null,'major','start:moment.ignite travel:look.flare stop:moment.smoke'],
 ['petal-step','movement','feet','nature','minor','start:look.rise travel:wake.spiral stop:look.twinkle'],
 ['sun-ward','status','body','light','major','enter:moment.radiance sustain:look.ward exit:look.twinkle'],
 ['overcharge','status','body','thunder','major','enter:aura.burst sustain:look.shock exit:moment.sparks'],
 ['frost-lock','status','body','ice','minor','enter:moment.freeze sustain:look.frost exit:moment.smoke'],
 ['ascend','transform','body','light','ultimate','gather:wake.gather reveal:look.power-up sustain:look.glow'],
 ['shadow-arrival','transform','body','dark','major','gather:look.converge reveal:moment.eclipse after:moment.smoke'],
 ['portal','world','ground','arcane','major','open:look.ring sustain:look.spiral close:explosion.implode'],
 ['ash-fall','world','area','fire','minor','sustain:look.embers'],
 ['dust-devil','world','area','wind','minor','sustain:wake.spiral'],
 ['waypoint','signal','prop',null,'minor','sustain:look.glow confirm:look.twinkle'],
 ['treasure','signal','prop',null,'major','sustain:look.orbit confirm:moment.fireworks']
];
const freeze = x => { if(x && typeof x==='object'){ Object.values(x).forEach(freeze);Object.freeze(x) }return x };
export const OEM = freeze(Object.fromEntries(rows.map(([id,family,anchor,element,tier,cues])=>{
  const layers=cues.split(' ').map(word=>{
    const [cue,ref]=word.split(':'),[kind,name]=ref.split('.');
    if(!Object.hasOwn(sources[kind],name)) throw Error(word);
    return {cue,kind,name};
  });
  return [id,{id,family,anchor,element,tier,layers}];
})));
export function findEffects(filter={}){
  for(const key of Object.keys(filter)) if(!['family','anchor','element','tier','kind','cue'].includes(key)) throw Error('Unknown facet '+key);
  const {kind,cue,...facets}=filter;
  return Object.values(OEM).filter(r=>Object.entries(facets).every(([k,v])=>r[k]===v)
    &&r.layers.some(l=>(kind===undefined||kind===l.kind)&&(cue===undefined||cue===l.cue)));
}
export function hash(...path){
  let h=2166136261;
  for(const c of JSON.stringify(path))h=Math.imul(h^c.charCodeAt(0),16777619);
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;return h>>>0;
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
