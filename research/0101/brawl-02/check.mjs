import {players,authors,compile,match,start,withStreetGroups} from './trial.mjs'
import {marks,yard} from '../brawl-01/street.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2]||'/tmp/b02'
const tests=players.concat(await Promise.all(authors.map(async name=>({name,fighter:0,...(await import('../brawl-01/'+name+'-revision.mjs')).default}))))
const crowds=authors.map(name=>{
 const read=which=>JSON.parse(readFileSync(new URL(name+'-'+which+'.json',import.meta.url)))
 return {name,first:read('first'),final:read('final')}
})
const {contacts}=withStreetGroups(yard,{marks,crowds,players:tests.map(p=>({...p,name:p.name[0].toUpperCase()+p.name.slice(1)}))})
assert.deepEqual(contacts.studies[0].rows.map(r=>r.control.hash),['399fd3bd','3e0658c8','370c248b','127cfbcc','850211d9','65ce503e'])
const results=[]
for(const [k,{name,final:spec}] of crowds.entries()){
 const {rows,plans}=contacts.studies[k]
 for(const patch of [{attackers:3},{hp:50},{members:[]},{plan:[{pattern:'custom'}]},{respond:{...spec.respond,on:'input'}}])
  assert.throws(()=>compile({...spec,...patch}),/street plan/)
 for(const [i,{play,control,revision,fixed,off,same}] of rows.entries()){
  const p=tests[i]
  let peak=0
  const repeat=match(p,plans.play,play.inputs,room=>{
   const orders=Object.values(room.mind.order.orders)
   peak=Math.max(peak,orders.filter(o=>o.permit).length)
   assert(peak<=spec.attackers)
  })
  assert(peak>0)
  assert.deepEqual(play,repeat)
  assert.deepEqual(fixed.inputs,control.inputs)
  const trigger=play.changes.find(c=>c[2])?.[2]
  if(trigger){
   assert.deepEqual(off.inputs.slice(0,trigger),play.inputs.slice(0,trigger))
   assert.deepEqual(off.contacts.filter(c=>c.frame<=trigger),play.contacts.filter(c=>c.frame<=trigger))
  }else assert.equal(off.hash,play.hash)
  results.push([name,contacts.challengers[i].label,...[control,revision,play,fixed,off,same].map(r=>(r.clear||'-')+'/'+r.loss[0]),trigger||'-'])
 }
}
for(const p of tests)assert(!start(p.fighter).mind.order)
const spec=crowds[0].final
for(const role of [{motivation:'guard',aggressiveness:'bold',radius:1},{motivation:'hunt',aggressiveness:'defensive'}]){
 const plan=compile({...spec,members:spec.members.map(()=>role)})
 match(tests[0],plan,null,room=>{
  if(room.s.f===1)for(const o of Object.values(room.mind.order.orders)){
   assert(!o.permit && Number.isFinite(o.x) && Number.isFinite(o.z))
   assert.equal(o.home,role.motivation==='guard')
  }
 })
}
assert(match(tests[0],compile({...spec,respond:{...spec.respond,on:'loss'}})).changes.some(c=>c[2]===120))
const report=['crowd,player,B01,draft,final,fixed,noResponse,uniform,trigger',...results.map(row=>row.join(','))].join('\n')+'\n'
assert.equal(report,readFileSync(new URL('./results.csv',import.meta.url),'utf8'))
console.log(report)
writeFileSync(out+'/results.csv',report)
writeFileSync(out+'/contacts.json',JSON.stringify(contacts))
