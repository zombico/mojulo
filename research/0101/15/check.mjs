// Node 24, no package installation. Replay the actual requests and every
// observation captured by the metered CLI. Then probe the live controls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {intentionGuide} from '../../../control/lib/mcp/machine-guide.js'
import {startSwordGame,rehearseSwordGame,swordScene} from '../../../control/lib/world/sword-game.js'

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const visit=JSON.parse(read('visit.json'))
const lookup=name=>({pack:'pack_plan',schema:{properties:name==='run_experiment_sweep'?{gameplay:{}}:{}}})
const guide=q=>intentionGuide(q,lookup)
const brief=read('brief.txt').trim()
const offered=guide(brief).match(/^run_experiment_sweep\((.*)\)$/m)
assert.deepEqual(JSON.parse(offered[1]),visit[0].args)
assert.match(guide('Build a 3rd person game with swords.'),/third-person-sword/)
for(const q of ['Inspect my third-person sword game.',brief+' From scratch.',
  'Build a third-person game without a sword.','Make a first-person sword game.',
  'Build a third-person sword game without a dodge roll.', 'Build a racing game.',
  'Add a sword to my third-person game.'])assert.doesNotMatch(guide(q),/third-person-sword/)
assert.doesNotMatch(intentionGuide(brief,()=>({schema:{}})),/third-person-sword/)

assert.equal(visit.length,6)
let trials=0,used=0
const results=visit.map(({tool,args,digest,trials:expected})=>{
  assert.equal(tool,'run_experiment_sweep')
  const result=rehearseSwordGame(args.gameplay)
  assert.equal(createHash('sha256').update(JSON.stringify(result)).digest('hex'),digest)
  assert.deepEqual(result.results.map(({keys,outcome,trace})=>({keys,outcome,last:trace.at(-1)})),expected)
  trials+=expected.length
  for(const t of result.results){
    assert.ok(t.trace.length<=25&&t.keys.length<=24)
    used+=t.trace.length-1
  }
  return result
})
const [base,moves,close,easier,disabled,retry]=results
const end=(r,i)=>r.results[i].trace.at(-1)
assert.deepEqual(base.results.map(t=>t.outcome),['loss','win','open'])
assert.ok(end(moves,0).position[0]>0&&end(moves,1).position[0]<0)
assert.ok(end(moves,2).position[1]>0&&end(moves,3).position[1]<0)
assert.ok(moves.results[4].trace.some(s=>s.position[2]>0))
assert.equal(end(moves,4).position[2],0)
assert.ok(moves.results.every(t=>t.trace.every(s=>!s.locked)))
assert.deepEqual([0,1,2].map(i=>end(close,i).hp),[10,20,10])
assert.equal(easier.results[0].outcome,'win')
assert.equal(disabled.controls.R,undefined)
assert.deepEqual(disabled.results[1],disabled.results[3])
assert.deepEqual(base.results[1],retry.results[0])
assert.deepEqual(retry.results[0],retry.results[2])
assert.equal(retry.results.at(-1).outcome,'win') // can win by repeating attack

const {recipe}=base
for(const extra of [{distance:Infinity},{enemyHealth:-1},{health:2.5},{lock:1},{preset:'unknown'},
  {dodge:false,trials:['R']},{trials:['R'.repeat(25)]},{trials:['X']},{trials:[]},
  {trials:Array(13).fill('W')},{script:'bad'}])assert.throws(()=>rehearseSwordGame({...recipe,...extra}))
const scene=swordScene(recipe)
assert.equal(scene.config.camera.target,'hero')
assert.equal(scene.config.entities[0].rule.weapons[0].id,'sword')
const g=startSwordGame(recipe)
const initial=g.read()
for(let i=0;i<102;i++)g.step()
const loss=g.read()
assert.equal(g.step({fire:1}),'loss')
assert.deepEqual(g.read(),loss)
assert.deepEqual(g.restart().read(),initial)
const free={...recipe,distance:8,lock:false}
function advance(input){
  const trial=startSwordGame(free)
  for(let i=0;i<30;i++)trial.step(input)
  return trial
}
const x=extra=>advance({forward:1,...extra}).read().position[0]
assert.ok(x({walk:true})<x({})&&x({})<x({boost:true}))
const orbit=advance({lookDX:15})
const yaw=orbit.world.camera.camYaw
assert.ok(Math.abs(yaw)>1.2)
for(let i=0;i<30;i++)orbit.step({forward:1})
const [dx,dy]=orbit.read().position
assert.ok(Math.abs(Math.atan2(dy,dx)-yaw)<.05)
console.log({calls:visit.length,trials,used,live:'restart, walk, run, boost, orbit, travel passed'})
