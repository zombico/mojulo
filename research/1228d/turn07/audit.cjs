const fs=require('fs'),assert=require('node:assert/strict')
const source=f=>fs.readFileSync(f,'utf8')
const worlds=require('./worlds.json'),layouts=require('../gem/out.json').layouts.slice(0,32)
const names=['lapis','opal','jasper','onyx']
const raw=names.map(n=>source('agents/'+n+'.js'))
const workers=raw.map(s=>Function(s+';return work')())
const {baseline,run,cases,execute}=Function('worlds','workers',source('loom.js')+';return {baseline,run,cases,execute}')(worlds,workers)
const perm=a=>a.length?a.flatMap(x=>perm(a.filter(y=>y!==x)).map(b=>[x,...b])):[[]]
const orders=perm([0,1,2,3])
const make=()=>({n:0,ok:0,perfect:0,runs:0,reads:0,cuts:0,repair:0,redesign:0,renew:0,repeat:0,noAction:0,errors:0,wrote:0,unflagged:0,flagged:0,same:0})
function add(a,r){
 a.n++;a.ok+=+r.pass;a.errors+=+!!r.err
 const flags=r.input.some(x=>x[2])
 a.flagged+=+flags
 if(!r.ops.length)a.noAction++
 const wr=r.ops.some(x=>x.op==='cut')
 if(wr)a.wrote++
 if(wr&&!flags)a.unflagged++
 r.ops.forEach(x=>{if(x.op==='read')a.reads++;else{a.cuts++;a[x.kind]++}})
}
function track(a,recs){
 a.runs++;if(recs.every(r=>r.pass))a.perfect++
 for(const r of recs)add(a,r)
}
const modes=['carry','discard','keep','read','refresh']
for(const mode of modes.slice(2))workers.push(baseline(mode))
const cache=workers.map(()=>new Map())
function ask(fn,t,g,map,left){
 let store=cache[workers.indexOf(fn)]
 let key=t+'|'+left+'|'+g.flat().join(',')+'|'+map.join(',')
 if(!store.has(key))store.set(key,execute(fn,t,g,map,left))
 return store.get(key)
}
const history=cases.map(()=>({methods:Object.fromEntries(modes.map(x=>[x,make()])),byTurn:Array.from({length:4},make),byActor:Array.from({length:4},make),solo:names.map(make),changed:names.map(()=>0),flip:names.map(()=>0),gain:0,loss:0,first:0,last:0}))
const totals=Object.fromEntries(modes.map(x=>[x,make()]))
const count=names.map(make)
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const example={}
for(let h=0;h<8;h++){
 const H=history[h]
 for(let l=0;l<32;l++)for(let j=0;j<8;j++){
 const args=[h,layouts[l],j]
 for(const [o,order] of orders.entries()){
 const a=run(order,...args,true,false,ask),b=run(order,...args,false,false,ask)
 assert(eq(a[0],b[0]))
 for(const [id,rec] of [['carry',a],['discard',b]]){track(H.methods[id],rec);track(totals[id],rec)}
 if(o===0)for(let i=4;i<7;i++){const rec=run([i,i,i,i],...args,true,false,ask),method=modes[i-2];track(H.methods[method],rec);track(totals[method],rec)}
 for(let i=0;i<4;i++){
  const r=a[i];add(H.byTurn[i],r);add(H.byActor[r.id],r);add(count[r.id],r)
  if(r.pass&&!b[i].pass){H.gain++;example.gain??=[o,h,l,j,i]}
  if(!r.pass&&b[i].pass){H.loss++;example.loss??=[o,h,l,j,i]}
  if(r.err)example.error??=r
 }
 if(o%6===0){
 const id=order[0],one=run(order,...args,true,true,ask)[0],r=a[0]
 add(H.solo[id],one)
 if(!eq([r.ops,r.at],[one.ops,one.at])){H.changed[id]++;example.horizon??=[o,h,l,j,0]}
 if(one.ops.some(x=>x.op==='cut')!==r.ops.some(x=>x.op==='cut'))H.flip[id]++
 }
 }}
 console.log(cases[h],modes.map(m=>{let a=H.methods[m];return (100*a.ok/a.n).toFixed(2)+'%/'+((a.cuts+a.reads)/a.n+4).toFixed(2)}),H.gain,H.loss,H.changed,H.flip)
 for(const c of cache)c.clear()
}
console.log('workers',count,'totals',totals,'example',example)
const result={cases,names,layouts,orders,history,count,totals,example}
fs.writeFileSync('results.json',JSON.stringify(result,null,1))
