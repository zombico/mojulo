import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inheritanceWorld,createWorld,openWorld,constitute,wharfWorld} from './index.mjs'
import {checkpoint} from './host.mjs'
import {importWorld} from './restore.mjs'
const root=mkdtempSync(join(tmpdir(),'inheritance-'))
let index=0
function sample(change=()=>{}){
  const d=inheritanceWorld()
  change(d,d.cosmos)
  return createWorld(join(root,String(++index)),d)
}
const spin=(w,limit=1)=>w.act({op:'spin',limit}).context.cosmos
const split=(w,lot)=>w.act({op:'split',lot}).context.cosmos
const away=w=>{
  const d=w.constitution
  d.inhabitants.Iva.at='Harbour'
  w.edit(d)
}
const mass=c=>c.inventory.reduce((n,a)=>n+a.mass,0)
try{
  const w=sample(),dir=join(root,'1')
  const first=spin(w)
  assert.equal(mass(first),3)
  assert.equal(first.inventory.find(a=>a.id==='P1').strength,11)
  away(w)
  const snap=checkpoint(dir)
  const back=importWorld(join(root,'return'),snap)
  assert.ok(!back.current.context.nearby.includes('Iva'))
  assert.deepEqual(back.perspective('Bea').techniques,[])
  const second=spin(back)
  assert.deepEqual(second,spin(openWorld(dir)))
  const [p]=second.inventory
  assert.equal(p.maker,'Bea')
  assert.equal(p.generation,2)
  assert.deepEqual(p.parents,['Honey#1','P1'])
  assert.equal(p.strength,20)
  assert.equal(p.mass,3)
  assert.equal(second.objects.find(a=>a.id==='P1').maker,'Iva')
  assert.deepEqual(back.current.context.skills,['Honey'])
  assert.equal(back.perspective('Bea').techniques.length,1)
  assert.throws(()=>split(back,'P1'))
  const end=spin(back)
  assert.equal(end.stock.Ren,2)
  assert.equal(end.inventory.length,0)
  assert.throws(()=>split(back,'P2'))
  assert.deepEqual(spin(back),end)
  const intact=openWorld(dir)
  const parents=split(intact,'P2')
  assert.deepEqual(parents.inventory,first.inventory)
  assert.equal(mass(split(intact,'P1')),3)
  assert.throws(()=>split(intact,'P1'))
  assert.equal(spin(intact).history.length,4)
  for(const patch of [{trade:'make Grain#1 Grain#1'},{trade:'make P1 Beans#1'},{units:1},{who:'Ren'}]){
    const fake=structuredClone(snap)
    Object.assign(fake.work[0],patch)
    assert.throws(()=>importWorld(join(root,'bad'),fake))
  }
  const empty=sample()
  away(empty)
  assert.equal(spin(empty).history.length,0)
  const changed=sample((d,c)=>c.materials.Honey.strength=1)
  spin(changed)
  away(changed)
  assert.equal(spin(changed,24).stock.Ren,1)
  const deep=sample((d,c)=>{
    d.capabilities.push('Salt')
    c.materials.Honey.strength=5
    c.materials.Salt={strength:5,cost:'Thirst',relieves:'Fatigue'}
    d.inhabitants.Sol={at:'Harbour',has:['Salt']}
    c.households.Sol={capacity:3,start:3}
    c.inventory.Salt={quantity:1,owner:'Sol'}
  })
  spin(deep)
  away(deep)
  spin(deep)
  const arrived=deep.constitution
  arrived.inhabitants.Sol.at='Mill'
  deep.edit(arrived)
  const third=spin(deep)
  assert.equal(third.inventory[0].generation,3)
  assert.equal(third.inventory[0].mass,4)
  assert.equal(third.inventory[0].strength,21)
  const lesson=sample((d,c)=>{
    for(const name of ['Grain','Beans'])c.inventory[name]={quantity:1,owner:null}
    d.inhabitants.Bea.has=['Grain','Beans']
    delete c.inventory.Honey
  })
  spin(lesson)
  split(lesson,'P1')
  assert.equal(spin(lesson).techniques[1].from,'Iva')
  assert.equal(spin(lesson).techniques[1].uses,1)
  const short=sample(d=>{
    d.embodiment={bodies:wharfWorld().embodiment.bodies,initial:{Iva:'Full',Bea:'OneHand',Ren:'Full'},
      controls:[{at:'Mill',op:'work',distance:.55,hands:2,skill:null}]}
  })
  spin(short)
  away(short)
  assert.equal(spin(short).history.length,1)
  assert.throws(()=>split(short,'P1'))
  const invalid=inheritanceWorld()
  invalid.cosmos.inventory.Honey.quantity=-1
  assert.throws(()=>constitute(invalid))
  console.log('PASS finite lots, absent inventor, nested reuse, decomposition, teaching, physical gates and replay')
}finally{rmSync(root,{recursive:true,force:true})}
