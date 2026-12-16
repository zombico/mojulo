// Read the simulation without decorating its bodies. Stable object identity
// keeps paths separate through list reordering and recycled entity IDs.
export function sceneryActors(world,host={},animals=[]){
  const pilot=world?.byId?.[world.pilotId], focus=pilot?.transform?.pos || host.__mojWalkers?.[0]?.pos;
  const near=[];
  function consider(body,source){
    if(!body || body.gone || body.dormant || body.broken || body.downed || body.down || body.isCamera ||
       body.mountedOn || body.rule?.type==='mounted' || body.rule?.space)return;
    const pos=body.transform?.pos || body.pos;
    if(!pos || !Number.isFinite(pos[0]+pos[1]+pos[2]))return;
    const dist=body===pilot?-1:focus?(pos[0]-focus[0])**2+(pos[1]-focus[1])**2:0;
    if(dist>24*24 || (near.length===12 && dist>=near[11].dist))return;
    const hull=body.carHull || body.mount?.hull;
    const shape=source==='loose'?'slide':hull||body.mount?.cab?'wheel':
      body.mount||body.body?.type==='animal'||body.body?.species||animals.includes(body.body?.figure||body.figure)?'paw':'foot';
    if(body!==pilot && source==='entity' && shape==='foot' && body.grounded==null &&
       !['walk','ai','platform','chase','melee'].includes(body.rule?.type))return;
    const z=pos[2]-(source==='loose'?body.half[2]:body.rule?.eye||0);
    const grounded=source==='loose'?Math.abs(z-(world.breakFloor??0))<.035:
      body.grounded!==false && body.jumpT==null && (body.grounded===true || shape!=='foot' ||
      source==='walker' || ['walk','ai','chase','melee'].includes(body.rule?.type));
    const span=shape==='wheel'?Math.max(.15,(hull?.[0]||.85)*.81):
      shape==='slide'?Math.min(.62,Math.max(.09,body.half[1])):0;
    let i=near.length;
    while(i && near[i-1].dist>dist)i--;
    near.splice(i,0,{body,source,shape,span,grounded,feet:[pos[0],pos[1],z],dist});
    if(near.length>12)near.pop();
  }
  consider(pilot,'entity');
  for(const e of world?.entities||[])if(e!==pilot)consider(e,'entity');
  for(const b of world?.rupa?.bodies||[])if(b?.half && !b.rest)consider(b,'loose');
  for(const w of host.__mojWalkers||[])consider(w,'walker');
  return near;
}
