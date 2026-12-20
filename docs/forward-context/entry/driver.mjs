import {readFileSync} from 'node:fs';
import {isDeepStrictEqual as same} from 'node:util';
import {resolve} from '../resolve19/resolve.mjs';
import {fresh} from '../mmu/compat/bridge.mjs';
import {simulator} from '../simulator.mjs';
import {mandala} from '../isa/mandala.mjs';
import {run,make,pilot,T} from '../mmu/irq/engine.mjs';
import {play} from '../start/terminal.mjs';
import {choose} from '../start/skill.mjs';
const load=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
const catalog=load('../isa/study18/Mojulo-Catalogue.json');
export const tasks=load('manifest.json');
export function open(provider){
 if(!['columns','mandala','readonly'].includes(provider))throw Error('Unknown provider');
 const full=provider==='mandala';
 const world=full?simulator(new URL('../Mandala.html',import.meta.url))():fresh();
 const ask=mandala(world,{lateral:full,readOnly:provider==='readonly'})();
 const description=ask({op:'DESCRIBE'});
 const plans=Object.fromEntries(Object.entries(tasks).map(([k,v])=>[k,resolve(catalog,description,v.needs)]));
 const d=description.value;
 if(!plans.rain.ok){
  const missing=['clock/1','edit/1'].filter(k=>!d.profiles.includes(k));
  if(missing.length)plans.rain.missing=missing;
 }
 if(plans.rain.ok&&(d.resource.maxTicks<T||!['directRain','covered'].every(x=>d.resource.fields['mandala/1'].includes(x))||d.resource.anchors.length<2))plans.rain={ok:false,error:'Incomplete shelter interface'};
 return {world,ask,description,plans,provider};
}
export function depth(m){
 const b=m.ask(m.plans.depth.bind);
 if(!b.ok)throw Error(b.error);
 const r=m.ask({op:'READ',address:[5,3],fields:['depthM']});
 if(!r.ok||r.revision!==b.revision||!Number.isFinite(r.value.depthM))throw Error('Unverified observation');
 return r;
}
export function state(m,calls=[],take=null){
 return {schema:'forward-context/1',provider:m.provider,goal:'rain',bind:m.plans.rain.bind,seed:pilot,calls,take};
}
export function inspect(m,s){
 if(!m.plans.rain.ok||!Array.isArray(s?.calls)||!same(s,state(m,s.calls,s.take)))throw Error('Session or provider mismatch');
 let i=0;
 const r=run(make(pilot),'irq',packet=>{
  if(i===s.calls.length)return undefined;
  const c=s.calls[i++];
  if(c.packet!==packet||!['S','F'].includes(c.response))throw Error('Invalid prior observation');
  return c.response;
 });
 if(!same(r.calls,s.calls))throw Error('History diverged');
 if(s.take!==null){
  const t=s.take;
  if(r.packet||!same(t.calls,r.calls)||t.hits!==r.hits||t.roof!==r.plan||t.trace!==r.trace||t.rain!==make(pilot).rain.slice(1).join('')||t.revision!==2*T||t.seed!==pilot||!same(t.profiles,s.bind.profiles))throw Error('Recording diverged');
 }
 return r;
}
export function advance(m,s,answer,auto=false){
 const before=inspect(m,s);
 if(!auto&&!['S','F'].includes(answer))throw Error('Invalid response');
 if(s.take||!before.packet)throw Error('No pending decision');
 let i=0;
 function decide(packet){
  if(i<s.calls.length)return s.calls[i++].response;
  if(auto)return choose(packet);
  if(i===s.calls.length){i++;return answer}
  return undefined;
 }
 const r=run(make(pilot),'irq',decide);
 if(r.packet)return state(m,r.calls);
 return replay(m,state(m,r.calls));
}
export function replay(m,s){
 const expected=inspect(m,s);
 if(expected.packet)throw Error('Unresolved interrupt');
 let i=0;
 const t=play(()=>s.calls[i++].response,pilot,false,false,{...m,bind:s.bind});
 if(s.take&&!same(t,s.take))throw Error('World replay mismatch');
 return state(m,t.calls,t);
}
