import assert from 'node:assert/strict'
import {study,read,get} from './study.mjs'
import {compute,revise} from './model.mjs'
import {envelope} from './archive/changeover.mjs'

const {products,changes,pairs,tally,discrepancies}=study()
assert.deepEqual(discrepancies,[])
assert.deepEqual(tally,{retain:16,revise:19,open:10,baseline:45,revision:45,status:45})
const b2=get('archive/b2'),board=products.d4.parts.board
assert.deepEqual(b2.packages.board.size.slice(0,2),[board.width,board.length])
assert.equal(b2.lidTravel.at(-1).mm,board.lidTest)

const [header,...rows]=read('archive/Compression.csv').trim().split(/\r?\n/).map(row=>row.split(','))
assert.equal(rows.length,20)
const rounded=x=>Math.round(x*10)/10
for(const [i,gap] of [70,60,50,40].entries()){
  const column=k=>rows.slice(5*i,5*i+5).map(row=>Number(row[header.indexOf(k)]))
  assert.deepEqual([rounded(column('thickness').reduce((a,b)=>a+b)),rounded(Math.max(...column('strain'))*100)],
    products.folder.parts.trials.settings[gap])
}

const values=group=>group.flat().map(r=>r.value)
const margins={d4:[6,-2],folder:[16,-4],keeper:[20,-10]}
for(const [id,base] of Object.entries(products)){
  const before=structuredClone(base)
  const edit=changes[id],part=edit.part,next=revise(base,edit)
  assert.equal(next.intent,base.intent)
  assert.equal(next.parts[part].id,base.parts[part].id)
  assert.deepEqual(Object.keys(base.parts).filter(k=>base.parts[k]!==next.parts[k]),[part])
  for(const set of [{id:'replacement'},{width:-1},{width:Infinity},{alien:1}]){
    assert.throws(()=>revise(base,{part,set}))
  }
  const a=pairs[id].reference.result,b=pairs[id].trial.result
  assert.deepEqual([a[3][0].value,b[3][0].value],margins[id])
  assert.ok(b[1][0].value>0)
  const samples={d4:{width:[46,48,54],focal:[50,115],demand:[15,22]},
    folder:{width:[320,356,382],gap:[40,50,60,70],demand:[20,45]},
    keeper:{width:[725,800,835],reach:[96,110,128],demand:[0,14]}}[id]
  const variants=[base,next]
  for(const [key,choices] of Object.entries(samples)){
    for(const value of choices)variants.push(revise(next,{part,set:{[key]:value}}))
  }
  for(const variant of variants){
    const live=compute(id,variant,a)
    assert.deepEqual(values(live),values(compute(id,variant)))
    assert.equal(live[3][2].status,'open')
    if(id==='keeper'){
      const {carrier,head}=variant.parts
      const e=envelope({...carrier,...head})
      assert.deepEqual(values(live[4]),[e.front,+e.feasible,e.bladeGap])
      assert.equal(live[1][1].value,e.toeGap)
    }
  }
  assert.deepEqual(base,before)
}
const d4=pairs.d4.trial.result
const resized=revise(revise(products.d4,changes.d4),{part:'camera',set:{width:46}})
const run=compute('d4',resized,d4)
assert.equal(run[3][0].value,2)
assert.equal(run[2][0].value,-3)
assert.deepEqual(run.flat().filter(x=>x.status==='revise').map(x=>x.paths.find(p=>p.endsWith('.width')&&p.startsWith('camera'))),Array(3).fill('camera.width'))
const optics=compute('d4',revise(resized,{part:'camera',set:{focal:75}}),run)
assert.deepEqual(optics.map(g=>g.filter(x=>x.status==='revise').length),[0,0,0,0,2])
console.log('Product Designer 01 · 3 pairs replayed, 45 reviews matched per round, 19 revised / 16 retained / 10 open. Archive and custom edit controls passed.')
