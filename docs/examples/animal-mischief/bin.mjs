const pi=Math.PI;
const ramp=(a,b,t)=>{
 const v=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return v*v*(3-2*v);
};
export const porchBin={x:1.26,y:4.32};
export function startDial(){
 return {angle:0,stage:0,time:0,miss:0,elapsed:0};
}
export function warmth(d){
 const target=d.stage===0?1.56:-1.12;
 const delta=target-d.angle;
 return 1-ramp(.07,1.06,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))));
}
export function turn(d,direction,dt){
 d.elapsed+=dt;
 d.miss=Math.max(0,d.miss-dt);
 if(d.stage===2){d.time+=dt;return false}
 const notch=Math.round(d.angle*24/pi);
 d.angle+=direction*dt*(2.5-1.68*warmth(d));
 return notch!==Math.round(d.angle*24/pi);
}
export function listen(d){
 if(d.stage===2)return false;
 if(warmth(d)<.92){d.miss=.46;return false}
 d.stage++;d.miss=0;
 return true;
}
// Seconds since the second click. The hips clear the rim before the
// head drops. Keep the tail and the bin on the same rocking rhythm.
export function rummage(t){
 const enter=ramp(.5,1.23,t),exit=ramp(3.1,3.95,t);
 const dive=enter-exit,wiggle=ramp(1.1,1.42,t)-ramp(2.85,3.24,t);
 const kick=Math.sin((t-1.12)*16)*wiggle;
 const rock=.093*wiggle*Math.sin((t-1.1)*8)+.053*Math.sin(17*t)*(ramp(.85,1.13,t)-ramp(1.13,1.55,t));
 const hop=.53*Math.sin(pi*ramp(.42,1.22,t))+.63*Math.sin(pi*ramp(3.1,4.04,t));
 return {dive,wiggle,kick,rock,hop,exit,
  lid:ramp(.03,.54,t)-ramp(4.12,4.65,t),
  rise:1.02*(ramp(.34,1.04,t)-ramp(3.43,4.04,t))+hop-.09*Math.sin(pi*ramp(.14,.42,t))-.08*Math.sin(pi*ramp(4,4.26,t)),
  spin:ramp(3.78,4.48,t),
  prize:ramp(3.28,3.71,t)-ramp(5.68,6.12,t),
  done:t>=6.3};
}

export function makeBin(T,scene){
 const root=new T.Group(),lid=new T.Group(),dial=new T.Group(),prize=new T.Group();
 root.position.set(porchBin.x,porchBin.y,0);scene.add(root,prize);root.add(lid,dial);
 const green=0x367c60,light=0x59a572,rubber=0x182733,brass=0xd79237,ivory=0xffe599;
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,10);
 const cylinder=new T.CylinderGeometry(1,1,1,40).rotateX(pi/2);
 const mats=new Map();
 function add(parent,g,c,x,y,z,w,d,h){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.66,metalness:c===brass?.45:.04,emissive:c,emissiveIntensity:.24}));
  const m=new T.Mesh(g,mats.get(c));parent.add(m);
  m.position.set(x,y,z);m.scale.set(w,d,h);return m;
 }
 const slab=(...a)=>add(a[0],box,...a.slice(1));
 slab(root,rubber,0,0,.16,.95,.88,.14);
 for(const k of [-1,1]){
  slab(root,green,k*.495,0,.69,.065,.95,1.08).rotation.y=k*.071;
  slab(root,green,0,k*.455,.69,1.02,.065,1.08).rotation.x=-k*.063;
  slab(root,light,k*.536,0,1.207,.083,1.08,.102);
  slab(root,light,0,k*.494,1.207,1.13,.09,.102);
  slab(root,0x28624e,k*.36,-.489,.65,.067,.072,.81).rotation.x=.063;
  for(const [r,x,c] of [[.184,.49,rubber],[.107,.565,0x4e5c5c],[.044,.59,brass]])
   add(root,cylinder,c,k*x,.305,.184,r,r,r*.89).rotation.y=pi/2;
  slab(root,rubber,k*.36,.526,1.24,.145,.13,.14);
 }
 slab(root,0x173f33,0,0,.43,.96,.88,.1);
 lid.position.set(0,.53,1.265);
 slab(lid,0x215741,0,-.53,.042,1.18,1.14,.084);
 slab(lid,light,0,-.53,.107,1.12,1.075,.058);
 for(let i=-2;i<=2;i++)slab(lid,green,i*.192,-.52,.148,.057,.81,.04);
 add(lid,cylinder,rubber,0,0,.04,.064,.064,1.14).rotation.y=pi/2;
 // Dial housing, engraved index marks, pointer and two status lamps.
 dial.position.set(0,-.54,.97);
 for(const [r,y,c] of [[.268,.013,rubber],[.24,-.018,brass],[.212,-.047,0x263b40],[.133,-.076,brass],[.102,-.11,0xffc25c]])
  add(dial,cylinder,c,0,y,0,r,r,.053).rotation.x=pi/2;
 for(let i=0;i<48;i++){
  const a=2*pi*i/48;
  slab(dial,ivory,.178*Math.sin(a),-.079,.178*Math.cos(a),i%4?.007:.015,.012,i%4?.022:.049).rotation.y=a;
 }
 slab(dial,rubber,0,-.154,.047,.028,.02,.092);
 slab(root,ivory,0,-.562,1.228,.041,.036,.062).rotation.y=pi/4;
 const lamps=[-1,1].map(k=>{
  const m=add(root,ball,ivory,-.333,-.546,1.01-k*.072,.043,.034,.043);
  m.material=new T.MeshBasicMaterial();return m;
 });
 // Embossed apple on the bin.
 add(root,ball,ivory,0,-.502,.482,.092,.018,.104);
 add(root,ball,ivory,.049,-.504,.622,.062,.014,.026).rotation.y=-.5;
 const glow=new T.PointLight(0xffb236,0,2.35);root.add(glow);glow.position.z=1.49;
 add(prize,cylinder,0xffe7b7,0,0,.035,.039,.039,.356);
 for(const k of [-1,1])add(prize,ball,0xffe7b7,k*.043,0,-.145,.057,.062,.067);
 add(prize,ball,0xb54917,0,0,.29,.166,.15,.207);
 add(prize,ball,0xe6822b,0,0,.212,.121,.12,.132);
 for(let i=0;i<7;i++)add(prize,ball,0xffc76b,.15*Math.cos(i*2.4),.137*Math.sin(i*2.4),.29+.045*Math.sin(i),.018,.018,.013);
 prize.visible=false;
 function update(d,p){
  const rock=p?.rock||0;
  root.rotation.y=rock;root.position.z=.49*Math.abs(Math.sin(rock));
  lid.rotation.x=-2.03*(p?.lid||0);
  dial.rotation.y=d?.angle||0;
  lamps.forEach((m,i)=>m.material.color.set(!d?0x374538:i<d.stage?0x68ff88:d.miss?0xff4934:i===d.stage?warmth(d)>=.92?0xaaff52:0xffae31:0x374538));
  glow.intensity=(p?.lid||0)*2.4;
  prize.visible=!!p?.prize;
 }
 update();
 return {root,prize,update};
}
