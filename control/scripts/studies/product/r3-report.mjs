// Reproduce the viewer's four comparisons at one-second intervals.
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {cycle,model,areaMm2} from './r3-thermal.mjs'
import {bed,waterHeight} from './r3-bed.mjs'

const dir=process.argv[2]||'R3-Lab'
mkdirSync(dir,{recursive:true})
const cases={seated:{},halfArea:{open:.5},coast:{keepWarm:false},gap:{offset:-4}}
const rows=['case,time_s,phase,plate_C,bulk_C,free_g,absorbed_g,escaped_g,returned_g,flow_g_min,area_mm2,drop_Pa,input_Wh,residual_J']
const report={scope:'Illustrative vented simulation only. No appliance safety or doneness assessment.',model,areaMm2,cases:{}}
for(const [name,opts] of Object.entries(cases)){
  const {samples,boiledAt,warmAt,stopAt,dt,coupling}=cycle(opts)
  let residualJ=0,residualKg=0
  for(const s of samples){
    residualJ=Math.max(residualJ,Math.abs(s.balance))
    residualKg=Math.max(residualKg,Math.abs(s.free+s.absorbed+s.escaped-model.waterKg))
    rows.push([name,s.t,s.phase,s.plate,s.bulk,s.free*1000,s.absorbed*1000,s.escaped*1000,
      s.returned*1000,s.steam*60000,s.area,s.pa,s.wh,s.balance].map(x=>typeof x==='number'?+x.toPrecision(9):x).join(','))
  }
  const snapshots=[samples[0],samples[900],samples.at(-1)].map(s=>{
    const b=bed(s.absorbed/(model.riceKg*model.uptakeKgPerKg))
    return {timeS:s.t,bedMl:b.bulk*1e6,waterElevationMm:s.free?1000*waterHeight(b,s.free):null,
      bulkC:s.bulk,wh:s.wh,slotDropPa:s.pa}
  })
  report.cases[name]={opts,stepS:dt,couplingWK:coupling,boilS:boiledAt,depletionS:warmAt,guardS:stopAt,
    maxResidualJ:residualJ,maxResidualKg:residualKg,snapshots}
}
writeFileSync(join(dir,'R3-thermal.csv'),rows.join('\n')+'\n')
writeFileSync(join(dir,'R3-results.json'),JSON.stringify(report,null,2)+'\n')
