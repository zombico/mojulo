export function fit({neck,torso,top_torso:top,topRib_neck:rib}){
const n=neck.stations, t=torso.stations.at(-1),sh=torso.stations.at(-3)
const w=n[1].points.sideR[0], z=t.points.sideR[2], front=sh.points.front[2], h=z-front;
const cy=n[1].points.sideR[1], depth=n[1].points.front[1]-cy;
const broad=Math.min(1,Math.max(0,(w/sh.points.sideR[0]-.20)/.06));
const mix=(a,b,k)=>a+(b-a)*k
for(let slot of neck.slots){
 const p=n[1].points[slot],q=n[2].points[slot],b=n[0].points[slot]
 const c=(p[1]-cy)/depth;
 const f=Math.max(0,c), rear=Math.max(0,-c)
 const lift=z+h*(.13-.60*f**1.45+.05*rear);
 const y=-.26*w;
 p[0]*=1.15-.15*broad; p[1]=y+w*c*(.98-.12*broad+.08*rear);p[2]=lift
 b[0]*=.95-.18*broad;b[1]=y+.82*w*c
 // A slight diagonal plane runs from the jaw to the inside of the collarbone.
 if(slot==='frontR'||slot==='frontL')p[1]+=w*.085
 if(slot==='frontSideR'||slot==='frontSideL')q[1]+=w*.095
 if(slot==='front')q[1]+=w*.04
 q[0]*=.96-.055*broad;q[1]+=(.14+.12*c)*w*(1-.58*broad)
 for(const [piece,delta] of [[torso,0],[top,.082]]){
  const r=piece.stations.at(-1).points[slot]
  r[0]=p[0]*(.97+delta);r[1]=y+(p[1]-y)*(.97+delta);r[2]=lift-h*(.16-delta)
  const mid=piece.stations.find(s=>s.u===3.5).points[slot]
  mid[2]=mix(mid[2],mix(sh.points[slot][2],r[2],.36)+delta*w,.75)
  if(slot==='frontR'||slot==='frontL'){
    mid[2]+=h*.095; mid[1]+=w*.052
  }
  if(slot==='frontSideR'||slot==='frontSideL')mid[2]+=h*.055
  if(slot.startsWith('back'))mid[1]=mix(mid[1],mix(sh.points[slot][1],r[1],.52)-delta*w,.7)
  if(piece===top){
    for(const [i,a,d] of [[-2,mid,r],[-4,piece.stations.at(-5).points[slot],mid]]){
     let v=piece.stations.at(i).points[slot]
     for(let j=0;j<3;j++)v[j]=mix(a[j],d[j],.5)+(j===2?w*.022:0)
    }
  }
 }
 for(const [i,row] of rib.stations.entries()){
   let v=row.points[slot], k=[-.26,-.10,.02,.105][i],scale=[1.04,1.155,1.115,1.07][i]
   v[0]=p[0]*scale;v[1]=y+(p[1]-y)*scale;v[2]=lift+h*k-h*.085*(1-f)*f*4
 }
}
for(let piece of [top,torso,rib])piece.caps.tip=[0,-.25*w,z+.12*h]
}
