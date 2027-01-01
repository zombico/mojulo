import assert from 'node:assert/strict'
import {discover,questions,predict,budget} from './recover.mjs'
import {assemble,bake,seedOf,faculty,gather,offers} from './weave.mjs'
import {start,turn} from './game.mjs'

export function trace(nodes,bits){
  let i=0
  const events=[]
  for(let t=0;t<bits.length;t++){
    const j=nodes[i].to[+bits[t]]
    if(nodes[j].count>nodes[i].count)events.push(t+1)
    if(nodes[j].broken)return {stop:t+1,events}
    i=j
  }
  return {stop:0,events}
}
export function play(plan,bits){
  let state=start(),stimuli=''
  for(const b of bits){
    if(state.status!=='open')break
    state=turn(plan,state,b==='1')
    stimuli+=Number(state.signal)
  }
  return {state,stimuli}
}
export function checkPlan(plan,source){
  const outcomes={}
  const pending=[[start(),'']],seen=new Set()
  // Search the reachable game states. Independently run one witness
  // per ending against the original 3.3 rig.
  for(const [s,path] of pending){
    const k=[s.tick,s.index,s.heat,s.progress,s.status].join()
    if(seen.has(k))continue
    seen.add(k)
    if(s.status!=='open'){
      if(!outcomes[s.status]){
        const {stimuli}=play(plan,path)
        const actual=source.play(stimuli)
        assert.deepEqual(trace(plan.nodes,stimuli),actual)
        assert.equal(!!actual.stop,s.status==='broken')
        outcomes[s.status]={path,stimuli}
      }
    }else for(const bit of [0,1])pending.push([turn(plan,s,bit),path+bit])
  }
  assert(outcomes.won && outcomes.broken && outcomes.timeout)
  assert.equal(!!outcomes.overheat,plan.want==='glass')
  return {reachable:seen.size,outcomes}
}
export function checkAssembly(source,plans){
  const binding=faculty(source.studies)
  assert.throws(()=>faculty([]),/verified/)
  assert.throws(()=>assemble('glass',binding,offers.filter(([key])=>key!=='chamber')),/Missing chamber/)
  assert.throws(()=>assemble('glass',binding,offers.filter(([key])=>key!=='warning')),/Missing warning/)
  assert.throws(()=>assemble('glass',binding,[...offers,offers[0]]),/Ambiguous/)
  assert.throws(()=>gather(['a'],[['a','mind',['b']],['b','mind',['a']]]),/Cycle/)
  assert.throws(()=>discover(source.question,'partition',['0']),/Insufficient/)
  assert.throws(()=>discover(()=>40),/No explanation/)
  assert.throws(()=>seedOf({kind:'total',limit:3}),/No validated/)
  const ids=p=>p.code.map(x=>x.key)
  const [a,b,c]=plans
  assert.deepEqual(b.nodes,a.nodes)
  assert.deepEqual({...c,goal:b.goal},b)
  assert.deepEqual(assemble('glass',binding,[...offers].reverse()),b.code)
  for(const p of plans)assert.deepEqual(new Set(p.code.map(x=>x.facet)),new Set(Object.keys(source.cube)))
  const delta='1111100111100111'
  assert.equal(play(b,delta).state.status,'won')
  assert.equal(play(c,delta).state.status,'open')
  return {onlyCrossing:ids(a).filter(k=>!ids(b).includes(k)),shared:ids(a).filter(k=>ids(b).includes(k)),
    onlyGlass:ids(b).filter(k=>!ids(a).includes(k)),colourOnly:gather(['hue']).map(x=>x.key),revisionWitness:delta}
}
export function unseen(source,rule){
  const nodes=bake(seedOf(rule))
  let n=0,steps=0,losses=0
  const check=bits=>{
    if(questions.includes(bits))return
    const actual=source.play(bits)
    assert.deepEqual(trace(nodes,bits),actual,bits)
    assert.equal(predict(rule,bits),actual.stop)
    n++;steps+=actual.stop||bits.length
    if(actual.stop)losses++
  }
  for(let i=0;i<1024;i++)check(i.toString(2).padStart(10,'0'))
  let r=17
  for(let i=0;i<256;i++)check(Array.from({length:budget},()=>{
    r=(Math.imul(r,1664525)+1013904223)>>>0
    return r>>>31
  }).join(''))
  return {n,steps,losses}
}
export function cost(source,rule){
  const kinds=['all','ordered','partition'],times={all:[],ordered:[],partition:[]},rows={}
  for(let cycle=-3;cycle<15;cycle++){
    for(let i=0;i<3;i++){
      const k=kinds[(cycle+3+i)%3],now=performance.now()
      const r=discover(source.question,k)
      const ms=performance.now()-now
      assert.deepEqual(r.rule,rule)
      if(cycle>=0)times[k].push(+ms.toFixed(3))
      rows[k]={runs:r.proof.length,steps:r.steps}
    }
  }
  for(const k of kinds)Object.assign(rows[k],{ms:times[k],medianMs:[...times[k]].sort((a,b)=>a-b)[7]})
  return rows
}
