import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {install,playCold,applyClaims}=require('./rules.js')
const src=process.env.SURVEYSRC||'./source/research/1228b'
const {createMission}=await import(src+'/src/mission.mjs')
const T=await import(src+'/../../control/public/vendor/three/three.core.min.js')
const L=require('./source.json'),books=require('./books.json')
const field=n=>new Int16Array(Uint8Array.from(fs.readFileSync(src+'/data/'+n+'.bin')).buffer)
const grid=field('height'),relief=field('relief')
const cold=visit=>{const m=createMission(T,grid,relief,visit.rules);m.restore(visit);return m}
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const snap=m=>[m.run.heat,m.run.boost,m.run.v.x]
function step(m,dt){
 const warned=!!m.run.warning
 m.update(dt,L.choice)
 return warned&&m.run.shells.some(s=>s.heavy&&s.start===m.run.time)
}
const live=cold(L.visit)
assert(step(live,L.dt))
const post=live.capture()
assert.equal(hash(post),require('./evidence/D0.json').after)
assert(!step(cold(post),L.dt))
let shifted=cold(L.visit)
assert(!step(shifted,.03));assert(step(shifted,L.dt-.03))
let dry=cold(L.visit)
dry.run.warning=null;assert(!step(dry,L.dt))
const keep=1/60
function trial(m){
 let s=m.run, unlocked=null,shots=0,hot=null,path=[]
 for(let i=1;i<=120;i++){
  const ap=s.ap
  m.update(keep,{x:.65,z:0,boost:true,fire:true})
  if(ap>s.ap)shots++
  if(!hot&&s.over>0)hot=i
  if(!unlocked&&s.empty)unlocked=i
  path.push([s.hp,s.ap,s.heat,s.boost,s.p.x,s.p.y,s.p.z,s.shells.length])
 }
 return {frames:path,shots,overheatFrame:hot,boostEmpty:unlocked,ap:s.ap,hp:s.hp}
}
const baseline=trial(cold(post)),report={baseline,lines:{}}
for(const [i,[id,b]] of Object.entries(Object.entries(books))){
 const book=install(b.rows)
 const selected=require('./desk/pilot'+(Number(i)+1)+'.json')
 assert(selected.length<=6)
 const tests=[]
 for (const path of b.paths){
  const state=playCold(book,path,true)
  assert(state)
  if(path.length){
   assert(!playCold(book,path,false))
   for(const a of book.acts.filter(x=>x.from==='pulse'))assert(!playCold(book,path.concat(a.to),true))
  }
  let m=cold(post)
  applyClaims(m.run,state.claims)
  const gauges=snap(m)
  const saved=JSON.parse(JSON.stringify({event:'RH12/0',visit:m.capture(),path,token:state.token,claims:state.claims}))
  const m2=cold(saved.visit)
  const trajectory=trial(m)
  assert.deepEqual(trial(m2),trajectory)
  const previous=path.slice(0,-1)
  const inherited=playCold(book,previous)
  for(const a of state.claims)assert(state.claims.indexOf(a)==state.claims.lastIndexOf(a))
  tests.push({path,claims:state.claims,gauges,parts:state.solids.length,win:gauges[0]===0&&gauges[2]===post.state.run.v.x,full:gauges[1]===1,trajectory})
 }
 const chosen=tests.find(t=>t.path.join()==selected.join())
 assert(chosen)
 const histories=[]
 for(const count of [4,6,8,12,18,24]){
  const q=install(b.rows.slice(0,count))
  const available=tests.filter(t=>playCold(q,t.path))
  histories.push({count,goals:available.filter(x=>x.win).length,full:available.filter(x=>x.win&&x.full).length})
 }
 const dropFirst=install(b.rows.slice(24/b.entries.length))
 report.lines[id]={chosen,tests,histories,firstLost:selected.length>0&&!playCold(dropFirst,selected)}
 console.log(id,selected.join('/'),chosen.gauges,chosen.win,chosen.full,chosen.trajectory.shots,chosen.trajectory.overheatFrame,chosen.trajectory.ap,'lost',report.lines[id].firstLost,histories.map(x=>x.full))
}
console.log('baseline',baseline.shots,baseline.overheatFrame,baseline.ap,baseline.hp)
fs.writeFileSync('trials.json',JSON.stringify(report))
for(const [id,edition] of Object.entries(books)){
 const path='saves/'+id+'.json'
 assert(fs.existsSync(path))
 const a=JSON.parse(fs.readFileSync(path))
 assert.deepEqual(a.base,L)
 assert.deepEqual(a.commands,edition.rows)
 assert.deepEqual(a.events,['RH12/0'])
 const sim=cold(L.visit)
 assert(step(sim,L.dt))
 applyClaims(sim.run,playCold(install(a.commands),a.recipe.route).claims)
 assert.equal(JSON.stringify(sim.capture()),JSON.stringify(a.visit))
 console.log('Verified saved Visit',id)
}
