// Fixed-time knots plus the live endpoint. Sample actual travel so a blocked
// controller produces no wake, and keep movement independent of impact slots.
export function mountPassage(points) {
  const interval=.1;
  let owner, previous, next, count=0;
  function step(body,now,feet) {
    const p=feet||body?.transform?.pos;
    if(!p || !Number.isFinite(p[0]+p[1]+p[2])) {
      previous=null;count=0;return 0;
    }
    const here=[p[0],p[1],feet?p[2]:p[2]-(body.rule?.eye||0),now];
    const dt=previous ? now-previous[3] : 0;
    if(!previous || owner!==body || dt<0 || dt>.3 ||
        Math.hypot(here[0]-previous[0],here[1]-previous[1],here[2]-previous[2])>Math.max(.5,dt*45)){
      owner=body;previous=here;next=now+interval;count=1;
      points[1].set(...here);points[0].set(...here);return 0;
    }
    if(dt>0) {
      while(next<=now+1e-9){
        count=Math.min(points.length-1,count+1);
        for(let i=count;i>1;i--) points[i].copy(points[i-1]);
        const t=(next-previous[3])/dt;
        points[1].set(...here.map((v,i)=>previous[i]+(v-previous[i])*t));
        next+=interval;
      }
      previous=here;
    }
    points[0].set(...previous);
    let end=0;
    for(let i=1;i<=count;i++){
      const a=points[i-1], b=points[i];
      if(Math.hypot(a.x-b.x,a.y-b.y)>.25*(a.w-b.w)+1e-6) end=i;
    }
    return end;
  }
  return step;
}
