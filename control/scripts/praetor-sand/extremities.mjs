import {heroHand,HAND_POSES,DIGITS,CURL_LINKS} from '../../lib/graph/polygonizer/hero-hand.js';
import {FOOT_FORM} from '../../lib/graph/polygonizer/hero-foot.js';
const {sin,cos,PI,hypot}=Math;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const diff=(a,b)=>a.map((v,i)=>v-b[i]);
const unit=v=>v.map(x=>x/(hypot(...v)||1));

const brass=[183,128,56],dark=[51,46,43];
export const eye=[-39,-147,335];
const at=([x,y,z])=>[x*1920,z*1780,y*2020];
function handForm(held){
 const curl=held?HAND_POSES.grip:{thumb:5,index:6,middle:10,ring:14,little:17};
 return heroHand({wrist:[0,0,0],elbow:[0,0,1],len:.093,X:1,curl,wide:1.13});
}
// Retain rest-space samples. Each child rotates around the source hand joint.
export function fingerMounts(s,steel,held=s>0){
 const side=s>0?'L':'R',prefix=(held?'closed':'free')+(steel?'Steel':'Glove');
 const {joints,segments}=handForm(held);
 const nodes=[];
 for(const [index,name] of DIGITS.entries()){
  let prev=[0,0,0],parentId=(steel?'fist':'grip')+side;
  const keys=index?['Mcp','Pip','Dip']:['Cmc','Mcp','Ip'];
  for(const [link,key] of keys.entries()){
   const pivot=at(joints[name+key+'$S'].at);
   pivot[0]*=s;
   const part=prefix+name+link;
   const id=s<0&&held?part+"R":part;
   nodes.push({id,part,parentId,s,at:diff(pivot,prev),offset:pivot.map(v=>-v),apart:[0,0,0],
    ...(link===2?{tip:at(segments[index+1].caps.tip)}:{}),layer:steel?1:0,...(steel?{}:{coveredAt:1}),digit:{...(s<0&&held?{held}:{}),index,link,weight:CURL_LINKS[index?'finger':'thumb'][link]}});
   prev=pivot;parentId=id;
  }
 }
 return nodes;
}
export function extremities(grain,flush,tube){
 const out={};
 // Sample the hero's actual finger rings, including the opposed thumb. Coat each
 // phalanx separately, leaving the flexible joint visible between scales.
 for(const held of [true,false]){
  const {segments}=handForm(held);
  for(const armored of [false,true]){
   for(const [digit,seg] of segments.entries()){
    const prefix=(held?'closed':'free')+(armored?'Steel':'Glove');
    const rings=seg.stations.map(st=>Object.values(st.points).map(at));
    const cap=at(seg.caps.tip);
    rings.push(rings[0].map(()=>cap));
    for(let j=1;j<rings.length;j++){
     const a=rings[j-1],b=rings[j],rows=Math.ceil(Math.max(...a.map((p,k)=>hypot(...diff(p,b[k]))))/3);
     for(let r=0;r<=rows;r++){
      const f=r/rows,R=a.map((p,k)=>mix(p,b[k],f)),mid=R.reduce((v,p,i)=>mix(v,p,1/(i+1)),[0,0,0]);
      for(let k=0;k<R.length;k++){
       const A=R[k],B=R[(k+1)%R.length],count=Math.ceil(hypot(...diff(A,B))/3);
       for(let h=0;h<count;h++){
        const p=mix(A,B,h/count),n=unit(diff(p,mid)),edge=r<2&&j>1;
        const metal=armored&&(digit||n[0]>-.28)&&j<rings.length-1;
        const v=116+37*cos(6*h/count)+45*(f>.78);
        const trim=metal&&edge&&(j===2||!digit);
        grain(metal?p.map((x,i)=>x+n[i]*(edge?1:4+2*sin(f*PI))):p,n,trim?brass:metal?[v,v+2,v+6]:dark,3.6,trim?1:metal?0:4);
       }
      }
     }
     if(digit&&(j===2||j===3||j===5)){
      // A leather joint under the open edge prevents daylight through a bent knuckle.
      if(j<5){
       const c=b.reduce((v,p,i)=>mix(v,p,1/(i+1)),[0,0,0]);
       for(let h=0;h<12;h++)for(let k=0;k<24;k++){
        const u=h*PI/11,v=k*PI/12,n=[sin(u)*cos(v),sin(u)*sin(v),cos(u)];
        grain(c.map((x,i)=>x+n[i]*(digit===1?18:14)),n,dark,4,4);
       }
      }
      out[prefix+DIGITS[digit-1]+(j===5?2:j-2)]=flush();
     }
    }
    if(!digit)out[prefix]=flush();
    if(armored&&digit>1){
     const knuckle=rings[0].reduce((v,p,i)=>mix(v,p,1/(i+1)),[0,0,0]);
     tube(knuckle,[knuckle[0]+27,knuckle[1],knuckle[2]],18,9,brass,3);
     out[prefix]=Buffer.concat([out[prefix],flush()]);
    }
   }
   if(held)tube([0,-25,0],[-17,-112,5],38,37,dark,3);
   for(let j=0;j<3;j++)tube([0,22-j*22,0],[0,1-j*22,0],65-j*5,59-j*5,armored?[121,125,129]:dark,4);
   const palm=(held?'closed':'free')+(armored?'Steel':'Glove');
   out[palm]=Buffer.concat([out[palm],flush()]);
  }
 }
 // The boot follows the heel, instep and asymmetric forefoot stations. Extend
 // past the hallux into a turned-up toe box and lap the plates down the vamp.
 const foot=FOOT_FORM.male;
 const rows=foot.rings.map(([u,,top,o,i,arch])=>[u*1960,top*1980,o*1930,i*1930,arch*1100]);
 rows.unshift([-111,47,6,6,0]);
 rows.push([(foot.knuckle+foot.toes.hallux[1])*1960-40,52,73,77,0],[296,41,52,64,0],[324,28,15,30,0],[330,18,1,1,0]);
 for(const armor of [false,true]){
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],steps=Math.ceil(hypot(...diff(b,a))/3.8);
   for(let j=0;j<steps;j++){
    const [z,height,o,inward,arch]=mix(a,b,j/steps);
    const band=(z+120)%54,lip=armor&&band<8&&z>4&&z<244,sole=-122+arch+Math.max(0,z-245)*.17;
    for(let k=0;k<150;k++){
     const t=2*PI*k/150,c=cos(t),s=sin(t),base=c<-.62;
     const x=(s<0?inward:o)*Math.sign(s)*Math.abs(s)**.72;
     const y=sole+18+(height+Math.min(22,Math.max(0,z-125)*.24))*Math.max(0,(c+.62)/1.62)**.79;
     const taper=(a[2]+a[3]-b[2]-b[3])/(2*(b[0]-a[0]));
     const n=unit([s,c,taper*s*s-(b[1]-a[1])*Math.max(0,c)/(b[0]-a[0])+(lip?.42:0)]);
     const v=129+26*cos(t*7)+18*sin(z*.13+t)+36*(band>47)+16*cos(23*t+.47*z);
     const trim=lip&&band<4||z>272&&z<278;
     const reach=z*.86;
     const lipHeight=lip?9:0;
     if(!base)grain([x+(armor?10+lipHeight:0)*s,y+(armor?12+lipHeight:0)*Math.max(0,c),reach],n,armor?(trim?brass:[v,v+3,v+7]):dark,4.9,armor?(trim?1:0):4);
     if(k<2)for(let h=0;h<=21;h+=3)grain([(k?o:-inward)*.86,sole+h,reach],[k?1:-1,0,0],armor&&h===18?brass:dark,4.6,armor&&h===18?1:4);
    }
    for(let x=-inward*.94;x<o*.94;x+=4)grain([x,sole,z*.86],[0,-1,0],dark,4.8,4);
   }
  }
  // Close the last ring with a convex toe cap and a rolled lower edge.
  for(let i=-12;i<=12;i++)for(let j=-10;j<=10;j++){
   const u=i/12,v=j/10,q=1-u*u-v*v;
   if(q<0)continue;
   const p=[-5+40*u,-66+31*v,270+18*Math.sqrt(q)];
   grain(p,unit([u,v,Math.sqrt(q)]),armor?[133,138,142]:dark,4.5,armor?0:4);
  }
  out[armor?'platedBoot':'shoe']=flush();
 }
 return out;
}
