import {resolveMatter} from './matter.js';

// Equal transverse test strips. Capacity is equivalent water depth in metres.
// Keep flow openings (barrier porosity) independent of water storage.
export function prepareRetention({strips,evaporation,uptake},ny){
  const positive=x=>Number.isFinite(x)&&x>0;
  if(!Array.isArray(strips)||!strips.length||strips.length>ny||
     !positive(uptake)||!Number.isFinite(evaporation)||evaporation<0)throw Error('Invalid retention bed');
  return {uptake,evaporation,strips:strips.map(({matter,capacity})=>{
    if(typeof matter!=="string"||!positive(capacity))throw Error('Invalid storage capacity');
    return {matter:resolveMatter(matter).id,capacity};
  })};
}

// A finite store exchanges water with the free layer and loses exposed water
// to a common evaporative flux. No material IDs enter the update or shading.
export function mountRetention({nx,ny,cell,retention},depth){
  const {strips,uptake,evaporation}=retention;
  const held=new Float64Array(nx*ny),area=cell*cell;
  const height=Math.floor(ny/strips.length),start=Math.floor((ny-height*strips.length)/2);
  const size=height*nx;
  let lost=0,contacts=0,active=true;
  function reset(enabled){
    active=enabled;held.fill(0);lost=contacts=0;
  }
  function step(dt){
    if(!active)return;
    for(let j=0;j<strips.length;j++){
      const {capacity}=strips[j],first=start*nx+j*size;
      for(let k=first;k<first+size;k++){
        if(depth[k]>0){
          const amount=Math.min(depth[k],uptake*dt,Math.max(0,capacity-held[k]));
          held[k]+=amount;depth[k]-=amount;
        }else if(held[k]>0){
          const amount=Math.min(held[k],evaporation*dt);
          held[k]-=amount;lost+=amount;
        }
      }
    }
  }
  function report(){
    const retained=strips.map(({matter},j)=>{
      const first=start*nx+j*size;
      let sum=0;
      for(let k=first;k<first+size;k++)sum+=held[k];
      return {matter,volume:sum*area};
    });
    return {retained,evaporated:lost*area,dampPlants:contacts};
  }
  return {held,reset,step,report,touch(){contacts++;}};
}
