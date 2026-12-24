// Exploratory comparison selected after the designer proposed scripted input.
const fs=require('fs'),assert=require('node:assert/strict')
const read=(n,r)=>Function(fs.readFileSync(n+'.js','utf8')+'\nreturn '+r)()
const queue=read('transport','makeTransport'),g=read('original','({init,tick,demo})'),h=read('revised','({init,tick,demo})')
const blank={lx:0,ly:0,a:false,b:false,x:false,y:false}
function run(game,lag,seed=1,release=-99,shove=blank){
 let s=game.init(),send=queue(lag,seed),t=0,tape=[],hits=[]
 while(s.status==='play'&&t<1800){
 let p={...blank,...game.demo(s,t)}
 tape.push(p)
 let q=send(p,t).applied,before=s.light
 game.tick(s,t>=release&&t<release+18?shove:q)
 if(s.light<before)hits.push([t+1,s.hero.z,s.light])
 t++
 }
 return {status:s.status,light:s.light,t,z:s.hero.z,hits,tape}
}
let tape=run(g,0).tape
let out={}
for(let [name,driver] of Object.entries({original:g,recording:{...g,demo:(_,t)=>tape[t]||blank},revised:h})){
 let save=({tape,...r})=>r
 let fixed=Array.from({length:22},(_,i)=>save(run(driver,i)))
 let jitter=Array.from({length:10},(_,i)=>save(run(driver,-1,i+1)))
 let release=Array.from({length:20},(_,i)=>save(run(driver,0,1,60*(1+i))))
 let turn=release.map((_,i)=>save(run(driver,0,1,60*(1+i),{...blank,lx:1})))
 out[name]={fixed,jitter,release,turn}
 const score=a=>[a.filter(x=>x.status==='won').length,a.filter(x=>x.status==='won'&&x.light===100).length]
 console.log(name,fixed.map(x=>x.status==='lost'?'X':x.light===100?'.':'!').join(''),score(jitter),score(release),score(turn),fixed[15].hits.slice(0,4))
}
fs.writeFileSync('audit.json',JSON.stringify(out,null,1))
