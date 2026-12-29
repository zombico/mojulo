import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resident,practiceSamples} from '../shared/cast.mjs'
import {bindBody} from '../shared/body.mjs'
import {decodeHead} from '../shared/head.mjs'
import {newCharacter,editCharacter,readCharacter,materializeCharacter,replayItem} from './character.mjs'
import {newProject,exampleProject,readProject,changeProject,attachProject,recoverProject} from './project.mjs'
const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const clone=x=>JSON.parse(JSON.stringify(x))
const worlds=json('worlds.json')
const start=exampleProject(worlds,json('../fixtures/Homecoming.json'))
const report={rejected:0,poses:0}
function reject(f){assert.throws(f);report.rejected++}
for(const [i,r] of start.characters.entries()){
 const {person}=materializeCharacter(r)
 assert.deepEqual(clone({...person,genes:person.genes??null}),{...resident(i),genes:resident(i).genes??null})
 assert.deepEqual(readCharacter(clone(r)),r)
}
const iri=start.characters[1],ref=iri.ref
let p=start
const active=()=>p.characters.find(c=>c.ref===ref)
const update=op=>p=changeProject(p,p.revision,{ref,...op})
const change=edit=>update({type:'edit',expected:active().revision,edit})
const first=materializeCharacter(iri)
assert.equal(first.item.runs,36)
assert.equal(first.item.holder,ref)
change({op:'rename',name:'Sola'})
assert.equal(p.characters[0].name,active().name)
assert.notEqual(p.characters[0].ref,active().ref)
change({op:'rename',name:'Iri'})
change({op:'dress',fit:2})
const dressed=active()
assert.deepEqual(dressed.practice,iri.practice)
assert.deepEqual(dressed.body,iri.body)
assert.equal(dressed.appearance.revision,1)
for(let i=0;i<5;i++)change({op:'practice',sample:practiceSamples()[2]})
assert.deepEqual(active().appearance,dressed.appearance)
assert.notDeepEqual(materializeCharacter(active()).person.memory,first.person.memory)
assert.deepEqual(materializeCharacter(active()).item,first.item)
change({op:'trip',job:3,runs:1})
const travelling=active(),worn=materializeCharacter(travelling).item
assert.equal(worn.runs,37)
assert.deepEqual(worn.marks.slice(0,first.item.marks.length),first.item.marks)
assert.ok(worn.marks.length>first.item.marks.length)
assert.equal(first.item.runs,36)
update({type:'move',world:'pass',slot:'Scout'})
assert.deepEqual(active(),travelling)
assert.deepEqual(p.worlds,worlds)
const reopened=readProject(clone(p))
assert.deepEqual(reopened,p)
const original=clone(start)
const file=attachProject({modules:{}},p,'pass')
assert.ok(!Object.hasOwn(file.bundle.characterProject.project.worlds[1],'checkpoint'))
assert.deepEqual(recoverProject(clone(file)),p)
const alt=changeProject(start,start.revision,{type:'import',ref,character:clone(travelling)})
assert.deepEqual(alt.characters[1],travelling)
assert.deepEqual(alt.bindings,start.bindings)
assert.deepEqual(start,original)
const blank=newProject(worlds)
const other=changeProject(blank,blank.revision,{type:'insert',character:travelling,world:'pass',slot:'Guide'})
assert.deepEqual(other.characters[0],travelling)
const initial=clone(p)
const invalid=[{type:'move',world:'pass',slot:'missing'},{type:'move',world:'west',slot:'Iva'},
 {type:'insert',character:iri,world:'pass',slot:'Guide'},{type:'import',character:iri},
 {type:'import',character:{...travelling,revision:99,practice:iri.practice}},
 {type:'import',character:{...travelling,revision:99,equipment:iri.equipment}},
 {type:'import',character:{...travelling,revision:99,appearance:{...travelling.appearance,kit:iri.appearance.kit}}},
 {type:'edit',expected:0,edit:{op:'rename',name:'Stale'}},
 {type:'handoff',to:'tp-103',expected:travelling.revision,toRevision:0}]
for(const op of invalid)reject(()=>update(op))
reject(()=>changeProject(p,p.revision-1,{type:'move',ref,world:'west',slot:'Ren'}))
for(const corrupt of [
 c=>c.body.genes[2]=NaN,c=>c.body.stride=Infinity,c=>c.practice[0].bend=null,
 c=>c.equipment.events.at(-1).holder='other',c=>c.equipment.events[0].n=-2,
 c=>c.appearance.kit.profile05=[],c=>c.format='future',c=>c.name='',c=>c.ref=null]){
 const c=clone(travelling);corrupt(c);reject(()=>readCharacter(c))
}
assert.deepEqual(p,initial)
const copy=readProject(p)
copy.characters[1].body.genes[2]=0
assert.deepEqual(p,initial)
update({type:'move',world:'west',slot:'Ren'})
update({type:'handoff',to:'tp-103',expected:travelling.revision,toRevision:0})
assert.equal(active().equipment,null)
const brann=p.characters[2],after=replayItem(brann.equipment)
assert.equal(after.holder,brann.ref)
for(const key of ['serial','runs','job','marks','parts','repairs','salt','damage'])assert.deepEqual(worn[key],after[key])
update({type:'edit',ref:brann.ref,expected:brann.revision,edit:{op:'trip',runs:1,job:0}})
assert.equal(materializeCharacter(p.characters[2]).item.runs,38)
assert.deepEqual(readProject(clone(p)),p)
const v=json('../fixtures/Converted.json')
const imported=editCharacter(iri,iri.revision,{op:'atelier',source:v,slot:1,style:0})
assert.deepEqual(imported.appearance.art,v.art[0])
assert.deepEqual(imported.appearance.kit.profile05,v.wardrobe[1].profile05)
assert.equal(imported.appearance.kit.fit,2)
const x=editCharacter(newCharacter(0),0,{op:'lineage',source:json('../fixtures/roundtrip.json')})
assert.equal(readCharacter(clone(x)).body.genes.length,8)
if(process.argv[2]){
 const heads=JSON.parse(readFileSync(process.argv[2],'utf8'))
 async function render(r){
  const m=materializeCharacter(r),data=heads[m.headSlot]
  const rig=bindBody(m.person,await decodeHead(data),data.marks)
  const frame=rig.pose({t:3.5,clip:'wait03',fast:true,art:m.art||{},balance:1,repair:true})
  const kit=frame.fit(m.kit)
  assert.ok(kit.v.every(Number.isFinite)&&frame.mesh.v.every(Number.isFinite))
  report.poses++
  return {body:frame.mesh.v.slice(),kit:kit.v.slice(),head:frame.h.head}
 }
 const a=await render(iri),b=await render(dressed),c=await render(travelling)
 assert.deepEqual(a.body,b.body)
 assert.notDeepEqual(a.kit,b.kit)
 assert.notDeepEqual(b.body,c.body)
 assert.deepEqual(c,await render(reopened.characters[1]))
 await render(imported)
 await render(x)
 await render(brann)
 report.headBefore=b.head
 report.headAfter=c.head
}
Object.assign(report,{ref,revision:travelling.revision,look:travelling.appearance.revision,practice:travelling.practice.length,wear:[first.item,worn,after].map(s=>({holder:s.holder,runs:s.runs,marks:s.marks.length,repairs:s.repairs}))})
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(reopened,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(report,null,2))
