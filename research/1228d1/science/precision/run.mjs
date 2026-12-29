import {catalog} from '../rulers/studies.mjs'
import {plan} from './protocol.mjs'
import {collect,results} from './experiment.mjs'
const data=collect(catalog())
const primary=results(data)
const sweep=plan.multipliers.map(multiplier=>{
  const policies=results(data,plan.budget,multiplier)
  return {multiplier,...Object.fromEntries(Object.entries(policies).map(([k,v])=>[k,v.hits]))}
})
if(process.argv.includes('--json')){
  console.log(JSON.stringify({plan,primary,sweep,data}))
}else{
  console.table(Object.entries(primary).map(([policy,r])=>({policy,tiers:r.modes.join(''),hits:r.hits,full:r.robust,plotRMS:r.rms})))
  console.table(data.test.map(row=>({id:row.id,tol:row.tolerance,
    ...Object.fromEntries(row.offers.map((tier,i)=>[plan.rows[i],tier.filter(x=>x.error!==null&&x.error<=row.tolerance).length+' / '+Math.max(...tier.map(x=>x.error)).toPrecision(3)]))})))
  console.table(sweep)
}
