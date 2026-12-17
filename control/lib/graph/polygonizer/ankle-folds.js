// Fold heights are relative to the actual hem and scale with shin length.
// Positive depth is outward. Keep the finished edge and lining unchanged.
const peak=(x,w)=>Math.exp(-(x*x)/(w*w));
export function breakDepth(cloth,h,side,front) {
  const vamp=(1+front)*.5;
  if(cloth==='denim') return (.67+.33*vamp)*(
    .030*peak(h-.076+.038*side,.039)+.021*peak(h-.21-.045*side,.045)
    +.009*peak(h-.304+.023*side,.049));
  if(cloth==='wool') return .024*vamp*peak(h-.114+.047*side,.071);
  if(cloth==='jersey') return .004*peak(h-.061+.023*side,.045);
  return 0;
}

function compression(nodes,side) {
  const ankle=nodes['ankle'+side],toe=nodes['toeBase'+side],knee=nodes['knee'+side];
  if(!toe) return 0;
  const a=knee.map((v,i)=>v-ankle[i]),b=toe.map((v,i)=>v-ankle[i]);
  return a.reduce((sum,v,i)=>sum+v*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)||1);
}

export function fitBreaks(mesh,parts,prefix,rig,bottom) {
  if(bottom?.into || (bottom?.leg && bottom.leg!=='long')) return mesh;
  const folds=[];
  let ids,vertices;
  for(const side of ['R','L']) {
    const name=prefix+'_leg'+side,panel=parts[name],cloth=panel?.material??bottom?.cloth;
    if(!panel || !['denim','wool','jersey'].includes(cloth)) continue;
    const nodes=rig.joints,shin=nodes['knee'+side][2]-nodes['ankle'+side][2];
    if(!(shin>0)) continue;
    ids??=new Map(mesh.pointIds.map((id,i)=>[id,i]));
    const rows=panel.stations.map(row=>{
      const ring=panel.slots.map(s=>ids.get(name+'/'+row.id+'.'+s));
      if(!ring.length || ring.some(i=>i==null)) return null;
      const center=[0,1,2].map(k=>ring.reduce((sum,i)=>sum+mesh.vertices[i][k],0)/ring.length);
      return {ring,center};
    }).filter(Boolean);
    if(!rows.length) continue;
    const hem=rows.reduce((a,b)=>a.center[2]<b.center[2]?a:b);
    if(Math.abs(hem.center[2]-nodes['ankle'+side][2])>.2*shin) continue;
    const offsets=[];
    for(const {ring,center} of rows) {
      if(ring===hem.ring) break;
      const h=(center[2]-hem.center[2])/shin;
      if(h>=.43) continue;
      for(const id of ring) {
        const [x,y,z]=mesh.vertices[id],dx=x-center[0],dy=y-center[1],r=Math.hypot(dx,dy);
        if(!r) continue;
        const front=dy/r,lateral=(side==='R'?dx:-dx)/r;
        const depth=shin*breakDepth(cloth,h,lateral,front);
        if(depth<.0001) continue;
        const u=depth*dx/r,v=depth*front;
        vertices??=mesh.vertices.slice();
        vertices[id]=[x+u,y+v,z];
        offsets.push(id,u*front,v*front);
      }
    }
    if(offsets.length) folds.push({side,neutral:compression(nodes,side),offsets});
  }
  return vertices?{...mesh,vertices,seatTension:{...mesh.seatTension,breaks:folds}}:mesh;
}

export function flexBreaks(rest,nodes,folds) {
  let out;
  for(const {side,neutral,offsets} of folds) {
    const load=Math.max(-.6,Math.min(.6,compression(nodes,side)-neutral));
    if(Math.abs(load)<.001) continue;
    for(let i=0;i<offsets.length;i+=3) {
      const id=offsets[i],[x,y,z]=rest[id];
      out??=rest.slice();
      out[id]=[x+load*offsets[i+1],y+load*offsets[i+2],z];
    }
  }
  return out??rest;
}
