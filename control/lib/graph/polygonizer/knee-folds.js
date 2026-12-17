// Precompute displacement in panel coordinates. The bend scales it per
// leg before tension relaxation, so the folds travel with the textile.
const peak=(x,w)=>Math.exp(-(x*x)/(w*w));
export function foldDepth(cloth,h,side,front) {
  // h and depth are in fractions of the hip-to-knee span. Keep the
  // stretched face of the knee clear and stagger folds across the seam.
  const back=Math.max(0,Math.min(1,(.68-front)/1.2));
  const x=h+.046*side+.014*front;
  if(cloth==='denim') return back*(.021*peak(x-.069,.035)
    +.016*peak(h-.033*side+.035,.033)+.012*peak(x+.14,.04));
  if(cloth==='wool') return Math.sqrt(back)*(.023*peak(h+.042*side+.118,.073)
    +.013*peak(x-.074,.061));
  if(cloth==='jersey') return back*.003*peak(x+.025,.055);
  return 0;
}

function flex(nodes,side) {
  const knee=nodes['knee'+side];
  const a=nodes['hip'+side].map((v,i)=>v-knee[i]);
  const b=nodes['ankle'+side].map((v,i)=>v-knee[i]);
  return 1+a.reduce((sum,v,i)=>sum+v*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)||1);
}

export function panelFolds(mesh,zone,ids,name,panel,side,bottom) {
  const cloth=panel.material??bottom?.cloth;
  if(!['denim','wool','jersey'].includes(cloth)) return null;
  const offsets=[],nodes=zone.rig.joints,knee=nodes['knee'+side];
  for(const row of panel.stations) {
    const ring=panel.slots.map(slot=>ids.get(name+'/'+row.id+'.'+slot));
    if(ring.some(i=>i==null)) continue;
    const points=ring.map(i=>mesh.vertices[zone.ids[i]]);
    const center=[0,1].map(k=>points.reduce((sum,p)=>sum+p[k],0)/points.length);
    points.forEach(([x,y,z],j)=>{
      const i=ring[j],dx=x-center[0],dy=y-center[1],r=Math.hypot(dx,dy);
      if(!r) return;
      const depth=zone.leg*zone.mobility[i]*foldDepth(cloth,(z-knee[2])/zone.leg,
        (side==='R'?dx:-dx)/r,dy/r);
      if(depth>.00001) offsets.push(zone.ids[i],depth*dx/r,depth*dy/r);
    });
  }
  return {side,neutral:flex(nodes,side),offsets};
}

export function bendFolds(rest,nodes,folds) {
  let out;
  for(const {side,neutral,offsets} of folds) {
    const load=Math.min(1,(flex(nodes,side)-neutral)/1.1);
    if(load<=0) continue;
    for(let i=0;i<offsets.length;i+=3) {
      const id=offsets[i],[x,y,z]=rest[id];
      out??=rest.slice();
      out[id]=[x+load*offsets[i+1],y+load*offsets[i+2],z];
    }
  }
  return out??rest;
}
