import {layout,spray,flowing} from './backyard.mjs';

// Furniture stays in the Annex scene, under the street's dusk lighting.
export function furnish(T,scene,soft){
 const pi=Math.PI,cream=0xffebbe,red=0xde4238,iron=0x273248,sea=0x13827e,gold=0xffb63f,
  cedar=0xa65733,white=0xfff6df,black=0x25182b;
 const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,10);
 const rod=new T.CylinderGeometry(1,1,1,14).rotateX(pi/2),mats=new Map();
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
 }
 function piece(g,geo,c,x,y,z,w,d,h){
  if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.17,side:T.DoubleSide}));
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,d,h);g.add(m);return m;
 }
 const oval=(g,...a)=>piece(g,ball,...a),block=(g,...a)=>piece(g,box,...a);
 const post=(g,c,x,y,z,r,h)=>piece(g,rod,c,x,y,z,r,r,h);
 const root=group(scene);
 function blob(x,y,w,d){
  const m=new T.Mesh(new T.PlaneGeometry(w,d),soft(.98));m.material.color.set(0x27162e);
  root.add(m);m.position.set(x,y,.049);return m;
 }
 const spinner=group(root,...layout.tap,.32);
 post(spinner,sea,0,0,-.23,.32,.16);post(spinner,gold,0,0,-.09,.088,.25);
 post(spinner,red,0,0,.04,.071,.64).rotation.x=pi/2;
 oval(spinner,gold,0,.29,.04,.115,.09,.106);
 const path=new T.CatmullRomCurve3([[9.21,-10.64,.43],[9.33,-8.98,.09],[10.08,-8.33,.09],[11.16,-8.18,.103],[10.66,-7.81,.09],[10.01,-8.24,.061],[10.94,-8.4,.071],[...layout.tap,.1]].map(a=>new T.Vector3(...a)));
 piece(root,new T.TubeGeometry(path,60,.045,8),sea,0,0,0,1,1,1);
 const drops=new T.InstancedMesh(ball,new T.MeshBasicMaterial({color:0xa5eeff,transparent:true,opacity:.83,depthWrite:false}),126);
 drops.frustumCulled=false;root.add(drops);
 const dummy=new T.Object3D();
 const puddle=oval(root,0x54868a,10.25,-4.23,.033,1,1,.011);
 const laundry=group(root);
 const towel=new T.PlaneGeometry(1.68,1.32,18,10).rotateX(pi/2);
 const cloth=piece(laundry,towel,white,0,0,0,1,1,1);
 cloth.material=cloth.material.clone();
 const pos=towel.attributes.position,base=pos.array.slice();
 for(const side of [-1,1]){
  block(laundry,cedar,side*.65,0,.66,.085,.12,.23).rotation.y=side*.09;
  block(laundry,gold,side*.65,-.07,.68,.085,.03,.043);
 }
 const peg=group(root,...layout.post,1.07);
 post(peg,red,0,-.17,0,.165,.132).rotation.x=pi/2;
 block(peg,cream,0,-.25,0,.048,.06,.29);
 const shade=group(root,...layout.shade),canopy=group(shade,0,0,2.29);
 post(root,iron,...layout.shade,.075,.36,.14);
 post(shade,cream,0,0,1.16,.046,2.32);post(shade,gold,0,0,1.06,.082,.23);
 oval(shade,gold,0,0,2.32,.093,.093,.113);
 for(let j=0;j<12;j++){
  const a=j*pi/6,c=j%2?cream:red;
  const sector=new T.ConeGeometry(1.24,.49,3,1,true,a,pi/6).rotateX(pi/2);
  piece(canopy,sector,c,0,0,-.245,1,1,1);
  const skirt=new T.CylinderGeometry(1.24,1.24,.14,3,1,true,a,pi/6).rotateX(pi/2);
  piece(canopy,skirt,c,0,0,-.56,1,1,1);
 }
 const grill=group(root),wheels=[];
 for(const s of [-1,1]){
  for(const b of [-1,1]){
   block(grill,iron,.54*s,b*.29,.58,.063,.063,.77);
   const wheel=group(grill,s*.54,b*.34,.186);wheels.push(wheel);
   post(wheel,iron,0,0,0,.163,.113).rotation.x=pi/2;
   post(wheel,cream,0,0,0,.091,.121).rotation.x=pi/2;
   block(wheel,cedar,0,-.064,0,.032,.023,.17);
  }
  block(grill,cedar,s*.767,0,.957,.31,.72,.083);
 }
 block(grill,iron,0,0,.352,1.27,.69,.074);
 oval(grill,red,0,0,.97,.699,.458,.328);
 block(grill,iron,0,0,1.1,1.32,.85,.35);
 for(let i=-6;i<=6;i++)block(grill,0x72647a,i*.095,0,1.297,.041,.77,.052);
 oval(grill,red,0,.39,1.52,.685,.14,.415);
 block(grill,iron,0,.27,1.78,.49,.15,.061);
 for(let i=-1;i<=1;i++)post(grill,cream,.273*i,-.441,1.06,.082,.093).rotation.x=pi/2;
 const lock=block(grill,red,.69,-.37,.31,.2,.19,.074);
 const food=group(root);food.scale.setScalar(1.21);
 oval(food,0xe65628,0,0,0,.363,.107,.109);
 for(let j=-2;j<=2;j++)oval(food,0xffcb43,j*.099,-.056,.084,.067,.022,.025).rotation.z=.53*Math.sin(j*2);
 const dog=group(root),body=group(dog),h=group(body,.43,0,.63);
 const ginger=0xdc762b,biscuit=0xf5a246;
 oval(body,ginger,0,0,.431,.554,.306,.314);
 oval(body,white,.27,0,.415,.299,.33,.32);
 post(body,sea,.312,0,.55,.322,.135);
 oval(body,gold,.53,-.214,.49,.061,.048,.084);
 const feet=[];
 for(const s of [-1,1]){
  for(const b of [-1,1]){
   const leg=group(body,.298*s,b*.174,.29);feet.push(leg);
   oval(leg,biscuit,0,0,-.067,.119,.095,.166);
   oval(leg,white,.041,0,-.192,.137,.11,.08);
  }
  const ear=group(h,-.034,s*.21,.219);ear.rotation.x=-s*.36;
  piece(ear,new T.ConeGeometry(1,1,6).rotateX(pi/2),ginger,0,0,.096,.12,.204,.456);
  piece(ear,new T.ConeGeometry(1,1,6).rotateX(pi/2),0xb75246,.054,0,.083,.087,.139,.323);
 }
 oval(h,biscuit,0,0,.014,.344,.384,.349);
 oval(h,white,.301,0,.056,.065,.085,.21);
 const eyes=[];
 for(const s of [-1,1]){
  oval(h,white,.214,.155*s,-.093,.178,.184,.166);
  const eye=group(h,.299,.163*s,.043);eyes.push(eye);
  oval(eye,black,0,0,0,.048,.061,.077);
  oval(eye,white,.039,-.013,.033,.019,.02,.02);
  oval(h,cream,.261,s*.166,.154,.038,.069,.03).rotation.x=-s*.3;
 }
 oval(h,white,.333,0,-.058,.19,.172,.115);
 oval(h,black,.491,0,.008,.067,.096,.063);
 const tongue=oval(h,0xeb6964,.429,0,-.17,.067,.064,.095);
 const tail=group(body,-.4,0,.501);
 oval(tail,ginger,-.095,0,.1,.111,.112,.213).rotation.y=-.66;
 oval(tail,white,-.192,0,.227,.1,.089,.108);
 const dogShadow=blob(0,0,2.49,1.46),cartShadow=blob(0,0,3.39,2.34);
 blob(...layout.shade,3.4,2.18);blob(...layout.tap,1.32,1);
 oval(root,sea,...layout.bed,.107,.95,.665,.112);oval(root,cream,...layout.bed,.163,.79,.544,.104);
 function update(s){
  const {tap,field,sheet,cart,snack,dog:d}=s,t=field.time;
  spinner.rotation.z=-.74*Math.sin(2.55*t);
  puddle.scale.x=puddle.scale.y=Math.min(1,sheet.wet*1.15);
  let n=0;
  for(let i=0;i<126;i++){
   const a=(t+i*.0087)%1.12;
   if(!flowing(tap,t-a))continue;
   const q=spray(t,a);
   if(q.z<.025)continue;
   dummy.position.set(tap.x+q.x+.086*Math.cos(i*3)*a,tap.y+q.y+.14*Math.sin(i)*a,q.z);
   dummy.scale.setScalar(.021+.017*a);dummy.updateMatrix();drops.setMatrixAt(n++,dummy.matrix);
  }
  drops.count=n;drops.instanceMatrix.needsUpdate=true;
  laundry.position.set(sheet.x,sheet.y,sheet.z);laundry.rotation.z=Math.atan2(layout.end[1]-layout.post[1],layout.end[0]-layout.post[0]);peg.rotation.y=sheet.free?1.5:0;
  cloth.material.color.set(white).lerp(new T.Color(0x65a7ca),sheet.wet);
  for(let i=0;i<pos.count;i++){
   const x=base[i*3],z=base[i*3+2],f=.66-z;
   pos.setXYZ(i,x-.084*f*sheet.v,f*(.074*Math.sin(x*8+t*3)+.111*Math.sin(t*2)),z+.08*sheet.wet);
  }
  pos.needsUpdate=true;
  shade.rotation.y=s.shade.angle;canopy.scale.set(s.shade.folded?.19:1,s.shade.folded?.19:1,s.shade.folded?2.68:1);
  grill.position.set(cart.x,cart.y,0);cartShadow.position.set(cart.x,cart.y,.047);
  for(const w of wheels)w.rotation.y=(cart.x-layout.cart[0])/.16;
  lock.rotation.y=cart.brake?.72:0;lock.material=mats.get(cart.brake?red:sea);
  dog.position.set(d.x,d.y,distanceToBed(d)<.48?.19:0);
  dogShadow.position.set(d.x,d.y,.056);
  dog.rotation.z=d.heading;
  const nap=d.mood==='nap'&&snack.mode!=='mouth',run=d.speed>0;
  body.position.z=nap?-.142:.044*Math.abs(Math.sin(12*t))*Number(run);
  h.position.z=(nap?.416:d.mood==='sniff'?.346:.646)+.026*Math.sin(4*t);
  h.rotation.x=d.mood==='listen'?.38:0;
  tongue.visible=!nap&&snack.mode!=='mouth';
  for(const eye of eyes)eye.scale.z=nap?.11:1;
  feet.forEach((f,i)=>f.rotation.y=nap?.91:run?.58*Math.sin(t*13)*([1,2].includes(i)?-1:1):0);
  tail.rotation.z=.81*Math.sin((nap?2:13)*t);
  if(snack.mode==='mouth'){
   if(food.parent!==h)h.add(food);food.position.set(.427,0,-.144);food.rotation.set(0,0,pi/2);
  }else{
   if(food.parent!==root)root.add(food);
   food.position.set(snack.x,snack.y,snack.z);food.rotation.set(0,0,snack.mode==='air'?t*8:0);
  }
 }
 return update;
}
const distanceToBed=d=>Math.hypot(d.x-layout.bed[0],d.y-layout.bed[1]);
