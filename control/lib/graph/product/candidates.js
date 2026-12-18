// Manufacturer catalog snapshots. Dimensions in local length, width, height order.
// Use null to preserve a missing tolerance or input limit.
export const candidates = {
  pack: {
    maker:'Tattu', model:'TAA52004S35X6', massG:436.5, toleranceG:20,
    size:[133,45,33.5], plusMm:[5,2,2], ports:['XT60','JST-XHR'],
    cells:4, nominalV:14.8, capacityAh:5.2,
    sources:['https://genstattu.com/tattu-5200mah-14-8v-35c-4s1p-lipo-battery-pack-with-xt60-plug.html']
  },
  regulator: {
    maker:'Holybro', model:'PM02 V3 15010', massG:20, size:[25,25,10], plusMm:null,
    ports:['XT60','JST-GH 6'], minCells:2, maxCells:12, outputV:5.2, outputA:3,
    pcbContinuousA:60, leadContinuousA:30, capacitorF:220e-6, distribution:false,
    sources:['https://holybro.com/collections/power-modules-pdbs/products/pm02-v3-12s-power-module',
      'https://docs.holybro.com/power-module-and-pdb/power-module-comparison']
  },
  controller: {
    maker:'Holybro', model:'Pixhawk 6C Mini Model A Current', massG:42.4,
    size:[54.3,39,17.5], plusMm:null, maxInputV:6, minInputV:null,
    sources:['https://docs.holybro.com/autopilot/pixhawk-6c-mini/technical-specification']
  }
};

export function bindCandidates(product, records) {
  const bound=structuredClone(product);
  for(const [id,record] of Object.entries(records)) {
    const row=bound.parts.find(part=>part.id===id);
    if(!row || row.strategy!=='buy' || !record.model || !record.sources?.length ||
       !record.sources.every(s=>typeof s==='string' && s.startsWith('https://')) ||
       !Array.isArray(record.size) || record.size.length!==3 ||
       !record.size.every(x=>Number.isFinite(x)&&x>0) ||
       !(record.massG>0 && Number.isFinite(record.massG))) throw Error('Invalid candidate: '+id);
    const [length,width,height]=record.size;
    Object.assign(row,{basis:'supplier candidate',massG:record.massG,sizeMm:{length,width,height},
      candidate:structuredClone(record)});
  }
  return bound;
}
