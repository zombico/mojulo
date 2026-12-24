import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=x=>fs.readFileSync(x,'utf8')
const entries=[]
for(let name of 'fir ash elm oak birch pine lime beech'.split(' ')){
 if(!fs.existsSync(name+'/game.js'))continue
 const site=JSON.parse(read(name+'/site.json'))
 let {game,step,view}=Function(read(name+'/game.js')+';return {game,step,view}')()
 const g=game(site),wins=[]
 let lost=0,live=0
 function scan(s,path){
 if(s.result==='win'){wins.push(path);return}
 if(s.result==='loss'){lost++;return}
 if(path.length>=8){live++;return}
 assert.equal(s.result,'play')
 let before=JSON.stringify(s)
 g.actions.forEach((_,a)=>{
 let v=step(site,s,a)
 assert.equal(before,JSON.stringify(s))
 assert.deepEqual(v,step(site,s,a))
 let m=view(site,v)
 for(let z of m.markers)assert(Number.isFinite(z.x+z.y))
 scan(v,path+String(a))
 })
 }
 scan(g.start,'')
 wins.sort((a,b)=>a.length-b.length||a.localeCompare(b))
 console.log(name,g.title,g.actions,wins.length,lost,live,wins.slice(0,4))
 entries.push({name,wins,lost,live})
}
fs.writeFileSync('paths.json',JSON.stringify(entries))
