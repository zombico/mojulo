// Public recipe vocabulary shared by validation and export.
export function readEnvironment(spec,legacy){
  const object=(value,keys,path)=>{
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error(path+' must be an object');
    for(const k of Object.keys(value))if(!keys.includes(k))throw Error('Unknown '+path+'.'+k);
  };
  object(spec,['seasonCycle','surfaceMemory','deformation','water'],'environment');
  const w=spec.water===undefined?{}:spec.water;
  object(w,['simulation','impacts','spray','cohesion'],'environment.water');
  for(const [k,v] of Object.entries({...spec,...w})){
    if(!['water','simulation','spray'].includes(k)&&typeof v!=='boolean')throw Error('environment.'+k+' must be boolean');
  }
  if(legacy!==undefined&&spec.seasonCycle!==undefined&&legacy!==spec.seasonCycle)throw Error('Conflicting seasonCycle settings');
  const simulation=w.simulation===undefined?'off':w.simulation;
  if(!['off','local'].includes(simulation))throw Error('water.simulation must be off or local');
  const local=simulation==='local';
  if(!local&&(spec.deformation||Object.keys(w).some(k=>k!=='simulation')))throw Error('Water effects and deformation require local water simulation');
  if(w.cohesion===false)throw Error('Local water always shares a connected field');
  const impacts=w.impacts??local,spray=w.spray===undefined?(impacts?'high':'off'):w.spray;
  if(!['off','low','high'].includes(spray))throw Error('water.spray must be off, low or high');
  return {seasonCycle:spec.seasonCycle??legacy??false,surfaceMemory:spec.surfaceMemory??true,
    deformation:spec.deformation??false,water:{simulation,impacts,spray,cohesion:local}};
}
