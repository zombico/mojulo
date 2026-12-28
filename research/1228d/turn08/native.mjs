import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from '../gem/source/control/public/vendor/three/three.core.min.js'
import {createMission} from '../gem/source/research/1228b/src/mission.mjs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url),{install,playCold,applyClaims}=require('../gem/rules.js')
const text=x=>fs.readFileSync(x,'utf8'), json=x=>JSON.parse(text('../gem/'+x)), hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const src=json('source.json'),old=json('books.json').relay,book=install(old.rows)
const field=n=>new Int16Array(Uint8Array.from(fs.readFileSync('../gem/source/research/1228b/data/'+n+'.bin')).buffer)
const h=field('height'),r=field('relief')
const cold=v=>{let m=createMission(T,h,r,v.rules);m.restore(v);return m}
function cross(m){let warn=!!m.run.warning;m.update(src.dt,src.choice);return warn&&m.run.shells.filter(s=>s.heavy&&s.start===m.run.time).length===1}
const m=cold(src.visit);assert(cross(m));const release=m.capture()
assert.equal(hash(release),json('evidence/D0.json').after)
assert(!cross(cold(release)));const dry=cold(src.visit);dry.run.warning=null;assert(!cross(dry))
const fxList=['cool','charge','cool','brake','charge','charge','charge','brake']
function signature(s){
 assert(s.solids.length&&s.solids.every(x=>x.anchor===s.solids[0].anchor))
 return (s.solids[0].anchor=='west'?8:0)+s.claims.reduce((a,b)=>a+({brake:4,cool:2,charge:1})[b],0)
}
const jobs=old.paths.slice(1).map((path,i)=>{let s=playCold(book,path);assert(!s.claims.includes(fxList[i]));return {path,t:signature(s),fx:fxList[i],name:s.token,side:s.solids[0].anchor}})
const base=jobs.map(j=>j.t)
assert.deepEqual(base,[0,12,4,1,2,14,6,3])
function summary(m){
 const gauges=[m.run.heat,m.run.boost,m.run.v.x,m.run.v.z],trace=[];let hits=0,hot=0
 for(let i=1;i<=120;i++){let ap=m.run.ap;m.update(1/60,{x:.65,z:0,boost:true,fire:true});const s=m.run
 if(ap>s.ap)hits++;if(!hot&&s.over>0)hot=i
 trace.push([s.hp,s.ap,s.heat,s.boost,s.p.x,s.p.y,s.p.z,s.shells.length])}
 return {gauges,hits,hot,ap:m.run.ap,hp:m.run.hp,boost:m.run.boost,trace:hash(trace)}
}
const kit=json('out.json').designs[0]
const models=[]
for(const name of ['base','paint','idler','pawl','both']){
 const rows=structuredClone(old.rows)
 if(name==='paint')rows[1][4]='48C2BC'
 const pawl=name==='pawl'||name==='both',idler=name==='idler'||name==='both'
 if(idler){
   rows[16]=['act','Cast out the port idler','pulse','port_idler','none']
   rows[17]=['part','+port_idler','west','ring','CFC6A4',0,0,1.12,3,3,.67,0]
 }
 if(pawl){
   rows[2][2]='rim_inducted';rows[2][1]='Brake after filling boost'
   const chunk=rows.splice(2,2);rows.splice(4,0,...chunk)
 }
 const b=install(rows);assert.deepEqual(b.reject,[])
 const paths=old.paths.map(p=>idler&&p.at(-1)==='dynamo_live'?['port_idler']:pawl&&p.at(-1)==='rim_locked'?['freewheel','rim_inducted','rim_locked']:p)
 const list=jobs.map((j,i)=>{
   const path=paths[i+1],pre=playCold(b,path),t=signature(pre)
   assert.equal(t,pawl&&i===2?5:idler&&i===7?8:j.t)
   const add=structuredClone(kit[i].add), token='eight_'+t
   if(idler&&i===7){
    add[0][2]='port_idler'
    for(const a of add.slice(1)){a[2]='west';a[5]-=1;a[6]-=.62}
   }
   add[0][3]=token;add[1][1]=add[2][1]=token
   const patched=install(rows.concat(add),27);assert.deepEqual(patched.reject,[])
   for(const p of paths)assert.deepEqual(playCold(patched,p),playCold(b,p))
   const route=path.concat(token),post=playCold(patched,route)
   assert(post);assert(!playCold(patched,route,false));assert(!playCold(patched,route.concat(token)))
   assert.deepEqual(post.claims,pre.claims.concat(j.fx))
   assert.equal(post.solids.filter(p=>p.when===token).length,2)
   assert(!playCold(install([...rows,...add,['act','Duplicate',token,'double',j.fx]],28),route.concat('double')))
   const a=cold(release),z=cold(release)
   applyClaims(a.run,pre.claims);applyClaims(z.run,post.claims)
   const saved=z.capture(),back=cold(JSON.parse(JSON.stringify(saved)))
   assert.deepEqual(back.capture(),saved)
   const before=summary(a),after=summary(z);assert.deepEqual(after,summary(back))
   const expect=before.gauges.slice()
   if(j.fx==='cool')expect[0]=0
   if(j.fx==='charge')expect[1]=1
   if(j.fx==='brake')expect[2]=expect[3]=0
   assert.deepEqual(after.gauges,expect);assert.notDeepEqual(before.gauges,expect)
   return {...j,name:pre.token,side:pre.solids[0].anchor,t,path,add,route,before,after}
 })
 assert.equal(new Set(list.map(j=>j.t)).size,8)
 models.push({name,rows,jobs:list})
}
fs.writeFileSync('worlds.json',JSON.stringify(models))
console.log('Passed all',models.length*8,'native jobs and save/restore trials')
