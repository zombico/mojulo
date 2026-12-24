import fs from 'node:fs'
const read=x=>fs.readFileSync(x,'utf8')
let r=Function(read('reference.js')+';return {world,step,view}')(),w=r.world(30),s=w.start
let trace=[s]
for(let a of [0,1,2,2,1,3]){s=r.step(w,s,a);trace.push(s)}
console.log(trace.map(z=>[z.pos+2,z.folds,z.result]))
fs.writeFileSync('history.json',JSON.stringify(trace))
