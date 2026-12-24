const fs=require('fs'),assert=require('node:assert/strict')
const makeTransport=Function(fs.readFileSync('transport.js','utf8')+';return makeTransport')()
const load=path=>Function(fs.readFileSync(path,'utf8')+'\nreturn {init,tick,demo,view}')()
const blank={lx:0,ly:0,a:false,b:false,x:false,y:false}
function play(g,delay,seed=1,idle=false){
 const s=g.init(1),send=makeTransport(delay,seed),states=[],controls=[],stages=[],tape=[]
 let t=0,speed=0,peak=0,min=100
 for(;t<1800&&s.status==='play';t++){
 let pos={...s.hero},stage=s.stage
 const p=idle?blank:{...blank,...g.demo(s,t)},q=send(p,t)
 if(t%6===0)states.push([t,pos.x,pos.y,pos.z,speed,s.light,s.stage,s.hint])
 if(t%30===0)assert(Array.isArray(g.view(s)))
 tape.push({...q.applied})
 controls.push([p.lx,p.ly,+p.a,+p.b,+p.x,+p.y,q.index])
 g.tick(s,q.applied)
 let h=s.hero;speed=Math.hypot(h.x-pos.x,h.z-pos.z)*60;peak=Math.max(peak,speed)
 min=Math.min(s.light,min)
 assert([h.x,h.y,h.z,s.light].every(Number.isFinite))
 if(s.stage!==stage)stages.push([s.stage,t+1])
 }
 const copy=g.init(1);for(let p of tape)g.tick(copy,p)
 assert.deepEqual(copy,s)
 states.push([t,s.hero.x,s.hero.y,s.hero.z,speed,s.light,s.stage,s.hint])
 return {delay,seed,status:s.status,stage:s.stage,t,light:s.light,min,stages,speed,peak,states,controls}
}
const modes=process.argv.slice(2)
for(const name of modes){
 let g=load(name+'.js'),results=[]
 for(let lag of [0,3,6,9,12,15,-1])for(let seed=1;seed<=(lag<0?10:1);seed++){
 let r=play(g,lag,seed)
 console.log(name,lag,seed,r.status,r.stage,r.t,r.light.toFixed(1),r.speed.toFixed(2),r.states.at(-1).at(-1))
 results.push(r)
 }
 const idle=play(g,0,1,true);console.log('idle',idle.status,idle.t);results.push({...idle,idle:true})
 fs.writeFileSync(name+'.json',JSON.stringify(results,(k,v)=>typeof v==='number'?+v.toFixed(5):v))
}
