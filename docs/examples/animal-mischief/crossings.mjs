import {reachRoute} from './climb.mjs';

export const courses=[
 ['Produce crates','crate','crate',.34,.065],
 ['Bin to picnic table','bin','table',.64,.035],
 ['Cedar fence to shed','fence','roof',.91,.075],
 ['Maple limb to balcony','tree','deck',1.25,.115],
 ['Rooftops','roof','roof',1.42,0]
];
export function crossing(index,reach){
 const [title,left,right,ratio,rise]=courses[index];
 const gap=reach.body*ratio;
 return {title,left,right,ratio,rise,gap,mode:reachRoute(reach,{gap,lip:rise+.08,foot:rise})};
}
const mix=(a,b,u)=>a+(b-a)*u;
const ramp=(a,b,t)=>{
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*(3-2*u);
};

// Distances are measured from the last supporting edge. Pads stay in
// world space through the weight transfer, independently of the root.
export function traverse({mode,gap:g,rise:h},t){
 const r=(a,b)=>ramp(a,b,t);
 const pulse=(a,b,c,d)=>r(a,b)*(1-r(c,d));
 const hop=mode==='hop',stretch=mode==='stretch',short=mode==='step';
 const load=pulse(.12,.45,.48,.83),check=pulse(.25,.86,1.25,1.94);
 const reach=pulse(.44,1.03,1.11,1.62);
 const brace=pulse(.73,.98,1.06,1.35);
 const end=g+.21;
 const airborne=r(.615,1.055),arc=4*airborne*(1-airborne);
 const gather=short?-.39:hop?-.34:-.23;
 const centre=(g-.43)/2;
 let hip=-.67+.074*check,up=0,roll=0,lean=0;
 if(mode){
  hip=mix(-.67,gather,r(.08,.63));
  hip=mix(hip,centre,hop?airborne:r(.48,1.04));
  hip=mix(hip,end,r(1.07,1.87));
  if(hop)hip+=.24*pulse(.69,1.07,1.08,1.88);
  up=h*r(.73,1.71)-load*(hop?.078:.035)-(stretch?.108:.049)*brace;
  if(hop)up+=.163*arc-.083*pulse(1.08,1.35,1.41,1.81);
  lean=(hop?.09:stretch?.095:.05)*reach;
  roll=.055*Math.sin(9*t)*pulse(.05,.31,1.59,1.95);
 }
 const pads=[];
 for(const side of [1,-1])for(const front of [true,false]){
  const lag=side>0?0:1;
  let y=front?-.105:-.652,z=0;
  function swing(a,b,target,height,lift){
   const u=r(a,b);
   y=mix(y,target,u);z=mix(z,height,u)+lift*4*u*(1-u);
  }
  if(!mode){
   if(front&&side>0)swing(.3,.89,-.105+.24*check,0,.065);
   if(front&&side>0)z+=.125*check;
  }else if(front){
   const off=hop?.055:short?.25:.155;
   swing((hop?.58:.29)+lag*off,(hop?1.055:short?.83:.985)+lag*off,g+.09,h,hop?.25:.165);
   swing(lag?1.59:1.27,lag?1.973:1.79,end+.527,h,.119);
  }else{
   const toe=-.09-lag*.021;
   swing(.045+lag*.134,.322+lag*.134,toe-(hop?.16:short?.115:.095),0,.093);
   swing(lag?.602:.46,lag?.715:.598,toe,0,.047);
   swing((hop?.677:1.045)+lag*(hop?.045:.073),(hop?1.49:1.58)+lag*.105,end+.018,h,hop?.136:.123);
  }
  pads.push({side,front,y,z});
 }
 return {hip,up,lean,roll,pads,load,reach,check,
  pitch:mode?h*1.42*reach+(hop?.09*arc:0)-.09*load:-.08*check,
  tail:mode?.09*load+.14*brace+.1*Math.sin(8*t)*reach:.12*check};
}

// Compact rehearsal set. All five lanes share a dusk skyline.
export function buildCrossings(T,reach,vertical){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.035,75);
 camera.up.set(0,0,1);
 scene.background=new T.Color(0xffbf95);scene.fog=new T.FogExp2(0xec9c94,.078);
 const sky=new T.HemisphereLight(0xffede0,0xa67ab4,1.7);
 sky.position.set(0,0,8);scene.add(sky);
 const lamp=new T.DirectionalLight(0xffd594,2.28);
 lamp.position.set(-1,3,5);scene.add(lamp);
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16).rotateX(Math.PI/2);
 const leaf=new T.IcosahedronGeometry(1,0),mats=new Map();
 let parent=scene;
 function shape(x,y,z,w,d,h,c,geo=cube){
  if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));
  const o=new T.Mesh(geo,mats.get(c));
  o.position.set(x,y,z);o.scale.set(w,d,h);parent.add(o);return o;
 }
 const dark=0x352a40,wood=0x955339,honey=0xe5974b,trim=0xffd098;
 for(let i=-8;i<=8;i++){
  const y=i*2.7,z=.34+Math.cos(i*4)*.53;
  shape(-6,y,z-3,2.9,2.63,6,i%2?0xa04532:0x7d3e40);
  for(let j=0;j<11;j++)shape(-4.54,y,z-.13-j*.165,.09,2.62,.011,0xbc6948);
  shape(-6,y,z,3.1,2.8,.21,0x403b4c);
  shape(-4.4,y,z-.114,.31,2.79,.06,0xff9d51);
  shape(-5.1,y+.65,z+.33,.42,.36,.72,0x7f3836);
  for(const s of [-.62,.62]){
   shape(-4.51,y+s,z-.84,.16,.75,1.02,dark);
   shape(-4.42,y+s,z-.84,.03,.57,.83,i%3?0xffbd52:0x484269);
   shape(-4.4,y+s,z-.84,.04,.035,.86,dark);
   shape(-4.4,y+s,z-.76,.04,.6,.048,dark);
   shape(-4.4,y+s,z-1.37,.3,.85,.09,trim);
  }
  const top=1.6+Math.cos(48*i)*1.25;
  shape(-14,y*1.3,top-4,3,3,8,0x483e61);
  for(let j=0;j<3;j++)shape(-12.48,y*1.3+j*.66-.7,top-.48,.03,.38,.32,0xffcc73);
 }
 shape(-14,-2.3,1.2,.22,.22,6.7,0x50465a,round);
 shape(-14,-2.3,4.15,.62,.62,.44,0x50465a,round);
 shape(-14,-2.3,4.98,.06,.06,1.9,dark,round);
 let seed=17;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<76;i++){
  const y=(i%2?-1:1)*(1.6+rand()*3);
  shape(-2.1-rand(),y,-1.4+rand()*1.9,.48,.44,.35,[0xd85527,0xf98b25,0x993935,0xdf4821][i%4],leaf);
 }
 function surface(kind,sign,edge,z){
  const part=(x,y,a,w,d,h,c,geo)=>shape(x,edge+sign*y,z+a,w,d,h,c,geo);
  if(kind==='crate'){
   for(let i=0;i<11;i++)part(0,.08+i*.16,-.028,1.03,.152,.056,i%2?honey:0xc9753e);
   for(let j=0;j<4;j++)part(0,.88,-.17-j*.196,.99,1.74,.165,j%2?0xb06236:0x97452f);
   for(const y of [.07,.87,1.68])part(0,y,-.44,1.07,.094,.78,wood);
  }else if(kind==='bin'){
   part(0,.65,-.81,1.07,1.17,1.46,0x306557);
   part(0,.64,-.084,1.22,1.28,.155,0x284448);
   for(let i=0;i<6;i++)part(0,.1+i*.21,-.02,1.17,.15,.04,0x419277);
   for(const y of [.21,1.07])part(.55,y,-.69,.065,.076,1.1,0x214443);
   part(.56,.64,-.54,.16,.16,.054,honey,round).rotation.y=1.57;
  }else if(kind==='tree'){
   for(let i=0;i<14;i++){
    const r=.258+i*.009+.007*Math.sin(i*2);
    part(0,.092+i*.17,-r,r,r,.183,i%4?0x714330:0x683c2b,round).rotation.x=1.571;
   }
   for(let j=0;j<7;j++){
    const a=.33+j*.42;
    const o=part(.27*Math.sin(a),1.11,-.32+.274*Math.cos(a),.018,.022,2.18,j%2?0x55322a:0x915138,round);
    o.rotation.x=1.57+.06*(1-Math.cos(a));
   }
   for(let j=0;j<3;j++){
    part(0,-j*.005,-.26,.235-j*.071,.235-j*.071,.009,j%2?0x965732:0xd78645,round).rotation.x=1.57;
   }
   part(-.22,.91,.04,.069,.069,1.1,wood,round).rotation.y=-.64;
   for(let i=0;i<11;i++)part(-.54+rand()*.2,.72+rand()*.5,.43+rand()*.35,.15,.16,.13,i%2?0xff9c28:0xd65123,leaf);
   part(0,2.25,0,.4,.4,4,wood,round);
  }else if(kind==='fence'){
   part(0,1.3,-.056,.36,2.6,.112,0xd48552);
   for(let i=0;i<14;i++)part(0,.095+i*.185,-1,.13,.176,1.81,i%2?wood:0x834331);
   for(let j=0;j<12;j++)part(.078,.095+j*.185,-.22,.022,.022,.013,dark,round).rotation.z=1.57;
   part(0,.119,-.93,.25,.215,1.66,0x613d3a);
  }else if(kind==='table'||kind==='deck'){
   for(let i=0;i<14;i++)part(0,.082+i*.164,-.045,1.29,.16,.09,i%2?0xc97641:0xe09152);
   for(const y of [.18,1.8]){
    part(0,y,-.153,1.26,.146,.15,wood);
    for(const x of [-.45,.45])part(x,y,-.85,.14,.14,1.42,wood);
   }
   if(kind==='deck'){
    part(-.63,1.13,.64,.09,2.26,.075,dark);
    for(let j=0;j<12;j++)part(-.63,.06+j*.195,.32,.036,.036,.64,dark);
   }
  }else{
   part(0,1.46,-1.33,2.1,2.68,2.45,0x994939);
   part(0,1.45,-.124,2.21,2.8,.14,trim);
   part(0,1.45,-.042,2.34,2.9,.084,dark);
   for(let i=0;i<8;i++)part(0,.16+i*.371,.001,2.34,.013,.005,0x594655);
   part(1.178,1.45,-.083,.055,2.9,.058,0xc87f4f);
   for(let i=0;i<9;i++)part(1.056,1.46,-.27-i*.135,.012,2.65,.009,0xec9067);
   part(1.09,.23,-.94,.051,.051,1.6,0x3c4151,round);
  }
 }
 function ledge(c){
  const h=c.height;
  shape(0,-1.58,-.14,2.14,3.16,.28,0x765052);
  for(let i=0;i<7;i++)shape(0,-.22-.45*i,-.039,2.18,.44,.078,i%2?0xb37a66:0xb98772);
  if(c.kind==='bench'){
   for(let j=0;j<11;j++)shape(0,.09+j*.18,h-.04,1.25,.171,.08,j%2?honey:0xbc6434);
   for(const y of [.18,1.48]){
    shape(0,y,h-.15,1.18,.12,.14,wood);
    for(const x of [-.47,.47])shape(x,y,h*.46,.116,.13,h*.92,wood);
   }
   shape(-.56,1.01,h+.16,.085,1.97,.34,wood);
   shape(.48,.83,h*.36,.12,1.4,.095,wood);
  }else if(c.kind==='stone'){
   for(let i=0;i<2;i++){
    const high=c.ground[i];
    shape(i?-.345:.345,-.314,high/2,.677,.628,high,i?0x90817a:0xa08c77);
   }
   for(let j=0;j<6;j++)for(let i=0;i<3;i++)
    shape(0,.332+i*.67+.02*(j%2),.108+j*.217,1.35,.658,.205,[0x836d68,0x9b8070,0x907675][(i+j)%3]);
   shape(0,1,h-.101,1.48,2,.195,0xb49982);
   shape(0,1,h-.024,1.53,2,.048,0x819054);
   for(let j=0;j<20;j++)shape(-.62,.16+rand()*1.8,h+.048,.13,.13,.15*rand(),0x92933b,leaf);
  }else if(c.kind==='shed'){
   for(let j=0;j<9;j++)shape(0,.985,.084+j*.165,1.16,1.88,.157,j%2?0x8f5033:0xa55a3e);
   for(const x of [-.53,.53])shape(x,.084,h/2,.104,.16,h,wood);
   shape(0,-.053,c.rail-.046,1.18,.235,.092,honey);
   shape(0,.96,h-.088,1.27,1.91,.142,trim);
   shape(0,.99,h-.028,1.32,1.98,.056,0x37464b);
   for(let i=0;i<8;i++)shape(0,.17+i*.23,h,1.31,.019,.01,0x63757b);
   shape(.59,1.4,h*.46,.04,.54,.73,dark);
   for(const u of [-1,1])for(const v of [-1,1])shape(.62,1.4+u*.117,h*.46+v*.157,.02,.193,.28,0xffb950);
  }else{
   shape(0,.94,h/2,1.68,1.88,h,0x476275);
   shape(0,.94,h-.063,1.75,1.88,.126,0x253a4b);
   for(let j=0;j<4;j++)shape(.85,.23+j*.45,h/2,.014,.023,h-.23,dark);
  }
 }
 const lanes=(vertical||courses).map((site,i)=>{
  const c=vertical?site:crossing(i,reach);
  parent=new T.Group();scene.add(parent);
  if(vertical)ledge(c);
  else {surface(c.left,-1,0,0);surface(c.right,1,c.gap,c.rise)}
  return {...c,group:parent};
 });
 const contacts=Array.from({length:4},()=>{
  const o=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x231430,transparent:true,depthWrite:false}));
  o.scale.set(.084,.13,1);scene.add(o);return o;
 });
 return {scene,camera,lanes,contacts};
}
