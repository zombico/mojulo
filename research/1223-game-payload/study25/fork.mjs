import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
let rows=JSON.parse(read('results.json')),data=[]
for(let i of [8,2,6,3,7]){
 let z=rows[i],d=z.summary.name
 let game=Function(read(i===8?'reference.js':d+'/game.js')+';return {step,view,'+(i===8?'world':'game')+'}')()
 let w=i===8?game.world(30):JSON.parse(read(d+'/site.json')),g=i===8?w:game.game(w)
 let s=z.trace[i===8?2:1]
 let options=g.actions.map((a,j)=>{
 let v=game.step(w,s,j)
 return {action:a,spot:v[z.x]+(z.offset||0),cloth:v[z.key],status:v.result}
 })
 let match=options.find(a=>a.spot===6&&a.cloth===4&&a.status==='play')
 console.log(d,options)
 data.push({d,i,options,match})
}
fs.writeFileSync('fork.json',JSON.stringify(data))
