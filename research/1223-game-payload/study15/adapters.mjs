import fs from 'node:fs'
const read=p=>fs.readFileSync(p+'.js','utf8')
const {start,advance,runs}=Function(read('a/world')+';return {start,advance,runs}')()
const designs=[...'abc'].map(n=>Function(read(n+'/motion')+'\n'+read(n+'/driver')+';return {move,demo}')())
let out=[]
for(let [i,r] of designs.entries())for(let [j,d] of designs.entries())if(i!==j){
 let s=start()
 while(s.status==='play'){
 let sensed={...s,coil:s.coil??s.spring??0,spring:s.spring??s.coil??0}
 advance(s,...d.demo(sensed,runs),r.move,runs)
 }
 out.push({i,j,t:s.t,status:s.status,y:s.y})
}
console.log(out)
fs.writeFileSync('adapters.json',JSON.stringify(out))
