import {encounter} from './combat.js';
import {knightPose} from './knight.js';

// Guidance is a small optional projection of EgoCube, never an identity mutation.
// Explicit per-channel values (including zero) win over suggested ones.
export function compileEnsoul({guidance={},motion={},materials={}}={}){
 const defaults={tuck:.45,shieldLead:.4,reserve:.4,shieldWear:.45,gripPolish:.45,hemFade:.22};
 const sources={},values={};
 for(const [key,fallback] of Object.entries(defaults)){
   const local=['reserve','tuck','shieldLead'].includes(key)?motion:materials;
   const origin=Object.hasOwn(local,key)?'direct':Object.hasOwn(guidance,key)?'guidance':'default';
   const v=origin==='direct'?local[key]:origin==='guidance'?guidance[key]:fallback;
   if(!Number.isFinite(v)||v<0||v>1)throw RangeError('Expected '+key+' in [0,1]');
   values[key]=v;sources[key]=origin;
 }
 for(const k of Object.keys(motion))if(!['tuck','shieldLead','reserve'].includes(k))throw Error('Unknown motion input '+k);
 for(const k of Object.keys(materials))if(!['shieldWear','gripPolish','hemFade'].includes(k))throw Error('Unknown finish input '+k);
 const {tuck,shieldLead,reserve,shieldWear,gripPolish,hemFade}=values;
 return {version:1,sources,motion:{tuck,shieldLead,reserve},materials:{
   shield:{wear:shieldWear,marks:[]},grip:{polish:gripPolish},mantle:{fade:hemFade}
 }};
}

export function bakeEnsoul(duels,input){
 const soul=compileEnsoul(input);
 const panel=soul.materials.shield;
 panel.contacts=0;
 if(!panel.wear)return soul;
 // Rehearse at varied distances and approach angles against the packed moves.
 // Store qualifying hits in shield coordinates, in metres. No runtime history.
 for(const duel of duels)for(const move of duel.moves){
   if(!move.track)continue;
   for(const gap of [1.54,1.91,2.23,2.58,2.93])for(const bearing of [-.28,0,.28]){
     const {tick,g}=encounter({...duel,hero:{...duel.hero,soul}});
     const {boss:b,player:p}=g;
     Object.assign(b,{mode:'attack',move,z:0,locked:true,target:[0,gap]});
     p.x=gap*Math.sin(bearing);p.z=gap*Math.cos(bearing);
     const h=move.hazards[0];
     for(let i=0;i<Math.ceil((h.at+h.for)*120);i++){
       tick(1/120,{guard:true});
       const hit=g.events.find(e=>e.name==='block');
       if(!hit)continue;
       const m=knightPose(g,['shield']);
       const d=hit.point.map((x,j)=>x-m[j*4+3]/1000);
       const [x,y,z]=[0,1,2].map(j=>d.reduce((s,v,k)=>s+v*m[k*4+j],0));
       if((x/.365)**2+(y/(y<0?.49:.405))**2<=1&&Math.abs(z+.12)<.24){
         panel.contacts++;
         const near=panel.marks.find(a=>Math.hypot(a.x-x,a.y-y)<.036);
         if(near)near.count++;
         else panel.marks.push({x:+x.toFixed(4),y:+y.toFixed(4),count:1,move:move.id});
       }
       break;
     }
   }
 }
 panel.marks.sort((a,b)=>b.count-a.count);
 panel.marks=panel.marks.slice(0,32);
 return soul;
}
