import fs from 'node:fs'
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const out=[]
for(let study of [14,15]){
 let runs=study===14?read('prior/traces.json'):read('results.json').filter(r=>r.mode==='auto'&&r.i===r.j&&r.power===0&&r.sign===1)
 for(let r of runs){
 let bridge=r.inputs.filter((input,i)=>{
 let y=i?r.path[i-1][1]:1
 return y>=3&&y<7||y>=10&&y<15||y>=18&&y<23
 })
 out.push({study,i:r.i,held:bridge.filter(q=>q[2]).length,total:bridge.length})
 }
}
console.table(out);fs.writeFileSync('timing.json',JSON.stringify(out,null,2))
