import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {studio,revision} from './source.mjs'
import {discover} from './recover.mjs'
import {checkPlan,checkAssembly,unseen,cost} from './audit.mjs'

const dir=resolve(process.argv[3]),path=n=>join(dir,n)
const save=(n,obj)=>writeFileSync(path(n),JSON.stringify(obj,null,2)+'\n')
const get=n=>JSON.parse(readFileSync(path(n+'.json')))
const calls=get('calls'),plans=get('plans'),seed=get('seed'),inventory=get('inventory')
assert.equal(calls.length,6)
assert(calls.every(c=>c.ms>0))
const s=await studio(process.argv[2])
const make=(limit=3,dt=1/8)=>{
  const src=s.specimen(limit,dt)
  return {...src,...s.connect(src.rig)}
}
const source=s.specimen(3,1/8)
assert.deepEqual(JSON.parse(JSON.stringify(source)),get('source'))
const game={...source,...s.connect(source.rig)}
assert.deepEqual(discover(game.question),{rule:seed.rule,proof:seed.proof,steps:seed.steps})
const htmlSha256=createHash('sha256').update(readFileSync(path('The-Virtual-Cosmos-Cube.html'))).digest('hex')
const log={revision,calls,inventory:Object.fromEntries(Object.entries(inventory).map(([k,v])=>[k,Array.isArray(v)?v.length:v])),
  cube:game.cube,opened:game.opened,orders:game.orders,seed,htmlSha256,
  assembly:checkAssembly(game,plans),replays:plans.map(p=>checkPlan(p,game))}
console.log(log.assembly,log.replays)
log.audit=unseen(game,seed.rule)
log.cost=cost(game,seed.rule)
console.log(log.cost,log.audit)
log.controls=[]
for(const [alarms,dt] of [[2,.125],[4,.125],[3,.25]]){
  const other=make(alarms,dt),{rule,proof}=discover(other.question)
  const different=proof.some(({bits,stop})=>game.question(bits)!==stop)
  assert(different)
  log.controls.push({alarms,dt,rule,different,checks:unseen(other,rule)})
}
save('results.json',log)
console.log(log.controls)
