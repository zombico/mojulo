import {pursuit,first,spec} from './trial.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
for(const blue of Object.keys(first)){
 mkdirSync(process.argv[2]+"/"+blue,{recursive:true})
 const list=[]
 for(const red of ['split','nearest','focus'])for(const spacing of [86,150]){
   const s=pursuit.open(spec(blue,red,spacing),first)
   while(!s.end)s.step()
   const kills=s.events.filter(e=>e.kind==='kill').map(e=>[+(e.tick/30).toFixed(1),e.i,e.j])
   const record={opposition:red,spacing,...s.grade(),kills,pilots:s.tracks.slice(0,3).map(t=>[t.shots,t.hits,t.kills])}
   list.push(record);console.log(blue,JSON.stringify(record))
 }
 writeFileSync(process.argv[2]+'/'+blue+'/scores.json',JSON.stringify(list,null,1))
}
