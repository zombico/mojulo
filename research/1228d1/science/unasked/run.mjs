import {run,summary} from './bench.mjs'
const ledger=run()
if(process.argv.includes('--json'))console.log(JSON.stringify(ledger))
else{
  console.table(ledger.entries.map(summary))
  for(const {name,results} of ledger.entries)
    for(const [i,r] of results.entries())if(r.points!==1)console.log(name,i+1,r.status,r.result?.reason??r.invalid)
}
