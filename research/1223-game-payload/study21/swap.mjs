import fs from 'node:fs'
const read=x=>fs.readFileSync(x,'utf8')
const core=['world.js','style.js','lab.js'].map(read).join('\n')
const {run,realTell}=Function(core+';return {run,realTell}')()
const ds=Array.from('abc',n=>Function(core+'\n'+read(n+'/design.js')+'\nreturn demo')())
let data=[]
for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let lag of [0,3,6]){
 let d={demo:s=>ds[realTell(s).open?j:i](s)},a=[]
 for(let k=1;k<=100;k++){
 let {inputs,history,...r}=run(d,k,lag)
 a.push(r);data.push({i,j,k,lag,...r})
 }
 console.log(i,j,lag,a.filter(r=>r.won).length,a.filter(r=>r.clean).length)
}
fs.writeFileSync('swap.json',JSON.stringify(data))
