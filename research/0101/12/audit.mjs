// Node 24. Enumerate distinct decision states, retaining the multiplicity of
// paths to each one. Derive the inputs from the actual visit, never the notes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rehearseChoices} from '../../../control/lib/world/choices.js'
const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const visit=load('visit.json')
assert.equal(visit.length,6)
let turns=0,trials=0
for(const {args,endings} of visit.filter(row=>row.tool==='run_experiment_sweep')){
  const {results}=rehearseChoices(args.play)
  assert.deepEqual(results.map(t=>[t.turn,t.outcome]),endings)
  trials+=results.length
  turns+=results.reduce((n,t)=>n+t.turn,0)
}
console.log({trials,turns})
const {play}=load('mill.json')
assert.deepEqual(play,visit.at(-1).args.play)
assert.deepEqual(rehearseChoices(play).results,load('traces.json'))
const {rules,locations}=play
// Only merge complete states, including time. This game exposes every variable.
assert.deepEqual([...rules.see].sort(),Object.keys(rules.initial).sort())
function paths(at){
  const memo=new Map()
  function walk(prefix,state){
    const id=JSON.stringify([prefix.length,state])
    if(memo.has(id))return memo.get(id)
    const branch={wins:[],loss:0}
    const trials=[...rules.actions].map(k=>({at,keys:prefix+k}))
    for(const r of rehearseChoices({...play,trials}).results){
      const key=r.keys.at(-1)
      if(r.outcome==='loss')branch.loss++
      else if(r.outcome==='win')branch.wins.push(key)
      else{
        assert.equal(r.outcome,'open')
        const next=walk(r.keys,r.trace.at(-1))
        branch.loss+=next.loss
        for(const suffix of next.wins)branch.wins.push(key+suffix)
      }
    }
    memo.set(id,branch)
    return branch
  }
  const {wins,loss}=walk('',{...rules.initial,...locations[at]})
  wins.sort((a,b)=>a.length-b.length)
  return {at,wins,loss,states:memo.size}
}
const rows=Object.keys(locations).map(paths)
console.table(rows.map(({at,wins,loss,states})=>({at,states,wins:wins.length,loss,
  shortest:wins[0],noWait:wins.filter(s=>!s.includes('.')).length})))
const all=rows.flatMap(row=>row.wins)
const common=all.find(keys=>rows.every(row=>row.wins.some(win=>keys.startsWith(win))))
console.log({common})
assert.equal(common,undefined)
assert.ok(all.every(keys=>keys.includes('.')))
assert.deepEqual(rows.map(r=>[r.wins.length,r.loss]),[[58,5265],[73,6222],[15,757],[5,230]])
function run(at,keys,model=play){
  return rehearseChoices({...model,trials:[{at,keys}]}).results[0]
}
// Start from the identical observation. Only the sixth decision changes.
const slip=run('stair','..PC.P.PC')
const avoid=run('stair','..PC.B.PC')
assert.deepEqual(slip.trace.slice(0,6),avoid.trace.slice(0,6))
assert.deepEqual([slip.outcome,slip.turn,slip.trace.at(-1).fault],['loss',6,3])
assert.deepEqual([avoid.outcome,avoid.turn],['win',9])
assert.equal(run('stair','..PC.PC').outcome,'loss')
assert.equal(run('later','..PC.PC').outcome,'win')
const late='B..P...PC.PC'
assert.equal(run('stair',late).outcome,'win')
assert.equal(run('stair',late,{...play,locations:{stair:{light:11}}}).outcome,'loss')
// Only read starting ground. Sidestep the wheel entirely. Also try all
// phases at each station, including combinations outside the original brief.
for(let ground=0;ground<3;ground++)for(let wheel=0;wheel<3;wheel++){
  const keys='B'.repeat(2-ground)+'..PC.PC'
  const r=run('probe',keys,{...play,locations:{probe:{ground,wheel}}})
  assert.equal(r.outcome,'win')
}
console.log('PASS · wait, spray, retreat, dusk and a policy that ignores the wheel')

// Replay the previous study's content unchanged using the native evaluator.
const prior=load('../11/visit.json')
let book,count=0
for(const {request:q,reply} of prior){
  if(q.book)book=q.book
  if(q.set)book={...book,...q.set}
  const {rules,locations}=book
  const {results}=rehearseChoices({rules,locations,trials:q.trials})
  const expected=reply.results.map(({trace,see,...rest})=>({...rest,trace:trace.map(row=>
    Object.fromEntries(see.map((n,i)=>[n,row[i]])))}))
  assert.deepEqual(results,expected)
  count+=results.length
}
assert.equal(count,49)
console.log('PASS · all prior visit traces agree, including both revisions')
