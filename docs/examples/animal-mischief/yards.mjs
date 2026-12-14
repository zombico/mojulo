// Each run drives both the cedar geometry and movement. Shared points are junctions.
export const cap=1.52;
// Rear gates open north onto the shared lane. Each lot owns the ground
// between its two side fences, all the way back to its house.
export const rear=.31,lane=1.58,gateHalf=.84;
export const lots=[
 {left:8.58,right:17.38,gate:14.84,wall:-10.72},
 {left:17.38,right:22.37,gate:20.69,wall:-11.48},
 {left:22.37,right:27.2,gate:24.28,wall:-10.29}
];
// East of the laneway the rear lot lines coincide. One shared cap
// connects both rows. Breaks in side runs are gates between neighbours.
export const gardens=[
 {left:27.2,right:33.4,south:-10.66,north:10.35,labels:['Harvest beds','Wash day']},
 {left:33.4,right:39.6,south:-9.7,north:11.05,labels:['Supper club','Paddling pool']},
 {left:39.6,right:45.8,south:-10.9,north:9.9,labels:['Pumpkin patch','Rose terrace']}
];
export function gardenAt(x,y){
 const lot=gardens.find(g=>x>=g.left&&x<=g.right);
 return lot&&y>=lot.south&&y<=lot.north?lot.labels[Number(y>rear)]:'';
}
export const runs=[
 [[27.2,rear],[45.8,rear]],
 [[27.2,2.65],[27.2,10.35]],
 [[33.4,-9.7],[33.4,4.05]],[[33.4,5.66],[33.4,10.35]],
 [[39.6,-9.7],[39.6,-5.64]],[[39.6,-4.06],[39.6,9.9]],
 [[45.8,-10.9],[45.8,9.9]],
 ...lots.flatMap(({left,right,gate,wall},i)=>[
  [[left,Math.max(wall,lots[i-1]?.wall??wall)],[left,rear],[gate-gateHalf,rear]],
  [[gate+gateHalf,rear],[right,rear]]
 ]),
 [[lots.at(-1).right,rear],[lots.at(-1).right,gardens[0].south]],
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

// The ends of these supports meet the same caps, limbs and roof edges
// that the renderer constructs. No airborne gap or upward snap is needed.
export const garages=[
 {x:25,y:14,w:5.56,d:8.6},
 {x:25,y:21.32,w:5.56,d:6.04}
];
export function onRoof(x,y){
 return garages.some(g=>Math.abs(x-g.x)<=g.w/2-.075&&Math.abs(y-g.y)<=g.d/2+.00001);
}
export function highRoutes(trees,roof){
 const paths=[];
 function add(kind,x,y,z,u,v,h,tree=null){
  const length=Math.hypot(u-x,v-y);
  paths.push({kind,x,y,z,u,v,h,length,dx:(u-x)/length,dy:(v-y)/length,tree});
 }
 for(const s of trees){
  const h=s.steps.at(-1),start=s.x-s.branch+.31;
  add('branch',start,s.y,h,s.x-.86,s.y,h,s);
  if(s.y===6)add('arbor',18,6,cap,start,6,h,s);
  add('fork',24.8,s.y,h,24.8,s.y===6?9.86:24.18,roof,s);
 }
 add('trellis',18,16,cap,22.42,16,roof);
 return paths;
}
export function supportPoint(r,x,y){
 const p=project(r,x,y);
 return {...p,z:r.z+(r.h-r.z)*p.s/r.length};
}
// A turn can be queued slightly before the joint. Spend the available
// movement reaching it before advancing on the next support.
export function highStep(paths,x,y,z,a,b,step){
 let best=null;
 for(const r of paths){
  const p=supportPoint(r,x,y),dot=a*r.dx+b*r.dy;
  if(p.d>.38||Math.abs(z-p.z)>.16||Math.abs(dot)<.53)continue;
  if((dot<0&&p.s<1e-6)||(dot>0&&p.s>r.length-1e-6))continue;
  const score=Math.abs(dot)-p.d*.36;
  if(best&&best.score>=score)continue;
  const ds=Math.sign(dot)*Math.max(0,step-p.d)/Math.hypot(1,(r.h-r.z)/r.length);
  const q=clamp(p.s+ds,r.length);
  const f=p.d?Math.min(1,step/p.d):1;
  best={x:x+(p.x-x)*f+(q-p.s)*r.dx,y:y+(p.y-y)*f+(q-p.s)*r.dy,
   z:z+(p.z-z)*f+(q-p.s)*(r.h-r.z)/r.length,r,score,s:q};
 }
 return best;
}
