// Metres, in the strip between the raised beds and the stepping stones.
export const patch={x:15.61,y:6.06};
export const strokes=Array.from({length:6},(_,i)=>.88+i*.35);
export const finish=4.65;
export function closeToSoil(x,y,z){
 return z<.08&&x>15.38&&x<16.72&&y>4.48&&y<7.42&&Math.hypot(x-patch.x,y-patch.y)<1.34;
}
export function scoop(t,side){
 // Lift, reach, rake back through the soil, then settle before switching.
 const u=(t-.55-(side>0?0:.35))/.7;
 const f=u-Math.floor(u);
 const ease=(a,b)=>{
  const k=Math.max(0,Math.min(1,(f-a)/(b-a)));
  return k*k*(3-2*k);
 };
 const pull=ease(.32,.65),reset=ease(.65,1);
 return {y:.49+.118*ease(0,.31)-.265*pull+.147*reset,
  z:.133+.126*Math.sin(Math.PI*ease(0,.33))-.026*(ease(.22,.36)-ease(.56,.66))+.036*Math.sin(Math.PI*reset)};
}
export function makeSoil(T,scene){
 const mound=new T.Group();mound.position.set(patch.x,patch.y,.015);scene.add(mound);
 const rock=new T.DodecahedronGeometry(1),mats=[0x40221c,0x703c28,0xa66338,0x89472a].map(color=>new T.MeshLambertMaterial({color}));
 function clod(i,x,y,z,w,d,h){
  const m=new T.Mesh(rock,mats[i%4]);m.position.set(x,y,z);m.scale.set(w,d,h);mound.add(m);return m;
 }
 clod(0,0,0,.004,.45,.325,.023);
 const centre=clod(1,0,0,.01,.401,.31,.085);
 for(let j=0;j<23;j++){
  const a=j*2.4;
  clod(j,.37*Math.cos(a),.265*Math.sin(a),.021,.065,.054,.035+.018*Math.sin(j));
 }
 const bits=strokes.map((_,i)=>Array.from({length:7},(_,j)=>{
  const r=.018+.018*Math.sin(i+j)**2;
  return clod(j,0,0,0,r,r*.8,r*1.2);
 }));
 const scent=new T.Group();mound.add(scent);
 for(let i=-1;i<=1;i++){
  const curve=new T.CatmullRomCurve3(Array.from({length:17},(_,j)=>
   new T.Vector3(.135*i+.036*Math.sin(j*.42+i),0,.095+j*(i?.017:.024))));
  scent.add(new T.Mesh(new T.TubeGeometry(curve,20,.009,6),new T.MeshBasicMaterial({color:0xbdbdbd})));
 }
 scent.visible=false;
 function update(t){
  centre.scale.z=.085*(1-Math.min(1,Math.max(0,(t-.84)/2)));
  centre.visible=t<2.84;
  bits.forEach((batch,i)=>batch.forEach((m,j)=>{
   const age=t-strokes[i]-.014*j;
   m.visible=age>=0;
   if(!m.visible)return;
   const u=Math.min(1,age/(.36+.026*j)),side=i%2?-1:1;
   m.position.set(side*(.22+(.19+.048*j)*u),.04-(.25+.58*Math.sin(i*3+j)**2)*u,
    .022+(.28+.25*Math.cos(i+j*5)**2)*4*u*(1-u));
   m.rotation.set(u*6,j,u*9);
  }));
 }
 update(0);
 return {update,scent};
}
