async()=>{
 const {patrol,ward}=await import('watch'),{actor,world}=study
 const results=[]
 function run(name,ids,at=2.45,option=''){
  const W=ward(world)
  const w=patrol(actor,W)
  actor.state.lit=option!=='fuel'
  w.reset(at)
  for(const i of ids)W.lamps[i].lit=false
  let intervened=false,moved=false,restored=false,collision=false
  for(let j=0;j<1200;j++){
   if(option==='early'&&w.mode==='Approaching'&&!intervened){W.lamps[ids[0]].lit=true;intervened=true}
   if(option==='fuel'&&w.time>=6&&!restored){
    if(W.lamps[0].lit||w.mode!=='Need flame')throw Error('Unexpected light without fuel')
    actor.state.lit=true;restored=true
   }
   w.step(.05)
   const q=w.position
   if(world.blocked(q.x,q.z)||W.lamps.some(l=>Math.hypot(l.x-q.x,l.z-q.z)<.38))collision=true
   const last=w.events.at(-1)
   if(w.mode==='Patrol'&&w.time-last.t>1.1&&W.lamps.every(l=>l.lit)&&w.time>2){
    moved=Math.hypot(last.x-q.x,last.z-q.z)>.75
    if(ids.length||w.time>18)break
   }
  }
  const events=w.events,of=t=>events.filter(e=>e.type===t)
  const relit=of('Relit').map(e=>e.id),seen=of('Noticed').map(e=>e.id)
  const ok=!collision&&moved&&W.lamps.every(l=>l.lit)&&w.mode==='Patrol'&&
   of('Rejoined').every(e=>e.error<.001)&&of('Rejoined').length===ids.length&&
   of('Verified').length===relit.length&&seen.length===ids.length&&
   (option==='early'?intervened&&relit.length===0&&of('Already lit').length===1:relit.length===ids.length)
  results.push({name,at,ids,seen,relit,collision,moved,ok,events})
 }
 run('all lit',[])
 for(let i=0;i<3;i++)run(['inn','bridge','shrine'][i],[i])
 run('away from inn',[0],6.8)
 run('away from bridge',[1],13.1)
 run('away from shrine',[2],1.15)
 run('passerby',[0],2.45,'early')
 run('no carried flame',[0],2.45,'fuel')
 run('three out',[0,1,2])
 const W=ward(world),l=W.lamps[0];l.lit=false
 const sees=(x,z,yaw)=>W.observe({x,z,yaw}).some(e=>e.id===0)
 const guards={far:!sees(l.x,l.z-4,0),behind:!sees(l.x,l.z-1,Math.PI),near:sees(l.x,l.z-1,0),
 range:!W.kindle(0,{x:l.x,z:l.z-1.4},[l.x,l.y,l.z],true),
 reach:!W.kindle(0,{x:l.x,z:l.z-.9},[l.x,l.y+1,l.z],true),
 obstruction:!ward({floor:world.floor,blocked:(x,z)=>z<l.z-.3&&z>l.z-.6}).observe({x:l.x,z:l.z-1,yaw:0}).some(e=>e.id===0)}
 return {guards,results}
}
