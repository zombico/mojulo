const fs=require('fs')
function inspect(){
 let types={},events=[],split=0,occupied=0,none=0
 for(let i=0;i<128;i++){
 let seed=50001+i*701,s=init(seed),m={}
 while(!s.done){
 let v=view(s),prior=m.focus,p=observe(v,m,0),held=v.hero.hands.map(h=>h.peer).filter(h=>h!=null)
 if(m.focus!=null){
 if(held.length===1)split++
 else if(held.length===2)occupied++
 else none++
 }
 if(prior!=null&&m.focus!=null&&m.focus!==prior){
 let key=m.reason+'-'+held.length
 types[key]=(types[key]||0)+1
 events.push({seed,t:s.t,prior,next:m.focus,held,reason:m.reason,inSight:v.others.map(o=>o.id)})
 }
 tick(s,p)
 }
 }
 return {types,split,occupied,none,events}
}
const out=Function(fs.readFileSync('field.js','utf8')+'\n'+fs.readFileSync('policies.js','utf8')+'\nreturn ('+inspect.toString()+')()')()
console.log({...out,events:out.events.slice(0,4)})
fs.writeFileSync('events.json',JSON.stringify(out))
