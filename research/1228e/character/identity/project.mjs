// A project owns the bindings. The native runtime still owns each checkpoint.
import {validRef,newCharacter,readCharacter,editCharacter,passItem} from './character.mjs'
const format='mojulo.character-project.1'
function check(ok,msg){if(!ok)throw Error(msg)}
function revision(n){return Number.isSafeInteger(n)&&n>=0}
function unique(list){
 const seen=new Set(list)
 check(list.length===seen.size,'Duplicate reference or occupied slot')
}
export function readProject(value){
 const p=structuredClone(value)
 check(p?.format===format&&revision(p.revision)&&Array.isArray(p.worlds)&&p.worlds.length&&Array.isArray(p.characters)&&Array.isArray(p.bindings),'Invalid project')
 const map=new Map()
 for(const w of p.worlds){
  const c=w.checkpoint
  check(validRef(w.ref)&&typeof w.name==='string'&&w.name.length<=60&&c?.format==='mojulo-local-1'&&revision(c.tick)&&revision(c.authorRevision)&&c.definition?.inhabitants&&Object.hasOwn(c.definition.inhabitants,c.definition.resident),'Missing world or checkpoint')
  map.set(w.ref,c.definition.inhabitants)
 }
 unique(p.worlds.map(w=>w.ref))
 p.characters=p.characters.map(readCharacter)
 const refs=p.characters.map(r=>r.ref)
 unique(refs)
 unique(p.characters.map(r=>r.appearance.ref))
 unique(p.characters.flatMap(r=>r.equipment?[r.equipment.serial]:[]))
 check(p.bindings.length===refs.length,'Unbound character')
 for(const b of p.bindings){
  check(refs.includes(b.ref)&&map.has(b.world)&&validRef(b.slot)&&Object.hasOwn(map.get(b.world),b.slot),'Missing character or local slot')
 }
 unique(p.bindings.map(b=>b.ref))
 unique(p.bindings.map(b=>JSON.stringify([b.world,b.slot])))
 return p
}
export function newProject(worlds){
 return readProject({format,revision:0,worlds,characters:[],bindings:[]})
}
export function changeProject(before,expected,op){
 const p=readProject(before)
 check(expected===p.revision,'Stale project revision')
 const ix=p.characters.findIndex(r=>r.ref===op.ref)
 const current=p.characters[ix]
 const binding=p.bindings.find(b=>b.ref===op.ref)
 switch(op.type){
 case 'insert':
  p.characters.push(readCharacter(op.character))
  p.bindings.push({ref:op.character.ref,world:op.world,slot:op.slot})
  break
 case 'import':{
  const next=readCharacter(op.character)
  check(current&&next.ref===current.ref&&next.appearance.ref===current.appearance.ref,'Mismatched identity')
  check(next.revision>current.revision&&next.appearance.revision>=current.appearance.revision,'Stale or conflicting import')
  check(next.appearance.revision>current.appearance.revision||JSON.stringify(next.appearance)===JSON.stringify(current.appearance),'Conflicting appearance')
  const prefix=(past,future)=>future&&JSON.stringify(past)===JSON.stringify(future.slice(0,past.length))
  check(prefix(current.practice,next.practice),'Divergent practice history')
  if(current.equipment)check(prefix(current.equipment.events,next.equipment?.events),'Divergent equipment history')
  p.characters[ix]=next
  break
 }
 case 'edit':
  check(current,'Missing character')
  p.characters[ix]=editCharacter(current,op.expected,op.edit)
  break
 case 'handoff':{
  const dest=p.characters.findIndex(r=>r.ref===op.to)
  check(current&&dest>=0&&binding.world===p.bindings.find(b=>b.ref===op.to).world,'Different worlds or missing recipient')
  const pair=passItem(current,p.characters[dest],op.expected,op.toRevision)
  p.characters[ix]=pair[0]
  p.characters[dest]=pair[1]
  break
 }
 case 'move':
  check(binding,'Missing binding')
  Object.assign(binding,{world:op.world,slot:op.slot})
  break
 case 'checkpoint':{
  const w=p.worlds.find(w=>w.ref===op.world)
  check(w&&op.value.tick>=w.checkpoint.tick&&op.value.authorRevision>=w.checkpoint.authorRevision,'Stale checkpoint')
  w.checkpoint=op.value
  break
 }
 default:throw Error('Unknown project edit')
 }
 p.revision++
 return readProject(p)
}
export function exampleProject(worlds,route){
 let p=newProject(worlds)
 for(const [i,slot] of ['Iva','Ren','Bea'].entries()){
  const character=newCharacter(i,['tp-101','tp-102','tp-103'][i])
  p=changeProject(p,p.revision,{type:'insert',character,world:'west',slot})
 }
 return changeProject(p,p.revision,{type:'edit',ref:'tp-102',expected:0,edit:{op:'receive04',route,holders:['courier-a','courier-r','courier-e','tide-crab']}})
}
// Split off only the active checkpoint so a native save never leaves a stale second copy.
export function attachProject(bundle,value,active){
 const p=readProject(value)
 check(!Object.hasOwn(bundle,'characterProject'),'Already attached')
 const w=p.worlds.find(w=>w.ref===active)
 check(w,'Unknown active world')
 const checkpoint=w.checkpoint
 delete w.checkpoint
 return {bundle:{...bundle,characterProject:{active,project:p}},checkpoint}
}
export function recoverProject({bundle,checkpoint}){
 const {active,project}=bundle.characterProject
 const p=structuredClone(project)
 const w=p.worlds.find(w=>w.ref===active)
 check(w&&!Object.hasOwn(w,'checkpoint'),'Invalid active world')
 w.checkpoint=checkpoint
 return readProject(p)
}
