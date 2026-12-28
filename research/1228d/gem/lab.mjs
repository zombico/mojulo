import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from './source/control/public/vendor/three/three.core.min.js'
import {createMission} from './source/research/1228b/src/mission.mjs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url),{install,playCold,applyClaims}=require('./rules.js')
const text=x=>fs.readFileSync(x,'utf8'), json=x=>JSON.parse(text(x)), hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const src=json('source.json'),old=json('books.json').relay,book=install(old.rows)
const field=n=>new Int16Array(Uint8Array.from(fs.readFileSync('source/research/1228b/data/'+n+'.bin')).buffer)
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
const authors=json('desk/engravings.json'), programs=['one','two','three'].map(n=>Function(text('desk/'+n+'.js')+';return craft')())
const weight=x=>x.toString(2).replaceAll('0','').length, parity=x=>weight(x)%2
function engrave(layout,masks){return masks.map(a=>[a,layout.reduce((v,t,i)=>v+(parity(a&t)<<i),0)])}
function summary(m){
 const gauges=[m.run.heat,m.run.boost,m.run.v.x,m.run.v.z],trace=[];let hits=0,hot=0
 for(let i=1;i<=120;i++){let ap=m.run.ap;m.update(1/60,{x:.65,z:0,boost:true,fire:true});const s=m.run
 if(ap>s.ap)hits++;if(!hot&&s.over>0)hot=i
 trace.push([s.hp,s.ap,s.heat,s.boost,s.p.x,s.p.y,s.p.z,s.shells.length])}
 return {gauges,hits,hot,ap:m.run.ap,hp:m.run.hp,boost:m.run.boost,trace:hash(trace)}
}
const checked=new Map()
function native(j,p){
 const key=JSON.stringify([j.t,p.label,p.parts]);if(checked.has(key))return checked.get(key)
 const target='gem_'+j.t,route=j.path.concat(target),add=[['act',p.label,j.name,target,j.fx]]
 assert.equal(p.parts.length,2)
 for(let [shape,tint,x,y,z,w,h,d,roll] of p.parts){
 assert(Math.abs(x)<=1&&Math.abs(y)<=1&&z>=0&&z<=1&&w>=.1&&w<=1.8&&h>=.1&&h<=1.8&&d>=.1&&d<=.6)
 add.push(['part',target,j.side,shape,tint,x+(j.t&8?0:1),y+(j.t&8?0:.62),z+2.4,w,h,d,roll])
 }
 const rows=old.rows.concat(add),changed=install(rows,27);assert.deepEqual(changed.reject,[])
 for(const path of old.paths)assert.deepEqual(playCold(changed,path),playCold(book,path))
 const before=playCold(book,j.path),after=playCold(changed,route)
 assert(after);assert(!playCold(changed,route,false));assert(!playCold(changed,route.concat(target)))
 assert.deepEqual(after.claims,before.claims.concat(j.fx));assert.equal(after.solids.filter(s=>s.when===target).length,2)
 const check=install(rows.concat([['act','Repeat benefit',target,'duplicate',j.fx]]),28)
 assert(!playCold(check,route.concat('duplicate')))
 const a=cold(release),b=cold(release);applyClaims(a.run,before.claims);applyClaims(b.run,after.claims)
 const saved=b.capture(),again=cold(JSON.parse(JSON.stringify(saved)));assert.deepEqual(again.capture(),saved)
 const results={before:summary(a),after:summary(b),add,route}
 assert.deepEqual(summary(again),results.after)
 let expected=[...results.before.gauges]
 if(j.fx==='cool')expected[0]=0
 if(j.fx==='charge')expected[1]=1
 if(j.fx==='brake')expected[2]=expected[3]=0
 assert.deepEqual(results.after.gauges,expected);assert.notDeepEqual(results.before.gauges,expected)
 checked.set(key,results);return results
}
let seed=122806
function shuffle(){
 const a=base.slice()
 for(let i=7;i>=1;i--){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const j=Math.floor(seed/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const seen=new Set(),layouts=[]
while(layouts.length<256){let a=shuffle();if(!seen.has(a.join())){layouts.push(a);seen.add(a.join())}}
const trials=[]
function test(glyph,live,j,k,program){
 let n=0
 const p=program(j.t,j.fx,glyph,k,i=>{assert(Number.isInteger(i)&&i>=0&&i<8&&++n<=k);return live[i]})
 const pass=live[p.at]===j.t
 if(pass)native(j,p)
 return [Number(pass),n]
}
function classes(list,cuts){
 const counts={}
 for(let t of list){const key=cuts.map(a=>parity(t&a)).join('');counts[key]=(counts[key]||0)+1}
 return Object.values(counts)
}
const ceiling=(c,k)=>c.reduce((x,n)=>x+Math.min(n,k+1),0)
for(let e=0;e<3;e++)for(let s=0;s<3;s++)for(let length=0;length<=4;length++)for(let k=0;k<=3;k++){
 let pass=0,reads=0,total=0
 const cuts=authors[e].cuts.slice(0,length),groups=classes(base,cuts)
 for(let layout of layouts){
 const glyph=engrave(layout,cuts)
 for(let job of jobs){let [a,b]=test(glyph,layout,job,k,programs[s]);pass+=a;reads+=b;total++}
 }
 assert.equal(pass,layouts.length*ceiling(groups,k))
 trials.push({engraver:e+1,successor:s+1,bits:12*length,k,pass,total,reads,groups})
}
const census=[]
for(let n=0;n<=4;n++){
 let subsets=0,perfect=[0,0,0,0],best=[0,0,0,0]
 function rec(prefix,last){
 if(prefix.length<n){for(let a=last+1;a<=15;a++)rec(prefix.concat(a),a);return}
 subsets++;let groups=classes(base,prefix)
 for(let k=0;k<=3;k++){let score=ceiling(groups,k);best[k]=Math.max(best[k],score);if(score===8)perfect[k]++}
 }
 rec([],0);census.push({n,subsets,perfect,best})
}
const transfer=[]
// Held-out change: move the skid pawl below induction. Only its signature changes, from 4 to 5.
const altRows=structuredClone(old.rows)
altRows[2][2]='rim_inducted'
altRows[2][1]='Brake after filling boost'
const moved=altRows.splice(2,2);altRows.splice(4,0,...moved)
const altBook=install(altRows);assert.equal(altBook.reject.length,0)
const altJobs=jobs.map(j=>j.t===4?{...j,path:['freewheel','rim_inducted','rim_locked'],t:5}:j)
assert.deepEqual(altJobs.map(j=>signature(playCold(altBook,j.path))),[0,12,5,1,2,14,6,3])
for(let n=1;n<=4;n++){
 for(let k of [0,2]){
 let stale=0,fresh=0,shifted=0,updated=0,total=0
 for(let layout of layouts){
 let next=layout.slice(1).concat(layout[0]),other=layout.map(t=>t===4?5:t)
 for(const a of authors){
 let cuts=a.cuts.slice(0,n),g=engrave(layout,cuts),h=engrave(next,cuts),i=engrave(other,cuts)
 for(const pg of programs)for(const j of jobs){
 const pick=(tag,real,t)=>Number(real[pg(t,j.fx,tag,k,idx=>real[idx]).at]===t)
 stale+=pick(g,next,j.t);fresh+=pick(h,next,j.t);shifted+=pick(g,other,j.t===4?5:j.t);updated+=pick(i,other,j.t===4?5:j.t);total++
 }}}
 transfer.push({bits:n*12,k,stale,fresh,shifted,updated,total})
 }}
const designs=programs.map(pg=>jobs.map(j=>native(j,pg(j.t,j.fx,engrave(base,[8,4,2,1]),0,i=>base[i]))))
assert.equal(checked.size,24)
fs.writeFileSync('out.json',JSON.stringify({jobs,designs,trials,census,transfer,layouts,authors,checked:checked.size},null,1))
console.log(trials.slice(0,20).filter(t=>t.k===2),census,transfer)
console.log(designs[0].map((d,i)=>[jobs[i].name,d.before.hits,d.after.hits,d.before.hot,d.after.hot,d.before.boost,d.after.boost]))
