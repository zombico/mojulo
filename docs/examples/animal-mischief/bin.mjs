const pi=Math.PI;
const ramp=(a,b,t)=>{
 const v=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return v*v*(3-2*v);
};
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

export function makeBin(T,scene,site){
 const root=new T.Group(),lid=new T.Group(),dial=new T.Group(),prize=new T.Group();
 root.position.set(site.x,site.y,0);scene.add(root,prize);root.add(lid,dial);
 const rise=site.rise||0;
 const green=site.crate?0x58485b:rise?0x285684:0x367c60,light=site.crate?0xae6951:rise?0x568db1:0x59a572,rubber=0x182733,brass=0xd79237,ivory=0xffe599;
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
  slab(root,green,k*.495,0,.69+rise/2,.065,.95,1.08+rise).rotation.y=k*.071;
  slab(root,green,0,k*.455,.69+rise/2,1.02,.065,1.08+rise).rotation.x=-k*.063;
  slab(root,light,k*.536,0,1.207+rise,.083,1.08,.102);
  slab(root,light,0,k*.494,1.207+rise,1.13,.09,.102);
  slab(root,0x28624e,k*.36,-.489,.65+rise/2,.067,.072,.81+rise).rotation.x=.063;
  for(const [r,x,c] of [[.184,.49,rubber],[.107,.565,0x4e5c5c],[.044,.59,brass]])
   add(root,cylinder,c,k*x,.305,.184,r,r,r*.89).rotation.y=pi/2;
  slab(root,rubber,k*.36,.526,1.24+rise,.145,.13,.14);
 }
 slab(root,0x173f33,0,0,.43,.96,.88,.1);
 lid.position.set(0,.53,1.265+rise);
 slab(lid,0x215741,0,-.53,.042,1.18,1.14,.084);
 slab(lid,light,0,-.53,.107,1.12,1.075,.058);
 for(let i=-2;i<=2;i++)slab(lid,green,i*.192,-.52,.148,.057,.81,.04);
 add(lid,cylinder,rubber,0,0,.04,.064,.064,1.14).rotation.y=pi/2;
 // Dial housing, engraved index marks, pointer and two status lamps.
 dial.position.set(0,-.54,.97+rise);
 for(const [r,y,c] of [[.268,.013,rubber],[.24,-.018,brass],[.212,-.047,0x263b40],[.133,-.076,brass],[.102,-.11,0xffc25c]])
  add(dial,cylinder,c,0,y,0,r,r,.053).rotation.x=pi/2;
 for(let i=0;i<48;i++){
  const a=2*pi*i/48;
  slab(dial,ivory,.178*Math.sin(a),-.079,.178*Math.cos(a),i%4?.007:.015,.012,i%4?.022:.049).rotation.y=a;
 }
 slab(dial,rubber,0,-.154,.047,.028,.02,.092);
 slab(root,ivory,0,-.562,1.228+rise,.041,.036,.062).rotation.y=pi/4;
 const lamps=[-1,1].map(k=>{
  const m=add(root,ball,ivory,-.333,-.546,1.01+rise-k*.072,.043,.034,.043);
  m.material=new T.MeshBasicMaterial();return m;
 });
 // The steel foot rail supports both rear paws once the hands catch.
 if(rise){
  slab(root,rubber,0,-.698,rise-.046,1.14,.52,.083);
  slab(root,brass,0,-.95,rise-.035,1.14,.04,.074);
  for(let i=-4;i<=4;i++)slab(root,light,i*.118,-.72,rise,.052,.41,.014);
  for(const k of [-1,1])slab(root,rubber,k*.43,-.556,rise*.5,.094,.2,rise);
 }
 if(site.crate){
  const {x,height:h}=site.crate;
  const crate=new T.Group();scene.add(crate);crate.position.set(site.x+x,site.y-1.01,0);
  for(let i=-2;i<=2;i++)slab(crate,i%2?0xd38a48:0xe4a75a,i*.168,0,h-.028,.16,.79,.056);
  for(const k of [-1,1]){
   slab(crate,0x84422b,k*.37,0,h/2,.065,.76,h-.08);
   for(const z of [.083,h-.115])slab(crate,0xb96536,0,k*.36,z,.82,.064,.12);
   for(const j of [-1,1])slab(crate,0x623d34,k*.345,j*.365,h*.43,.08,.096,h*.86);
  }
 }
 // Embossed apple on the bin.
 add(root,ball,ivory,0,-.502,.482,.092,.018,.104);
 add(root,ball,ivory,.049,-.504,.622,.062,.014,.026).rotation.y=-.5;
 let item=null;
 function setPrize(id){
  if(item===id)return;
  prize.clear();
  item=id;
  prize.add(trinket(T,id));
 }
 prize.visible=false;
 function update(d,p){
  const rock=p?.rock||0;
  root.rotation.y=rock;root.position.z=.49*Math.abs(Math.sin(rock));
  lid.rotation.x=-2.03*(p?.lid||0);
  dial.rotation.y=d?.angle||0;
  lamps.forEach((m,i)=>m.material.color.set(!d?0x374538:i<d.stage?0x68ff88:d.miss?0xff4934:i===d.stage?warmth(d)>=.92?0xaaff52:0xffae31:0x374538));

  prize.visible=!!p?.prize;
 }
 update();
 return {root,prize,setPrize,update};
}

// Shared geometry for Grande's hand and the backpack thumbnails.
let kit;
export function trinket(T,id){
 const group=new T.Group();
 kit??={sphere:new T.SphereGeometry(1,20,12),box:new T.BoxGeometry(),
  disk:new T.CylinderGeometry(1,1,1,32).rotateX(Math.PI/2),
  wedge:new T.CylinderGeometry(1,1,1,3).rotateX(Math.PI),ring:new T.TorusGeometry(1,.31,10,32).rotateX(Math.PI/2),colors:new Map()};
 const {sphere,box,disk,ring,colors}=kit;
 const add=(shape,c,x,y,z,w,d,h)=>{
  if(!colors.has(c))colors.set(c,new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.28,roughness:.7}));
  const m=new T.Mesh(shape,colors.get(c));
  m.position.set(x,y,z);m.scale.set(w,d,h);group.add(m);return m;
 };
 const dot=(c,x,y,z,r)=>add(sphere,c,x,y,z,r,r,r);
 const coin=(c,x,y,z,r,h)=>add(disk,c,x,y,z,r,r,h).rotation.x=Math.PI/2;
 const gold=0xffb329,bun=0xe58227,red=0xce3021,cream=0xffe7b7,brown=0x72321e,leaf=0x559538;
 if(id==='chicken'){
  add(disk,cream,0,0,.035,.039,.039,.356);
  for(const k of [-1,1])dot(cream,k*.043,0,-.145,.057);
  add(sphere,0xb54917,0,0,.29,.166,.15,.207);
  add(sphere,bun,0,0,.212,.121,.12,.132);
  for(let i=0;i<7;i++)dot(0xffc76b,.15*Math.cos(i*2.4),.137*Math.sin(i*2.4),.29+.045*Math.sin(i),.018);
 }else if(id==='pizza'){
  add(kit.wedge,gold,0,0,.12,.33,.064,.39);
  add(sphere,bun,0,0,.31,.312,.066,.061);
  for(const [x,z] of [[-.12,.21],[.1,.19],[0,.013]])coin(red,x,-.045,z,.057,.02);
 }else if(id==='donut'){
  for(const [y,c] of [[0,bun],[-.055,0xb25b27]])add(ring,c,0,y,.16,.196,.24,.196);
  for(let i=0;i<15;i++)add(box,[cream,gold,0xf57b91][i%3],.196*Math.cos(i*2.4),-.13,.16+.196*Math.sin(i*2.4),.05,.016,.015).rotation.y=i;
 }else if(id==='apple'){
  for(const k of [-1,1])add(sphere,red,k*.076,0,.13,.168,.193,.213);
  add(box,brown,0,0,.35,.031,.033,.16).rotation.y=.19;
  add(sphere,leaf,.1,0,.39,.107,.053,.041).rotation.y=-.25;
 }else if(id==='hotdog'){
  for(const k of [-1,1])add(sphere,bun,k*.078,0,.14,.09,.089,.29);
  add(sphere,red,0,-.066,.14,.072,.082,.342);
  for(let i=0;i<25;i++)dot(gold,.043*Math.sin(i*.61),-.143,-.063+i*.018,.018);
 }else if(id==='cookie'){
  coin(0xc76c30,0,0,.15,.243,.087);
  for(let i=0;i<12;i++)dot(0x4a231c,.055*Math.sqrt(i)*Math.cos(i*2.4),-.04,.15+.055*Math.sqrt(i)*Math.sin(i*2.4),.034);
 }else if(id==='corn'){
  add(sphere,gold,0,0,.18,.113,.113,.28);
  for(let j=0;j<9;j++)for(let i=0;i<6;i++){
   const a=i*.55+.18,r=.093-.002*(j-4)**2;
   dot(j%2?gold:0xffdd53,r*Math.cos(a),-r*Math.sin(a),j*.052-.03,.032);
  }
  for(const k of [-1,1])add(sphere,leaf,k*.094,-.02,-.008,.054,.069,.179).rotation.y=k*.43;
 }else if(id==='burger'){
  for(const [c,h,r] of [[bun,-.018,.094],[leaf,.04,.045],[brown,.114,.068],[gold,.177,.034],[red,.21,.043],[bun,.276,.132]])
   add(sphere,c,0,0,h,.261,.218,r);
  for(let i=-2;i<=2;i++)add(sphere,cream,i*.064,-.127,.379-.006*i*i,.019,.018,.01);
 }else if(id==='pretzel'){
  for(const k of [-1,1])add(ring,bun,k*.095,0,.14,.123,.16,.154).rotation.y=k*.52;
  add(sphere,bun,0,-.025,.019,.199,.053,.05);
  for(const k of [-1,1])add(box,bun,0,-.03,.14,.062,.059,.334).rotation.y=k*.73;
 }else if(id==='token'){
  coin(gold,0,0,.14,.24,.055);coin(0x9f5428,0,-.041,.14,.2,.034);
  add(box,gold,0,-.067,.14,.055,.04,.26);add(box,gold,0,-.067,.25,.25,.04,.05);
 }else if(id==='key'){
  add(ring,gold,0,0,.33,.117,.117,.1);
  add(box,gold,0,0,.04,.065,.067,.36);
  for(const z of [-.1,-.013])add(box,gold,.057,0,z,.16,.07,.054);
 }else if(id==='marble'){
  dot(0x218798,0,0,.14,.23);add(sphere,0x98e8ac,0,-.211,.14,.055,.031,.17).rotation.y=.44;
  dot(cream,-.082,-.183,.248,.047);
 }else if(id==='bell'){
  add(ring,gold,0,0,.34,.073,.073,.07);
  dot(gold,0,0,.11,.213);dot(brown,0,-.202,.085,.048);
  add(box,brown,0,-.2,.045,.024,.031,.091);
  dot(cream,-.081,-.181,.18,.032);
 }else if(id==='acorn'){
  add(sphere,gold,0,0,.1,.18,.18,.22);
  add(sphere,brown,0,0,.264,.204,.204,.1);
  add(disk,brown,.034,0,.379,.029,.029,.14).rotation.y=.45;
  for(let i=0;i<15;i++)dot(bun,.185*Math.cos(i*.419),.185*Math.sin(i*.419),.251,.029);
  dot(cream,-.066,-.157,.153,.033);
 }else if(id==='button'){
  coin(red,0,0,.14,.22,.068);add(ring,0xe75b31,0,-.027,.14,.19,.19,.102);
  for(const x of [-.053,.053])for(const z of [.09,.19])coin(0x531f23,x,-.044,z,.029,.02);
 }
 return group;
}

// Relative to the dial face. The approach clock is separate from the
// combination so input during the reach cannot turn or confirm a notch.
export function binEntry(time,site,route){
 const assisted=!!site.crate&&!!route;
 const start=assisted?1.04:0;
 const t=time-start,hop=route==='hop',refuse=!route;
 const align=ramp(0,.4,time),step=assisted?ramp(.29,.96,time):0;
 const probe=ramp(.34,.77,t)*(1-ramp(.83,1.08,t));
 const push=hop?ramp(.96,1.44,t):0;
 const catchAt=hop?1.44:.86;
 const grab=route?ramp(catchAt-.23,catchAt,t):0;
 const settle=ramp(catchAt+.1,catchAt+.61,t);
 const brace=hop?ramp(.76,.98,t)*(1-ramp(.98,1.19,t)):0;
 const board=assisted?site.crate.height:0;
 const rise=board*step+(site.rise-board)*push;
 const lift=rise+.078*Math.sin(Math.PI*step)-.107*brace+
  .092*Math.sin(Math.PI*push)+Number(hop)*.106*grab*(1-settle);
 const roll=hop?ramp(.97,1.12,t)*(1-ramp(1.12,1.39,t)):
  (refuse?1:.46)*probe;
 return {align,step,probe,push,grab,settle,brace,lift,roll,
  ready:!refuse&&t>=catchAt+.61,failed:refuse&&t>=1.19};
}
