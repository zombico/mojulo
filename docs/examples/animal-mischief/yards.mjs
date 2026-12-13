// Each run drives both the cedar geometry and movement. Shared points are junctions.
export const cap=1.52;
export const runs=[
 [[2.43,6],[2.43,3.5],[18,3.5],[18,10],[18,16],[14.75,16]],
 [[18,10],[14.75,10]],
 [[2.43,8.86],[2.43,15.58]],[[2.43,18.6],[2.43,22.17]]
];
export const rails=runs.flatMap(path=>path.slice(1).map(([u,v],i)=>{
 const [x,y]=path[i],length=Math.hypot(u-x,v-y);
 return {x,y,u,v,length,dx:(u-x)/length,dy:(v-y)/length};
}));
const clamp=(v,max)=>Math.min(max,Math.max(0,v));
export function project(r,x,y){
 const s=clamp((x-r.x)*r.dx+(y-r.y)*r.dy,r.length);
 const a=r.x+s*r.dx,b=r.y+s*r.dy;
 return {x:a,y:b,d:Math.hypot(a-x,b-y),r,s};
}
export function nearRail(x,y){
 return rails.map(r=>project(r,x,y)).sort((a,b)=>a.d-b.d)[0];
}
// Prefer the rail the player is pointing along, including just before or after a T.
export function along(x,y,dx,dy,step){
 let best=null;
 for(const r of rails){
  const p=project(r,x,y),dot=dx*r.dx+dy*r.dy;
  if(p.d>.39 || Math.abs(dot)<.32)continue;
  const s=clamp(p.s+Math.sign(dot)*step,r.length);
  if(s===p.s)continue;
  const score=Math.abs(dot)-p.d*.26;
  if(!best||score>best.score){
   const off=Math.max(0,step-p.d);
   const k=clamp(p.s+Math.sign(dot)*off,r.length);
   const f=p.d?Math.min(1,step/p.d):1;
   best={x:x+(p.x-x)*f+(k-p.s)*r.dx,y:y+(p.y-y)*f+(k-p.s)*r.dy,score};
  }
 }
 return best;
}
export function landing(x,y,dx,dy,clear){
 const candidates=[];
 for(const r of rails){
  if(project(r,x,y).d>.03)continue;
  for(const side of [-1,1])for(const reach of [.87,1.49])for(const offset of [0,.48,-.48,.92,-.92]){
   if(side*(r.dy*dx-r.dx*dy)<-.12)continue;
   const a=x+side*r.dy*reach+offset*r.dx,b=y-side*r.dx*reach+offset*r.dy;
   if(nearRail(a,b).d<.47||!clear(a,b))continue;
   const score=side*(r.dy*dx-r.dx*dy)-Math.abs(offset)*.42-reach*.15;
   candidates.push({x:a,y:b,score});
  }
 }
 return candidates.sort((a,b)=>b.score-a.score)[0];
}
export function yardAt(x,y){
 return x>14&&x<18&&y>3.5&&y<16?(y<10?'Pumpkin patch':'Laundry court'):'';
}
// A quiet raccoon above the sight line can bypass the lane. Solid fences and
// buildings also break ground-level sight. Heading zero faces down the lane.
export function spots(r,x,y,z,blocks){
 if(r.task==='inside'||z>=cap-.01)return false;
 const a=x-r.x,b=y-r.y,len=Math.hypot(a,b);
 if(len>6||a*Math.sin(r.angle)-b*Math.cos(r.angle)<.52*len)return false;
 for(let i=.12;i<len;i+=.09){
  const u=r.x+a*i/len,v=r.y+b*i/len;
  if(blocks.some(([cx,cy,w,d])=>Math.abs(cx-u)<=w&&Math.abs(cy-v)<=d))return false;
 }
 return true;
}

// A lateral-sequence walk. Each paw stays planted for three beats, then
// swings through to its next print. Distance drives phase, even under Shift.
export const railWidth=.22, stride=.69;
export function footfall(distance,side,front){
 const phase=(distance/stride+(side<0 ? .5 : 0)+(front ? .75 : 0))%1;
 const swing=clamp((phase-.75)*4,1);
 const land=swing*swing*(3-2*swing);
 return {
  forward:stride*(.375-phase+land),
  lift:.066*Math.sin(Math.PI*swing)**2,
  lateral:side*railWidth*.203
 };
}
