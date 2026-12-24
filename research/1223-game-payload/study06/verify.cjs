const fs=require('fs'),assert=require('node:assert/strict')
const code=fs.readFileSync('game.js','utf8')
function run(variant){
 const s=init(),events=[],inputs=[]
 for(let f=0;f<3600&&s.status==='play';f++){
 let p=demo(s,f),h=s.hero
 if(variant==='idle')p={}
 if(variant==='hold')p.b=true
 if(variant==='still')p.lx=p.ly=0
 if(variant==='noJet'&&!h.ground)p.a=false
 if(variant==='noDive')p.y=false
 if(variant==='miss'&&s.hits===2&&s.catches===2)p.x=false
 if(variant==='noCatch')p.b=false
 if(variant==='noStrike')p.x=false
 if(variant==='jump')p={ly:1,a:f===41}
 let before=[s.catches,s.hits,s.damage,s.stage,h.mode],old=h.mode
 tick(s,p)
 if(![h.x,h.y,h.z].every(Number.isFinite))throw Error('bad pose')
 if(before.join()!=[s.catches,s.hits,s.damage,s.stage,h.mode].join())events.push([s.frame,h.mode,s.catches,s.hits,s.damage,s.stage,h.air])
 if(p.a||p.b||p.x||p.y||p.lx||p.ly)inputs.push([f,p])
 }
 return {variant,frame:s.frame,status:s.status,stage:s.stage,damage:s.damage,hits:s.hits,catches:s.catches,events,inputs}
}
const execute=(c,k)=>Function(c+'\nreturn ('+run.toString()+')("'+k+'")')()
let cases=['normal','idle','hold','still','noJet','noDive','miss','noCatch','noStrike','jump'].map(k=>execute(code,k))
assert.deepEqual(cases[0],execute(code,'normal'))
for(let [label,from,to] of [['noHang','h.grace=16','h.grace=0'],['noFreeze','s.stop=6','s.stop=0'],['flatFinal','3.15','.72'],['briefCatch','h.t>=12','h.t>=3']]){
 assert(code.includes(from));cases.push(execute(code.replace(from,to),label))
}
console.table(cases.map(({events,inputs,...r})=>r))
console.log(cases[0].events.filter(e=>e[1]!=='idle'&&e[1]!=='air'))
fs.writeFileSync('tests.json',JSON.stringify(cases))
