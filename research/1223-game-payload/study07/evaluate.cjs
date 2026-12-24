const fs=require('fs'),assert=require('node:assert/strict')
const load=(id,name)=>Function(fs.readFileSync(id+'/'+name+'.js','utf8')+'\nreturn {init,tick,demo,view}')()
const neutral=()=>({lx:0,ly:0,a:false,b:false,x:false,y:false})
function run(game,policy=game.demo,{at=-100,omit='',log=false,tape=null,length=18}={}){
 let s=game.init(1),f=0,low=s.light,events=[],path=[],inputs=[],by=[],counts=[0,0,0,0]
 for(;f<1800&&s.status==='play';f++){
 let before=s.stage,light=s.light,snap=log?JSON.stringify(s):''
 let p=omit==='idle'?neutral():tape?(tape[f]||neutral()):{...neutral(),...policy(s,f)}
 if(log)assert.equal(JSON.stringify(s),snap)
 if(f>=at&&f<at+length)p=neutral()
 if(omit&&omit!=='idle')p[omit]=false
 if(log){
 inputs.push({...p})
 if(f%6===0)path.push([f,s.hero.x,s.hero.y,s.hero.z,s.light,s.stage])
 if(f%15===0)assert(Array.isArray(game.view(s)))
 }
 ;['a','b','x','y'].forEach((key,j)=>{if(p[key])counts[j]++})
 game.tick(s,p)
 assert([s.hero.x,s.hero.y,s.hero.z,s.light].every(Number.isFinite))
 if(s.stage!==before)by.push([s.stage,f+1])
 if(light-s.light>=1||s.stage!==before)events.push([f+1,s.stage,s.light])
 low=Math.min(low,s.light)
 }
 const summary={status:s.status,stage:s.stage,frames:f,light:+s.light.toFixed(2),low:+low.toFixed(2),by,counts}
 return log?{...summary,events,inputs,path}:summary
}
function evaluate(id,name){
 const game=load(id,name)
 const base=run(game,game.demo,{log:true})
 assert.deepEqual(base,run(game,game.demo,{log:true}))
 let replay=run(game,game.demo,{tape:base.inputs})
 assert.deepEqual(replay,run(game))
 let omit=Object.fromEntries(['idle','a','b','x','y'].map(o=>[o,run(game,game.demo,{omit:o})]))
 let trials=Array.from({length:20},(_,i)=>{let at=Math.floor(base.frames*(i+1)/21);return {at,...run(game,game.demo,{at})}})
 let heavyOld=name==='revised'?run(game,load(id,'game').demo):null
 console.log(id,name,base.status,base.frames,base.light,base.low,JSON.stringify(base.by),base.counts, trials.filter(x=>x.status==='won').length,Object.values(omit).map(x=>x.status+'-'+x.stage),heavyOld?.status,heavyOld?.frames)
 return {id,name,base,omit,trials,heavyOld}
}
let all=[]
for(let id of ['A','B','C'])for(let name of ['game','revised'])if(fs.existsSync(id+'/'+name+'.js'))all.push(evaluate(id,name))
fs.writeFileSync('results.json',JSON.stringify(all))
const extra=[]
for(const id of 'ABC'){
 const g=load(id,'game'),h=load(id,'revised'),tape=all.find(r=>r.id===id&&r.name==='game').base.inputs
 const raw=run(h,g.demo,{tape})
 const hold=run(g,(s,f)=>({...g.demo(s,f),a:true}))
 const skip=run(g,g.demo,{omit:'b'})
 const normalized=run(g,(s,f)=>{let p=g.demo(s,f),n=Math.max(1,Math.hypot(p.lx,p.ly));return {...p,lx:p.lx/n,ly:p.ly/n}})
 console.log(id,raw.status,raw.stage,raw.frames,hold.status,hold.stage,hold.light,skip.light,normalized.status,normalized.frames,Math.max(...tape.map(p=>Math.hypot(p.lx,p.ly))))
 extra.push({id,raw,hold,skip,normalized})
}
fs.writeFileSync('extra.json',JSON.stringify(extra))
const stress=[]
for(let id of 'ABC'){
 const g=load(id,'game'),h=load(id,'revised'),base=all.find(r=>r.id===id&&r.name==='game').base,tape=base.inputs
 const holdLast=run(h,(s,f)=>tape[Math.min(f,tape.length-1)])
 const stretch=run(h,(s,f)=>tape[Math.min(Math.floor(f*.75),tape.length-1)])
 const drop=Array.from({length:20},(_,i)=>{
 const at=Math.floor(base.frames*(i+1)/21)
 return {at,...run(g,(s,f)=>{let p=g.demo(s,f);return f>=at&&f<at+18?{...p,a:false}:p})}
 })
 stress.push({id,holdLast,stretch,drop})
 console.log(id,holdLast.status,stretch.status,drop.filter(x=>x.status==='won').length,Math.min(...drop.map(x=>x.light)))
}
fs.writeFileSync('stress.json',JSON.stringify(stress))
