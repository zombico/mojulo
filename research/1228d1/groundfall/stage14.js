// Show all three footprints on the same stationary plane. Only the shadow
// of the travelling shoe moves. It fades with local ground clearance.
function floor14(g,m,project,stroke,dot,z,close){
 const W=m.walk,G=m.ground
 const colours=['#ffc06c','#64f5ca']
 const at=(q,xy,u,b)=>[xy[0]+u*q.X[0]+b*q.F[0],xy[1]+u*q.X[1]+b*q.F[1],G.base]
 for(const [xy,i] of [[W.start,W.swing],[W.end,W.swing],[W.plant,W.support]]){
  const q=G.legs[i],a=(u,y)=>at(q,xy,u,y)
  const here=q.foot.contact&&Math.hypot(xy[0]-q.origin[0],xy[1]-q.origin[1])<1
  const rect=[a(-63,-82),a(63,-82),a(63,213),a(-63,213)]
  g.setLineDash(here?[]:[5,5]);stroke(rect,colours[i]+(here?'c4':'69'),here?1.8:1.2,colours[i]+(here?'21':'08'));g.setLineDash([])
  stroke([a(-36,192),a(0,221),a(36,192)],colours[i]+'b8',1.6)
 }
 for(const q of G.legs){
  for(const j of [0,1,2,4,6,8,9]){
   const p=q.path[j],[x,y]=project([p[0],p[1],G.base])
   const h=Math.max(0,p[2]-G.base)
   g.save();g.translate(x,y);g.scale(z*(93+h*.26),z*(16+h*.09))
   const r=g.createRadialGradient(0,0,0,0,0,1)
   r.addColorStop(0,'rgba(3,10,15,'+(.70*Math.exp(-h/46))+')');r.addColorStop(1,'#06121500')
   g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()
  }
 }
}
function guide14(g,m,project,stroke,dot,close){
 const W=m.walk,G=m.ground
 if(close){
  const q=G.legs[W.swing],p=q.toe[2]<q.heel[2]?q.toe:q.heel,b=[p[0],p[1],G.base]
  if(q.foot.gap>0){g.setLineDash([5,4]);stroke([p,b],'#fff4d2',2);g.setLineDash([]);dot(b,5,'#fff4d2')}
  const [x,y]=project(b)
  g.fillStyle='#fff3d6';g.font='600 17px system-ui';g.textAlign='center'
  g.fillText(W.air?Math.round(q.foot.gap)+' mm clearance':q.foot.state+' contact',x,y+39)
  return
 }
 const p=W.mid,b=[p[0],p[1],G.base]
 stroke(G.legs.map(q=>q.hip),'#fff3c9',2.3)
 g.setLineDash([6,6]);stroke([p,b],'#14252c98',4);stroke([p,b],'#fff6d3ec',1.9);g.setLineDash([])
 for(const v of [p,b]){dot(v,8,'#1a272b');dot(v,5.5,'#fff4ca')}
}
