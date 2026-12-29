import {results,protocol} from './score.mjs'
const phases=process.argv.includes('--initial')?['before']:['before','after']
const all=phases.flatMap(results)
if(process.argv.includes('--json'))console.log(JSON.stringify({protocol,all}))
else for(const e of all){
  console.log(e.phase,e.id,'gas',e.log.length)
  for(const {pair:p} of e.pairs){
    const a=p.reference.result,b=p.trial.result
    console.log(p.frame,a.design?.name,a.design?.kit,a.ticks,a.why,'→',b.ticks,b.why)
  }
}
