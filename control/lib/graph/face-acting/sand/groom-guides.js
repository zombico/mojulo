// Decode the section layout from loftLock's ordered UV rows. Each lock
// ends in two cap centres. Reuse the packed vertices and their skin weights.
export function groomGuides(part,packed){
 const uv=part?.cardUV;
 if(!uv)return [];
 const count=Object.keys(uv).length,locks=[];
 const at=i=>uv['v'+i];
 for(let base=0;base<count;){
   if(at(base)?.[1]!==0)return [];
   let ring=1;
   while(at(base+ring)?.[1]===0)ring++;
   if(ring<3||ring>64)return [];
   let end=base+ring;
   while(end<count&&at(end)?.[1]>0)end+=ring;
   if(at(end)?.[0]!==.5||at(end+1)?.[1]!==1||at(end-ring)?.[1]!==1)return [];
   const ids=packed.slice(base,end);
   if(ids.length!==end-base||ids.includes(undefined))return [];
   locks.push({ring,ids});
   base=end+2;
 }
 return locks;
}

// Only untied chest-length cuts need the extra run over the garment.
export function looseFall(scalp){
 if(scalp.cut?.line?.at!=='chest'||scalp.ties?.length)return;
 const wave=({straight:.003,wavy:.018,curly:.025,coily:.024})[scalp.type]??.003;
 return {length:Math.min(.85,scalp.length),wave};
}

// Only map catalogue styles with a corresponding fitted portrait groom.
export function fittedHair(crop,face,{actor,fibres}){
 const mode=new Map([['long',2],['bob',1],['short',3],['crop',3],['afro',4],['twa',0]]).get(crop?.style);
 if(mode===undefined)return;
 const spec={...actor.spec,age:face.age??actor.spec.age,seed:face.seed??actor.spec.seed};
 crop.hybrid={mode,spec,roots:actor.mesh[2],fibres};
}
