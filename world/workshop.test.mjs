import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {workshopWorld,createWorld,openWorld,constitute,wharfWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
const root=mkdtempSync(join(tmpdir(),'workshop-'))
let index=0
function sample(change=()=>{}){
  const d=workshopWorld()
  change(d,d.cosmos.materials)
  return createWorld(join(root,String(++index)),d)
}
const spin=(w,limit)=>w.act({op:'spin',limit}).context.cosmos
try{
  const w=sample(),dir=join(root,'1')
  const flipped=sample((d,m)=>{m.Bran.strength=7;m.Grain.strength=1})
  assert.deepEqual(w.current,flipped.current)
  assert.deepEqual(w.constitution.teachers,[])
  assert.ok(!JSON.stringify(w.constitution).includes('Beans+Grain'))
  assert.deepEqual(spin(w,3),spin(flipped,3))
  assert.equal(spin(flipped,1).techniques[0].trade,'Beans+Bran')
  const failed=spin(w,1)
  assert.equal(failed.history[3].units,0)
  assert.deepEqual(failed.techniques,[])
  const invented=spin(w,1)
  assert.equal(invented.techniques[0].trade,'Beans+Grain')
  assert.equal(invented.next.op,'instruct')
  assert.equal(w.perspective('Bea').techniques.length,0)
  assert.throws(()=>w.act(invented.next))
  assert.throws(()=>w.act({op:'teach',from:'Iva',to:'Bea',question:'Beans+Grain'}))
  const taught=spin(w,1)
  assert.deepEqual(taught.stock,invented.stock)
  assert.equal(taught.techniques[1].from,'Iva')
  assert.equal(taught.techniques[1].uses,0)
  assert.deepEqual(openWorld(dir).current,w.current)
  const snap=checkpoint(dir)
  for(const patch of [{who:'Ren'},{to:'Iva'},{trade:'Beans+Bran'},{lesson:false},{units:1}]){
    const bad=structuredClone(snap)
    Object.assign(bad.work[5],patch)
    assert.throws(()=>importWorld(join(root,'bad'),bad))
  }
  const copy=importWorld(join(root,'return'),snap)
  const d=copy.constitution
  d.inhabitants.Iva.has=[]
  copy.edit(d)
  const independent=spin(copy,1)
  assert.equal(independent.history.at(-1).who,'Bea')
  assert.equal(independent.history.at(-1).units,1)
  assert.equal(copy.perspective('Bea').techniques[0].uses,1)
  const end=spin(w,24)
  assert.equal(end.history.filter(e=>e.lesson).length,1)
  assert.deepEqual(spin(sample(),24),end)
  assert.equal(spin(sample((d,m)=>{m.Grain.strength=2}),24).techniques.length,0)
  const blocked=sample(d=>{
    d.embodiment={bodies:wharfWorld().embodiment.bodies,initial:{Iva:'Full',Bea:'OneHand',Ren:'Full'},
      controls:[{at:'Workshop',op:'learn',distance:.55,hands:2,skill:null}]}
  })
  assert.equal(spin(blocked,5).teaching.length,0)
  blocked.act({op:'fit',who:'Bea',body:'Full'})
  assert.equal(spin(blocked,1).techniques[1].from,'Iva')
  // After practice, Bea can pass the method on while Iva cannot teach.
  const relay=sample()
  spin(relay,7)
  const third=relay.constitution
  third.inhabitants.Sol={at:'Workshop',has:['Beans','Grain']}
  third.cosmos.households.Sol={capacity:8,start:8}
  third.embodiment={bodies:wharfWorld().embodiment.bodies,
    initial:{Iva:'OneHand',Ren:'Full',Bea:'Full',Sol:'Full'},
    controls:[{at:'Workshop',op:'teach',distance:.55,hands:2,skill:null}]}
  relay.edit(third)
  assert.equal(spin(relay,1).techniques.find(m=>m.who==='Sol').from,'Bea')
  assert.equal(spin(relay,1).history.at(-1).who,'Sol')
  const invalid=workshopWorld()
  invalid.cosmos.materials.Beans.strength=11
  assert.throws(()=>constitute(invalid))
  console.log('PASS invention, hidden effects, teaching, independent use, body constraints, return and replay')
}finally{rmSync(root,{recursive:true,force:true})}
