const fs=require('fs'), assert=require('node:assert/strict')
eval(fs.readFileSync('field.js','utf8')+';Object.assign(globalThis,{demo,init,tick})')
const variants={
 original:p=>p,
 noLeft:p=>({...p,lx:0,ly:0}),
 noRight:p=>({...p,rx:0,ry:0}),
 coupled:p=>({...p,rx:p.lx,ry:p.ly}),
 noStep:p=>({...p,a:false}),
 single:p=>p.a?{lx:p.rx,ly:p.ry,a:true}:{lx:p.lx,ly:p.ly},
 runOnly:(p,s)=>['brace','rush'].includes(s.other.mode)?{lx:p.rx,ly:p.ry}:{lx:p.lx,ly:p.ly}
}
const tape=[]
function run(name,feedback,dx=0,dy=0){
 let s=init(),rings=[],hits=[],actions=[]
 s.other.x+=dx;s.other.y+=dy
 for(let f=0;f<1200&&!s.end;f++){
 const p=feedback?demo(s,f):(tape[f]||{})
 if(!dx&&!dy&&name==='original'&&feedback)tape.push(p)
 let a=variants[name](p,s)
 if(a.a)actions.push(f)
 const r=s.rings,l=s.life
 tick(s,a)
 if(r<s.rings)rings.push(f)
 if(l>s.life)hits.push(f)
 assert([s.hero.x,s.hero.y,s.other.x,s.other.y].every(Number.isFinite))
 }
 return {rings,hits,actions,end:s.end||'timeout',life:s.life,frames:s.clock}
}
const baseline=run('original',true)
assert.deepEqual(baseline,run('original',false))
const results={}
for(const name of Object.keys(variants)){
 let wins=0,clean=0,rows=[]
 for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++){
 let r=run(name,true,x*.15,y*.15)
 if(r.rings.length===3){wins++;if(r.life===3)clean++}
 rows.push({x,y,...r})
 }
 const fixed=run(name,false),live=run(name,true)
 results[name]={fixed,live,wins,clean,rows}
 console.log(name,fixed.rings,live.rings,wins,clean)
}
function trial(when,step){
 let s=init()
 for(let f=0;f<130;f++)tick(s,f<when?{}:step?{rx:1,a:f===when}:{lx:1})
 return s.life===3&&s.rings===1
}
const windows=[false,true].map(step=>Array.from({length:60},(_,i)=>i+51).filter(i=>trial(i,step)))
console.log(baseline,windows)
assert.deepEqual(baseline.rings,[100,242,392]);assert(trial(89,true)&&!trial(90,true))
fs.writeFileSync('tests.json',JSON.stringify({baseline,windows,results,tape}))
