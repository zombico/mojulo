const fs=require('fs'),assert=require('node:assert/strict')
const raw=fs.readFileSync('field.js','utf8')
function evaluate(){
let data=[]
for(let i=0;i<128;i++){
 let s=init(50001+701*i),m={},contact=[0,0,0,0],focus=[0,0,0,0]
 while(!s.done){
 let v=view(s),p=observe(v,m,0)
 for(let h of v.hero.hands)if(h.peer!=null)contact[h.peer]++
 if(m.focus!=null)focus[m.focus]++
 tick(s,p)
 }
 data.push({seed:50001+i*701,contact,focus,scores:s.people.map(q=>q.score)})
}
return data
}
let out=[]
for(let code of [raw,raw.replace('1.4:0','0:0'),raw.replace('150,210,95,125','150,150,95,125'),raw.replace('style===3?-.12:.12','.12')]){
 let a=Function(code+'\n'+fs.readFileSync('policies.js','utf8')+'\nreturn ('+evaluate.toString()+')()')()
 console.log(['contact','focus','scores'].map(k=>[0,1,2,3].map(i=>+(a.reduce((t,x)=>t+x[k][i],0)/7680).toFixed(3))))
 out.push(a)
}
assert.deepEqual(out[0].map(x=>x.scores),require('./results.json')[0].map(x=>x.scores))
fs.writeFileSync('motives.json',JSON.stringify(out))
