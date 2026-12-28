import {transfer,quantity,spread} from '../../../world/render/material-contact.mjs'
import {DatabaseSync} from 'node:sqlite'
import {writeFileSync,openSync,writeSync,closeSync} from 'node:fs'
import assert from 'node:assert/strict'
const N=144,scale=1000000,cell=.0009
const order=['012','021','102','120','201','210']
const material=['Cedar','Slate','Copper','Indigo cloth']
const uptake=[.55,.36,.27,0]
const dispersion=[[.27,.035],[.055,.043],[.008,.008],[.11,.11]]
const drying=[.16,.38,.62,.22]
const state=['Before','Contact','Spread','Drying','Late','Dry']
const db=new DatabaseSync('contact.sqlite')
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE patches(id INTEGER PRIMARY KEY, material TEXT, uptake REAL, along REAL, across REAL, drying REAL) STRICT;
CREATE TABLE exchanges(route TEXT, step INTEGER, receiver INTEGER REFERENCES patches, sent INTEGER, donor_left INTEGER, PRIMARY KEY(route,step)) STRICT;
CREATE TABLE fields(id INTEGER PRIMARY KEY, cells BLOB) STRICT;
CREATE TABLE observation(route TEXT, offset INTEGER, stage INTEGER, patch INTEGER REFERENCES patches, amount INTEGER, field INTEGER REFERENCES fields, PRIMARY KEY(route,offset,stage,patch)) STRICT;
CREATE TABLE balance(route TEXT, offset INTEGER, stage INTEGER, stored INTEGER, air INTEGER, total INTEGER CHECK(stored+air=total), PRIMARY KEY(route,offset,stage)) STRICT;
CREATE VIEW ambiguous AS SELECT patch,stage,amount,count(distinct field) variants FROM observation GROUP BY patch,stage,amount HAVING variants>1;
BEGIN;`)
const empty=()=>new Uint32Array(N*N)
const original=empty()
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const u=(x-N/2)*cell,v=(y-N/2)*cell,r=Math.hypot(u,v),a=Math.atan2(v,u),k=a-Math.round(a/(Math.PI/3))*Math.PI/3
 const p=Math.hypot((r*Math.cos(k)-.015)/.01,r*Math.sin(k)/.0053)
 const mask=Math.max(1-Math.abs(r-.032)/.002,1-Math.abs(r-.0278)/.0013,1.7-p,(.004-r)*550)
 original[y*N+x]=Math.round(scale*Math.min(1,Math.max(0,mask))*(.91+.09*Math.cos(2*x+y)))
}
const total=quantity(original),fields=new Map(),views=[],moves=[],totals=[]
const touches=[original]
const fd=openSync('water.bin','w')
const store=db.prepare('insert into fields values(?,?)')
function intern(a) {
 const raw=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 const key=raw.toString('base64')
 if(!fields.has(key)){
  fields.set(key,fields.size);store.run(fields.get(key),raw);writeSync(fd,raw)
 }
 return fields.get(key)
}
for(let i=0;i<4;i++)db.prepare('insert into patches values(?,?,?,?,?,?)').run(i,material[i],uptake[i],...dispersion[i],drying[i])
for(const route of order)for(const offset of [-18,18]){
 let water=[empty(),empty(),empty(),original.slice()],air=0
 function record(t){
  let stored=0
  for(let m=0;m<4;m++){
   const amount=quantity(water[m]),id=intern(water[m])
   stored+=amount;views.push({route,offset,t,m,amount,id})
   db.prepare('insert into observation values(?,?,?,?,?,?)').run(route,offset,t,m,amount,id)
  }
  assert.equal(stored+air,total)
  db.prepare('insert into balance values(?,?,?,?,?,?)').run(route,offset,t,stored,air,total)
  totals.push({route,offset,t,stored,air})
 }
 record(0)
 for(let s=0;s<3;s++){
  const m=+route[s],before=quantity(water[3])
  let {from,to,moved}=transfer(water[3],water[m],uptake[m],offset)
  assert.equal(before,quantity(from)+moved)
  assert.equal(quantity(to),moved)
  water[3]=from;water[m]=to
  if(route===order[0]&&offset<0)touches.push(from)
  if(offset<0){
   db.prepare('insert into exchanges values(?,?,?,?,?)').run(route,s,m,moved,quantity(from))
   moves.push({route,s,m,moved,left:quantity(from)})
  }else assert.equal(moves.find(a=>a.route===route&&a.s===s).moved,moved)
 }
 record(1)
 for(let t=2;t<6;t++){
  for(let m=0;m<4;m++){
   for(let k=0;k<[0,0,6,10,15,1][t];k++){
    const dry=k?0:t===5?1:t===2?.025:t===3?drying[m]:Math.min(.97,1.58*drying[m])
    const next=spread(water[m],...dispersion[m],dry)
    water[m]=next.remaining;air+=next.evaporated
   }
  }
  record(t)
 }
 assert.equal(air,total)
}
closeSync(fd)
writeFileSync("touches.bin",Buffer.concat(touches.map(t=>Buffer.from(t.buffer))))
const z=empty()
assert.deepEqual(transfer(original,z,0).to,z)
assert.deepEqual(transfer(z,original,1).to,original)
assert.equal(transfer(original,z,1,N).moved,0)
assert.throws(()=>transfer(original,original,.5))
assert.throws(()=>transfer(original,z,-1))
assert.throws(()=>transfer(new Uint32Array([1]),new Uint32Array([0xffffffff]),1))
assert.throws(()=>spread(original,.4,.2,0))
assert.equal(quantity(original),total)
const ambiguous=db.prepare('select count(*) n from ambiguous').get().n
db.exec('COMMIT')
console.log({total,fields:fields.size,observations:views.length,balances:totals.length,ambiguous,route:moves.slice(0,3)})
writeFileSync('contact.json',JSON.stringify({order,material,state,views,totals,total,moves,ambiguous,N,cell,scale}))
writeFileSync('plan.txt',views.map(v=>[v.m,v.id].join(' ')).join('\n')+'\n')
db.close()
