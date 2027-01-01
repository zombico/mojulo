// Local research CLI. A local run directory holds one six-call visit.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {studio,revision} from './source.mjs'
import {discover,budget} from './recover.mjs'
import {assemble,faculty,bake,seedOf} from './weave.mjs'

const [root,workspace,op,arg]=process.argv.slice(2)
const dir=resolve(workspace),path=n=>join(dir,n+'.json')
mkdirSync(dir,{recursive:true})
const save=(n,obj)=>writeFileSync(path(n),JSON.stringify(obj,null,2)+'\n')
const get=n=>JSON.parse(readFileSync(path(n)))
const calls=existsSync(path('calls'))?get('calls'):[]
if(calls.length>=6)throw Error('Call budget')
const begin=performance.now()
const entry={op,arg}
calls.push(entry)
save('calls',calls)
const input=JSON.parse(arg)
const stamp=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
function loadSeed(){
  const saved=get('seed'),game=get('source')
  assert.equal(saved.revision,revision)
  assert.equal(saved.source,stamp(game))
  assert.deepEqual(saved.origin,faculty(game.studies))
  assert.deepEqual(saved.concept,seedOf(saved.rule))
  assert.deepEqual(saved.nodes,bake(saved.concept))
  return saved
}
function manifest(want,goal,saved){
  assert(Number.isInteger(goal)&&goal>0&&goal<=budget)
  return {want,goal,gas:budget,code:assemble(want,saved.origin),nodes:saved.nodes}
}
if(op==='open'){
  assert.equal(input.goal,'sneak')
  assert.equal(input.guards,1)
  const s=await studio(root)
  entry.loadMs=Math.round(performance.now()-begin)
  save('inventory',s.inventory())
  save('source',s.specimen(input.alarms,input.dt))
}else if(op==='study'){
  const game=get('source'),origin=faculty(game.studies)
  assert.equal(input.outcome,'failure time')
  const s=await studio(root)
  entry.loadMs=Math.round(performance.now()-begin)
  const {question}=s.connect(game.rig)
  const {rule,proof,steps}=discover(question)
  const concept=seedOf(rule)
  save('seed',{revision,source:stamp(game),origin,rule,proof,steps,concept,nodes:bake(concept),
    unresolved:['3D sight geometry','two simultaneous observers','movement','visual style']})
}else if(op==='compose'){
  assert(['crossing','glass'].includes(input.want))
  save(input.want,manifest(input.want,input.goal,loadSeed()))
}else if(op==='revise'){
  const plan=get('glass')
  assert.deepEqual(plan,manifest('glass',plan.goal,loadSeed()))
  assert(Number.isInteger(input.goal)&&input.goal>0&&input.goal<=budget)
  save('revision',{...plan,goal:input.goal})
}else if(op==='export'){
  const seed=loadSeed()
  const plans=['crossing','glass','revision'].map(key=>{
    const p=get(key)
    assert.deepEqual(p,manifest(key==='crossing'?key:'glass',p.goal,seed))
    return p
  })
  save('plans',plans)
  const page=read('page.html').replace('/*PLANS*/',JSON.stringify(plans).replaceAll('<','\\u003c'))
    .replace('/*RUNTIME*/',()=>read('game.mjs').replaceAll('export function','function'))
  writeFileSync(join(dir,'The-Virtual-Cosmos-Cube.html'),page)
}else throw Error('Unknown call')
entry.ms=+(performance.now()-begin).toFixed(2)
save('calls',calls)
console.log(calls.length,entry)
