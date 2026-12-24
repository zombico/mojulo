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
let out=[]
for(let name of ['first','game']){
 if(!fs.existsSync('shop/'+name+'.js'))continue
 const r=evaluate('shop',name),g=load('shop',name)
 r.frozen=r.trials.map(({at})=>run(g,g.demo,{at,tape:r.base.inputs}))
 r.delayed=r.trials.map(({at})=>run(g,g.demo,{at,tape:[...r.base.inputs.slice(0,at),...Array.from({length:18},neutral),...r.base.inputs.slice(at)]}))
 r.drop=r.trials.map(({at})=>run(g,(s,f)=>{let p=g.demo(s,f);return f>=at&&f<at+18?{...p,a:false}:p}))
 r.hold=run(g,(s,f)=>({...g.demo(s,f),a:true}))
 r.delay=[0,15,30,45,60,90,120].map(length=>run(g,g.demo,{at:0,length}))
 console.log(name,...['trials','frozen','delayed','drop','delay'].map(k=>[k,r[k].filter(x=>x.status==='won').length]),r.hold.status)
 out.push(r)
}
fs.writeFileSync('results.json',JSON.stringify(out))
let checks=[]
for(let r of out){
 let g=load('shop',r.name)
 let rows=r.trials.map(({at})=>{
 let modes=[]
 for(let k=0;k<4;k++){
 let tape=r.base.inputs,s=g.init(),loss=null,trace=[],tick=0
 for(;tick<1800&&s.status==='play';tick++){
 let ix=k===2&&tick>=at+18?tick-18:tick
 let p=k===0?{...neutral(),...g.demo(s,tick)}:k===3&&tick>=tape.length?{...neutral(),...g.demo(s,tick)}:tape[ix]||tape.at(-1)
 if(tick>=at&&tick<at+18)p=neutral()
 let before=s.thread
 g.tick(s,p)
 if(before&&!s.thread)loss=tick
 if(s.stage>trace.length)trace.push(tick)
 }
 modes.push({status:s.status,stage:s.stage,light:s.light,tick,loss,trace})
 }
 return {at,modes}
 })
 console.log(r.name,[0,1,2,3].map(i=>[rows.filter(r=>r.modes[i].status==='won').length,rows.filter(r=>r.modes[i].loss!==null).length]))
 checks.push(rows)
}
fs.writeFileSync('checks.json',JSON.stringify(checks))
for(const name of ['first','game']){
 let game=load('shop',name)
 console.log(name,run(game,game.demo,{at:0,length:180}))
}
