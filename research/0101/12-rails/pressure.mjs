// Extra conditions selected after examining the first runs. These are
// counterexamples to stronger claims, not an estimate of frequency.
import {readFileSync} from 'node:fs'
import {compare,trial} from './probe.mjs'
import assert from 'node:assert/strict'
const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const summary=load('summary')
function extend(name,override,expected,common) {
  const {rules,locations,trials}=load(name).calls.filter(r=>r.endings).at(-1).args.play
  const p={rules,locations:{...locations,extra:override},trials}
  const tape=summary[name].universal.tape
  const r=trial(p,'extra',tape)
  const solo=compare(p,['extra'])
  console.log(name,override,'original',r.outcome,'alone',solo)
  assert.equal(r.outcome,expected)
  assert.equal(solo.status,common==='impossible'?'none':'found')
  if(!common||common==='impossible')return
  const joint=compare(p)
  console.log('all starts',joint)
  assert.equal(joint.status,common)
}
extend('stealth',{quay:2},'loss','none')
extend('racing',{thenIce:true},'loss','found')
extend('racing',{nextIce:true},'loss','impossible')
extend('farming',{tide_in:0},'open')
// A matched pair with a single initial difference and no common win.
const yard=load('stealth').calls.at(-1).args.play
const pair={...yard,locations:{left:{quay:-1},right:{quay:2}}}
assert.equal(compare(pair).status,'none')
for(const at of ['left','right'])assert.equal(compare(pair,[at]).status,'found')
console.log('PASS · changing only the quay guard forces different inputs')

// The outcome flips by changing a single player input, with identical
// history before it. Some probes pad the winning route after termination.
for(const [name,at,loss,win] of [
  ['stealth','yard','WHGLWGGG','WHGLWGHG'],
  ['racing','summit','RLRLrLrlRlR','RLRLRLrlRlR'],
  ['farming','calm','..B...B..S.S.','..BR..B..S.S.'],
  ['tactics','last','D','P'],
  ['rhythm','mouth','D.LD.RD.RD.LD.RD.RD.L','D.LD.RD.RD.LD.RD.RDFL'],
  ['story','bank','KRMLSSS','KRMLMSS']
]){
  const p=load(name).calls.at(-1).args.play
  const bad=trial(p,at,loss),good=trial(p,at,win)
  assert.equal(loss.length,win.length)
  assert.equal([...loss].filter((k,i)=>k!==win[i]).length,1)
  const turn=[...loss].findIndex((k,i)=>k!==win[i])+1
  assert(turn<=Math.min(bad.turn,good.turn))
  assert.deepEqual(bad.trace.slice(0,turn),good.trace.slice(0,turn))
  assert.deepEqual([bad.outcome,good.outcome],['loss','win'])
  console.log(name,turn,loss,bad.turn,win,good.turn)
}
