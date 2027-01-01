function fighter(guard){
 const root=group(scene), pivot=group(root,0,.89,0), torso=group(pivot), head=group(torso,0,.65,-.025);
 const cloth=guard?0x92251d:0x18415a, silk=guard?0xeb4226:0xf2dfbd, armor=guard?0x382434:0x182538, trim=guard?0xbd4526:0x28778a;
 const shadow=pool(root,0x060414,0,.024,0,2,1.4,1);
 pool(root,0x040212,0,.027,0,1.18,.87,.9);
 pool(root,0x050914,.05,.013,.53,1.14,3.2,.76);
 for(const side of [-1,1])pool(root,0x080318,side*.22,.02,-side*.068,.63,.92,.95);
 const legs=[],arms=[];
 // Layered cuirass, sash and the rounded shoulder line.
 oval(torso,cloth,0,.32,0,.306,.302,.187);
 for(let j=0;j<5;j++){
  const o=tube(torso,armor,0,.12+.068*j,0,.222+j*.017,.24+j*.016,.085,10);o.scale.z=.65;
  const edge=tube(torso,j===4?gold:trim,0,.09+.068*j,0,.246+j*.016,.246+j*.016,.012,10);edge.scale.z=.66;
 }
 tube(torso,cloth,0,.52,0,.119,.225,.123).scale.z=.84;
 tube(torso,silk,0,.536,0,.17,.23,.105).scale.z=.85;
 tube(torso,brass,0,.043,0,.252,.26,.095,12).scale.z=.76;
 tube(torso,gold,0,.052,0,.257,.257,.017).scale.z=.76;
 for(const k of [-1,1]){
  box(torso,black,.155*k,.293,0,.045,.47,.357).rotation.z=-k*.18;
  for(const side of [-1,1]){
   box(torso,gold,.15*k,.31,.183*side,.033,.059,.012);
   box(torso,guard?trim:brass,.081*k,.431,.14*side,.046,.235,.05).rotation.z=-k*.91;
  }
 }
 // Crest on the back, with a split trailing sash.
 for(const z of [-1,1]){
  const disk=tube(torso,gold,0,.292,z*.199,.084,.084,.012,16);disk.rotation.x=pi/2;
  tube(torso,armor,0,.292,z*.207,.063,.063,.012,16).rotation.x=pi/2;
  box(torso,gold,0,.292,z*.217,.073,.073,.014).rotation.z=.785;
 }
 const tails=[];
 for(let i=0;i<2;i++){
  let next=group(torso,-.094,.527,.095);const pieces=[];
  for(let j=0;j<5;j++){
   const length=i===0?.148:.107;
   box(next,silk,0,0,length/2,.108-j*.009,.019,length+.012);
   if(j===4)box(next,trim,0,.011,length*.71,.074,.005,.017);
   pieces.push(next);next=group(next,0,0,length);
  }
  tails.push(pieces);
 }
 // Scabbard, plate skirts, shin guards and split boots.
 beam(torso,black,[-.24,.01,-.08],[-.42,-.32,.92],.042,.032);
 beam(torso,gold,[-.42,-.32,.92],[-.425,-.34,.97],.037);
 for(const k of [-1,1]){
  const hip=group(pivot,k*.135,0,k*.084),knee=group(hip,0,-.4,0);
  tube(hip,cloth,0,-.217,0,.13,.164,.453,9).scale.z=1.15;
  for(let j=0;j<3;j++){
   const skirt=tube(hip,j===2?armor:cloth,0,-.09-j*.119,0,.14+j*.02,.175+j*.019,.14,8);skirt.scale.z=1.16;
   tube(hip,j===2?brass:trim,0,-.145-j*.119,0,.18+j*.02,.18+j*.02,.016,8).scale.z=1.16;
  }
  tube(knee,black,0,-.197,0,.106,.068,.39);
  for(let j=0;j<3;j++)tube(knee,j===2?brass:trim,0,-.115-j*.095,0,.111-j*.012,.108-j*.012,.032);
  box(knee,black,0,-.424,-.046,.155,.113,.29);
  box(knee,brass,0,-.463,-.046,.161,.036,.30);legs.push({k,hip,knee});
  // Articulated forearm and overlapping lacquered shoulder lames.
  const joint=group(torso,.282*k,.438,0),elbow=group(joint,0,-.312,0);
  tube(joint,cloth,0,-.14,0,.112,.103,.33,8);
  for(let j=0;j<4;j++){
   const x=k*(.05+j*.015);
   box(joint,j%2?armor:cloth,x,.053-j*.06,0,.209,.077,.268).rotation.z=k*.19;
   box(joint,j===0?gold:trim,x,.076-j*.06,0,.216,.016,.277).rotation.z=k*.19;
   for(const v of [-1,1])oval(joint,gold,x+.10*k,.06-j*.06,v*.073,.012,.012,.012,0);
  }
  tube(elbow,armor,0,-.14,0,.103,.064,.285);
  for(let j=0;j<3;j++)tube(elbow,j===0?gold:brass,0,-.077-.067*j,0,.103-.009*j,.103-.009*j,.022);
  oval(elbow,black,0,-.307,0,.074,.093,.077);
  arms.push({k,joint,elbow});
 }
 oval(head,0x281d22,0,.056,0,.158,.192,.155,2);
 box(head,guard?0x6a3626:0xbb8154,0,.05,-.126,.218,.105,.069);
 oval(head,armor,0,-.009,-.082,.143,.1,.136);
 for(const k of [-1,1]){
  box(head,black,.067*k,.073,-.167,.09,.027,.015).rotation.z=.19*k;
  box(head,unlit(guard?0xff8141:0xffe9be),.067*k,.068,-.177,.045,.011,.01).rotation.z=.19*k;
 }
 if(guard){
  oval(head,armor,0,.17,0,.202,.145,.2,2);
  for(let j=0;j<4;j++){
   for(const k of [-1,1])box(head,j%2?red:armor,k*(.163+.014*j),.119-.056*j,.036,.051,.067,.286).rotation.z=k*.27;
   box(head,red,0,.125-.053*j,.167,.33,.062,.049);
  }
  tube(head,black,0,.134,-.043,.21,.265,.055,16);
  tube(head,gold,0,.111,-.043,.268,.268,.012,16);
  for(const k of [-1,1]){
   beam(head,gold,[0,.164,-.241],[k*.20,.27,-.216],.047,.035);
   beam(head,gold,[k*.20,.27,-.216],[k*.279,.485,-.164],.037,.001);
   beam(head,0xffe0aa,[k*.084,-.031,-.19],[k*.102,.034,-.212],.019,.001);
  }
  box(head,trim,0,.194,-.244,.101,.101,.04).rotation.z=pi/4;
 }else{
  const hat=group(head,0,.133,0);hat.rotation.x=-.1;
  tube(hat,0xb17639,0,.092,0,.082,.417,.185,32);
  tube(hat,brass,0,-.001,0,.42,.416,.024,40);
  tube(hat,0xfbc476,0,.011,0,.412,.422,.012,40);
  for(let j=0;j<42;j++){
   const a=j*tau/42;
   beam(hat,j%3?0xe0aa66:brass,[cos(a)*.079,.191,sin(a)*.079],[cos(a)*.409,.012,sin(a)*.409],.004,.005,4);
  }
  tube(hat,black,0,.19,0,.062,.106,.042);
  tube(hat,gold,0,.219,0,.041,.056,.027);
 }
 const blade=group(arms[1].elbow,0,-.301,0);
 tube(blade,black,0,.02,0,.026,.026,.41);
 for(let j=0;j<8;j++)tube(blade,brass,0,-.156+.046*j,0,.027,.027,.013,8);
 tube(blade,gold,0,.215,0,.089,.089,.026,12);tube(blade,black,0,.237,0,.05,.05,.03);
 const edge=unlit(guard?0xffd7b1:0xe4ffff);
 for(let j=0;j<9;j++){
  const y=.305+.11*j,x=.00085*j*j;
  box(blade,0x95bfd2,x,y,0,j===8?.021:.043,.117,.014).rotation.z=-.015*j;
  box(blade,edge,x+.018,y,.001,.012,.116,.02).rotation.z=-.015*j;
 }
 for(const limb of [...legs,...arms]){
  if(limb.knee){batch(limb.knee);limb.hip.remove(limb.knee);batch(limb.hip);limb.hip.add(limb.knee)}
  else{if(limb.k===1)limb.elbow.remove(blade);batch(limb.elbow);if(limb.k===1)limb.elbow.add(blade);
   limb.joint.remove(limb.elbow);batch(limb.joint);limb.joint.add(limb.elbow)}
 }
 batch(head);batch(blade);
 const aura=glow(blade,0,.91,0,0xff8725,.87,0);
 const arc=mesh(root,new T.RingGeometry(1.02,1.12,32,1,-1.05,2.1),new T.MeshBasicMaterial({
  color:guard?0xff8a39:0x99f7ff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),0,1,0);
 arc.rotation.set(-1.24,.23,1.45);
 let stride=0,last=vec(),fall=0;
 function pose(e,t,dt){
  const [x,y,z]=e.transform.pos;
  root.position.set(-y,z,-x);root.rotation.y=e.transform.heading;
  const shift=Math.min(.22,last.distanceTo(root.position));
  last.copy(root.position);stride+=shift*5.3;
  const moving=e.moving?1:0,walk=sin(stride)*moving;
  const roll=e.dodgeT??0,hit=e.staggerT===null||e.staggerT===undefined?0:sin((1-e.staggerT)*2.7);
  const swing=e.swingT,attack=swing!=null&&!hit&&e.body.hp>0;
  const at=guard?.54:.32;
  const wind=attack?clamp((swing+.035)/at,0,1):0;
  const slash=attack?clamp((swing-at+.10)/.21,0,1):0;
  const pull=attack?sin(wind*pi*.5)*(1-clamp((swing-.62)/.38,0,1)):0;
  fall=e.body.hp<=0?Math.min(1,fall+dt*2.8):0;
  const fold=sin(roll*pi), breath=sin(t*2.6+(guard?1:0));
  pivot.position.y=.847+.013*breath-.025*Math.abs(walk)-.33*fold-.67*fall;
  pivot.rotation.x=-roll*tau+fall*1.47;
  torso.rotation.set(-.095-.14*moving+.28*hit-.22*slash*pull,.13+pull*(.73-slash*1.93),hit*.24);
  head.rotation.y=-torso.rotation.y*.6;
  for(const {k,hip,knee} of legs){
   hip.rotation.set(.23+k*(.16+.53*walk)+fold*.88,0,k*.21);
   knee.rotation.x=-.44-.29*Math.abs(walk)-1.08*fold;
  }
  for(const {k,joint,elbow} of arms){
   joint.rotation.set(k===1?-.07+1.2*pull+.03*breath:.48-.22*walk,k*.22,k*(.34+.15*pull));
   elbow.rotation.x=k===1?1.04+.23*pull:.71+.24*breath;
  }
  // Blade orientation in torso space keeps its hilt attached through the cut.
  const hand=arms[1].elbow;
  const direction=vec(.25-1.12*slash*pull, .89+pull*(.53-2.03*slash)+.064*breath,-.242+.65*pull*(1-slash)).normalize();
  blade.quaternion.setFromUnitVectors(up,direction).premultiply(arms[1].joint.quaternion.clone().multiply(hand.quaternion).invert());
  tails.forEach((pieces,i)=>pieces.forEach((p,j)=>p.rotation.set((j?0:.35)+.18*sin(t*4-j+i)-moving*.08,(j?0:-.7+i*.59)+.11*cos(t*4-j+i),.25*cos(t*3+i))));
  aura.material.opacity=guard&&attack&&swing<.53?wind:0;
  arc.material.opacity=attack?sin(slash*pi)*.84:0;
  shadow.position.y=.021-z;
 }
 return {root,pose};
}
const ronin=fighter(false),guard=fighter(true);
