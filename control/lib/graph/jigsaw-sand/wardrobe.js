// Resolve all carriers against the same fitted actor. A ring's three columns
// and a sheet's three columns have the same runtime layout [root, bend, bend].
import {bakeFringe} from './mugen.js';
import {dressFringe} from './garment.js';
import {drapeSheets} from './drape.js';

export function wardrobeOf(plan){
 const {garments,mugenFringe,drapeSheets:legacy}=plan;
 if(garments!==undefined&&(mugenFringe||legacy))throw Error('Choose garments or legacy garment options');
 if(garments!==undefined&&!Array.isArray(garments))throw Error('Expected a garments array');
 const sheets=legacy??[];
 let ring=mugenFringe;
 for(const piece of garments??[]){
  if(piece?.kind==='sheet')sheets.push(piece);
  else if(piece?.kind==='fringe'&&!ring)ring=piece;
  else throw Error('Expected sheets and at most one fringe ring');
 }
 if(!Array.isArray(sheets))throw Error('Expected an array of drape sheets');
 return ring||sheets.length?{ring,sheets}:null;
}

function combine(a,b){
 const count=a.count+b.count,clips=Object.create(null);
 for(const [name,rows] of Object.entries(a.clips)){
  const next=b.clips[name];
  if(a.hz!==b.hz||next?.length!==rows.length)throw Error('Garment clip timing mismatch');
  clips[name]=rows.map((row,i)=>{
   const packed=[];
   for(let k=0;k<3;k++){
    for(let j=0;j<a.count;j++)packed.push(row[k*a.count+j]??0);
    packed.push(...next[i].slice(k*b.count,(k+1)*b.count));
   }
   return packed;
  });
 }
 const mounts={...a.mounts};
 for(const [id,m] of Object.entries(b.mounts)){
  if(Object.hasOwn(mounts,id))throw Error('Duplicate garment carrier '+id);
  mounts[id]={...m,index:m.index+a.count};
 }
 return {...a,clips,count,mounts,continuous:true,draped:true,mixed:true,lateral:b.lateral};
}

export function fitWardrobe(actor,{ring,sheets}){
 const {rig,assets,performanceRig}=actor;
 if(!performanceRig?.stances||!performanceRig?.attacks)throw Error('Garments require named performance tracks');
 for(const spec of sheets){
  const mount=rig.find(n=>n.id===spec?.id);
  if(!mount||mount.hem||mount.drag||mount.digit)throw Error('Expected a separate garment carrier');
 }
 // Copy the mutable tables. Split blocks and fitting must leave the mint reusable.
 const result={...actor,rig:rig.slice(),assets:{...assets}};
 if(ring){
  if(ring.continuous&&!ring.material)throw Error('Continuous fringe requires a material');
  result.fringe=bakeFringe(result,ring);
  if(ring.material)dressFringe(result,ring);
 }
 if(sheets.length){
  const previous=result.fringe;
  // The final pose sampler consumes one merged track. Never bake the
  // second garment against another garment's playback state.
  result.fringe=undefined;
  drapeSheets(result,sheets);
  if(previous)result.fringe=combine(previous,result.fringe);
 }
 const ids=new Set();
 for(const node of result.rig){
  if(ids.has(node.id))throw Error('Generated mount name collides with '+node.id);
  ids.add(node.id);
 }
 result.originalRig=result.rig;
 return result;
}
