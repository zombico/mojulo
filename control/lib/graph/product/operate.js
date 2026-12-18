// Read-only, bounded reference runs. Avoid importing unrelated shelves or viewers.
export async function operate(request) {
  if (!request || typeof request!=='object' || Array.isArray(request)
    || Object.keys(request).some(k=>!['product','settings'].includes(k))) throw Error('Expected {product, settings?}');
  const {product,settings={}}=request;
  if (!settings || typeof settings!=='object'||Array.isArray(settings)) throw Error('Expected settings object');
  const notice='Concept simulation with assumed inputs. Verify against physical tests. No safety or performance rating.';
  if (product==='cordless-drill') {
    const {drill}=await import('./d18.js');
    const {report,...run}=drill(settings);
    return {product,notice,...run,massG:report.totalMassG,bus:report.results[0]};
  }
  if (product==='rice-cooker') {
    if (Object.keys(settings).some(k=>!['offset','open','keepWarm'].includes(k))) throw Error('Unknown cooking setting');
    const {cycle}=await import('./r3-thermal.js');
    const {boiledAt,warmAt,stopAt,samples}=cycle(settings);
    return {product,notice,boilS:boiledAt,depletionS:warmAt,guardS:stopAt,
      samples:[samples[900],samples.at(-1)].map(s=>({seconds:s.t,phase:s.phase,bulkC:s.bulk,
        absorbedKg:s.absorbed,ventDropPa:s.pa,energyWh:s.wh}))};
  }
  if (product==='drone') {
    if (Object.keys(settings).length) throw Error('D4 uses fixed electrical stages');
    const {runD4}=await import('./d4-pro.js');
    const {status,energyWh,results}=runD4().report;
    return {product,notice,status,energyWh,stages:results.map(({name,seconds,busV,sourceA,flags})=>
      ({name,seconds,busV,sourceA,flags}))};
  }
  throw Error('Unknown operating study');
}
