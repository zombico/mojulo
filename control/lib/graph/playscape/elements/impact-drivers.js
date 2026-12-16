import {fireKernel,resolveFire} from '../../fire/fire.js';
import {strikeBolt} from './moments.js';
import {auraBands,spikeTips} from './aura.js';

// A single facet construction for body frost and the impact crystals.
// Local axes come from the surface normal or the direction of eruption.
export function iceFaces(THREE,sh,lt){
  const faces=[];
  for(let f=0;f<4;f++){
    const corner=j=>sh.su.clone().multiplyScalar([1,-1,-1,1][j]).addScaledVector(sh.sv,[1,1,-1,-1][j]);
    const c0=corner(f),c1=corner((f+1)%4);
    const fn=new THREE.Vector3().addVectors(c0,c1).normalize().multiplyScalar(.8).addScaledVector(sh.dir,.35).normalize();
    faces.push([c0,c1,.45+.55*Math.max(0,fn.dot(lt))]);
  }
  return faces;
}

// Resolve the same kind and life controls as a standing source once, then
// instantiate locally per hit. No props, fuel spread or simulation writes.
const fuel=resolveFire({sources:[{kind:'campfire',at:[0,0,0],size:3.15,
  life:{start:0,kindle:.17,out:.39,die:.38}}]});
fuel.sources[0].at=[0,0,.045];
fuel.sources[0].embers=30;

export function impactFire(kernel,config,host,at,scale,born,reduced){
  const wind=host.__mojTerrain?.wind?.field;
  function air(x,y,z,t){
    const ctrl=host.__mojCtrl,w=ctrl?.world;
    const p=[at[0]+scale*x,at[1]+scale*y,at[2]+scale*z];
    const u=wind ? wind.at(p[0],p[1],1.2,born+t) :
      w?.rupa?.wind && ctrl.physics?.windAt ? ctrl.physics.windAt(w.rupa.wind,p,born+t) : [0,0,0];
    const g=w?.vayoAir?.gusts?.length && ctrl.air?.gustAt ? ctrl.air.gustAt(w,p):null;
    const k=(reduced ? .16:1)/Math.max(.001,scale);
    return [0,1,2].map(i=>k*((u[i]||0)+(g?.[i]||0)));
  }
  const K=kernel(config,air);
  // Adapt the kernel's packed ember segments and smoke samples to the shared
  // moment sprite pool. Clear unused slots on every sample, including seeks.
  function spray(index,count,t,dur){
    const smoke=index===1, a=smoke?K.smoke(0,t):K.embers(0,t);
    const fade=Math.min(1,Math.max(0,(dur-t)*3));
    return Array.from({length:count},(_,i)=>{
      const j=i*(smoke?5:7);
      if(j>=a.length)return {w:0,p:at,s:0};
      return {p:[at[0]+a[j],at[1]+a[j+1],at[2]+a[j+2]],rot:0,
        s:smoke?a[j+3]*1.16:.145*a[j+6],w:fade*(smoke?a[j+4]*.54:a[j+6])};
    });
  }
  return {K,spray};
}
export const drivers={fireKernel,fuel,impactFire,iceFaces,strikeBolt,spikeTips,auraBands};

// Pages carry just the solvers for their selected elements.
export function driverSource(kinds){
  const names=['auraBands'];
  if(kinds.includes('ignite'))names.push('fireKernel','fuel','impactFire');
  if(kinds.includes('freeze'))names.push('iceFaces');
  if(kinds.includes('thunder'))names.push('strikeBolt');
  if(kinds.includes('radiance'))names.push('spikeTips');
  return '{'+names.map(k=>k+':'+(k==='fuel'?JSON.stringify(fuel):drivers[k].toString())).join(',')+'}';
}
