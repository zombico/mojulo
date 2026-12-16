// Form rigs share labelled physical materials. Boost only authored emitters.
// Call once on a new material, retain the setter for reversible comparisons.
export function vehicleLamp(material,role) {
  const factor=role==='glow'?3:role==='drive'?2.45:role==='sensor'?2.3:0;
  if(!factor||!material.emissive||!material.emissive.getHex()||!(material.emissiveIntensity>0)) return null;
  const start=material.emissiveIntensity, mapped=material.toneMapped;
  return function setHot(enabled){
    material.emissiveIntensity=enabled?Math.max(start,Math.min(10,start*factor)):start;
    const next=enabled?false:mapped;
    if(material.toneMapped!==next){material.toneMapped=next;material.needsUpdate=true;}
  };
}
