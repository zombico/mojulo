import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=x=>fs.readFileSync(x,'utf8')
const core=['world.js','style.js','lab.js'].map(read).join('\n')
const rows=[]
for(let n of 'abc'){
 const src=read(n+'/design.js')
 const {d,run,bout,advance,act}=Function(core+'\nconst d=(()=>{'+src+'\nreturn {demo,cue}})();return {d,run,bout,advance,act}')()
 const tape=run(d,0).inputs
 for(let j=0;j<=100;j++){
 let s=bout(j)
 while(s.status==='play'){
 const before=JSON.stringify(s),p=d.demo(s),cue=d.cue(s)
 assert.equal(JSON.stringify(s),before);assert.equal(cue.length,3)
 advance(s,...p,act)
 }
 for(let lag of [0,3,6,-1]){
 const {inputs,...r}=run(d,j,Math.max(0,lag),lag<0?tape:null)
 if(!lag)assert.deepEqual(r.history,s.history)
 rows.push({n,j,lag,...r})
 }}
 for(let lag of [0,3,6,-1]){
 let q=rows.filter(x=>x.n===n&&x.lag===lag&&x.j)
 console.log(n,lag,...['won','clean','score','walk'].map(k=>Math.round(q.reduce((a,x)=>a+x[k],0))),q.reduce((o,x)=>{for(let k in x.labels)o[k]=(o[k]||0)+x.labels[k];return o},{}))
 }
 console.log(rows.find(x=>x.n===n&&x.j===0&&x.lag===0))
}
fs.writeFileSync('results.json',JSON.stringify(rows))
