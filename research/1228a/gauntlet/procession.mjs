// Optional transfer test. Supply the three original games from Infinite Gauntlet 01.
// Never use the father's response to decide whether a comparison was possible.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {compose,compare} from './resonance.mjs'
import {firstVisit} from './first-visit.mjs'
const [folder,out]=process.argv.slice(2)
if(!folder)throw Error('Supply the unpacked Infinite Gauntlet 01 evidence folder')
const editions=[
 ['alder',4,18,4,'first','last','b',['H','W','P'],'e311146768108f9c64569502ecdd68272b8ec2df815d5f1a18f4b6aeb5666a4c'],
 ['iris',3,17,3,'f','u','b',[-1,0,1],'eda4300823e526b7c51f6b54a8748ad652e8926b7f5c50862adc4ff3346cf055'],
 ['lily',4,18,4,'a','b','k',[-1,0,1],'c61b0d6a4e200f9afbe42d1f8fa7fa7459aaf22f557a8cf332bc30e2e2481d96']
]
const brief={
 ask:'Let me compare arriving with already being there, on either road during the first walk.',
 want:['supported','supported'],
 keep:'A real landing is required. Retain a win at each destination and a loss.',
 open:['Which of two equally good starting places would the artist prefer?']
}
const moved=(a,b)=>a.x!==b.x||a.y!==b.y
const results={}
for(const [id,t1,t2,y,f,u,stand,dirs,digest] of editions){
 const src=readFileSync(join(folder,'runs',id,'game.mjs'),'utf8')
 assert.equal(createHash('sha256').update(src).digest('hex'),digest)
 const read=s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
 const original=await read(src)
 const games={original}
 if(id==='iris'){
  const edit=src.replace('let d=dx||dy?road(s):0','let d=s.x!==old.x||s.y!==old.y?road(s):0')
  assert.notEqual(edit,src)
  games.landing=await read(edit)
 }
 const dir=s=>s.y===y?Math.sign(s.x-6):0
 const initial=original.start()
 const homes=[initial,...[...'UDLR'].map(a=>original.step(initial,a)).filter(b=>moved(initial,b))]
 // Relocate at time zero. Never grant a free turn, alter terrain or change the deadline.
 const candidates=Object.keys(games).flatMap(rule=>homes.map(({x,y})=>({rule,x,y})))
 function check(seed){
  const g=games[seed.rule],start={...g.start(),x:seed.x,y:seed.y}
  const queue=[[start,'']],seen=new Set(),wins=new Set()
  let wrong=0,bumped=0,landings=0,loss=false,examined=0,firstError=null
  const pairs=[new Map(),new Map()]
  for(const [a,prefix] of queue){
   if(a.end){
    if(a.end==='win')wins.add(dirs.indexOf(a[u])-1)
    if(a.end==='loss')loss=true
    continue
   }
   const key=g.key(a)
   if(seen.has(key))continue
   seen.add(key)
   for(const action of 'WLRUDX'){
    const b=g.step(a,action),route=prefix+action
    queue.push([b,route])
    if(b.t!==t1&&b.t!==t2)continue
    const i=+(b.t===t2),road=dir(b),actual=dirs.indexOf(b[i?u:f])-1
    const landed=moved(a,b),expected=landed?road:0
    examined++;if(landed)landings++
    if(actual!==expected){
     wrong++;if(!landed)bumped++
     firstError??={route,at:b.t,from:[a.x,a.y],to:[b.x,b.y],expected,actual}
    }
    if(!road||(!landed&&action!=='W'))continue
    // Match the road tile and persistent differences preceding the choice.
    // Exclude the response itself. A blocked command cannot establish a landing.
    const k=JSON.stringify([b.x,b.y,a[stand],a[f],a.g,a.v])
    if(!pairs[i].has(k))pairs[i].set(k,{road,tile:[b.x,b.y]})
    pairs[i].get(k)[landed?'arrive':'wait']??={route,outcome:actual===road?'side':actual===0?'straight':'other'}
   }
  }
  const beats=pairs.map(m=>[-1,1].map(side=>{
   const pair=[...m.values()].find(p=>p.road===side&&p.arrive&&p.wait)
   return {side,outcome:compare(['side','straight'],[pair?.arrive,pair?.wait]),pair}
  }))
  const invariant=wrong===0&&wins.has(-1)&&wins.has(1)&&loss
  return {invariant,available:beats[0].every(x=>x.pair),runs:beats[0],second:beats[1],
   examined,landings,wrong,bumped,firstError,wins:[...wins].sort(),loss}
 }
 const trial=compose(brief,candidates,check)
 const base=trial.decisions[0].observations
 assert.deepEqual(base.runs.map(x=>x.outcome),{
  alder:['supported','supported'],iris:['unavailable','unavailable'],lily:['supported','unavailable']}[id])
 assert.deepEqual(base.second.map(x=>x.outcome),['supported','supported'])
 if(id==='iris'){
  assert.deepEqual([base.examined,base.landings,base.wrong,base.bumped],[2010,887,144,144])
  const change=(rule,y)=>trial.decisions.find(r=>r.proposal.rule===rule&&r.proposal.x===6&&r.proposal.y===y)
  assert.equal(change('landing',5).finding,'unavailable')
  assert.equal(change('landing',5).observations.wrong,0)
  assert.equal(change('original',4).finding,'supported')
  assert.equal(change('original',4).viable,false)
  assert.equal(change('landing',4).viable,true)
 }else assert.equal(base.wrong,0)
 results[id]={digest,trial}
 if(id==='iris'){
  results[id].firstVisit=firstVisit(games.landing)
  console.log('First visits',results[id].firstVisit.rows.map(x=>[x.y,x.sides,x.lastRescue]))
 }
 console.log(id,trial.status,trial.decisions.map(r=>[r.proposal.rule,r.proposal.x,r.proposal.y,
  r.observations.runs.filter(x=>x.pair).length,r.observations.wrong,r.viable]))
}
if(out)writeFileSync(out,JSON.stringify(results,null,2)+'\n')
