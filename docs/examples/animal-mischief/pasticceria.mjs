// An open-front stage. Grande walks in front of the furniture, so every
// machine and its connections can be read from a single camera direction.
export function bakerySet(T){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,4,-4,.1,100);
 scene.background=new T.Color(0x241a32);camera.up.set(0,0,1);
 const pi=Math.PI,V=T.Vector3;
 const ink=0x322338,oak=0x814130,honey=0xd88342,brass=0xf5b94d,flour=0xffe9bb,
  jam=0xbd3736,green=0x207473,mint=0x70b8a0,white=0xfff5db,plum=0x723252;
 const cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,14,9),drum=new T.CylinderGeometry(1,1,1,16).rotateX(pi/2);
 const mats=new Map();
 function group(x,y,z,parent=scene){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
 }
 function part(shape,x,y,z,w,d,h,c,parent){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.79,
   emissive:c,emissiveIntensity:c===0xffd970?1.1:.11}));
  const m=new T.Mesh(shape,mats.get(c));m.position.set(x,y,z);m.scale.set(w,d,h);
  (parent||scene).add(m);return m;
 }
 const box=(...a)=>part(cube,...a),oval=(...a)=>part(round,...a);
 const wheel=(x,y,z,r,d,c,p)=>part(drum,x,y,z,r,r,d,c,p).rotateX(pi/2);
 function bar(x,z,u,v,y,w,c,p){
  box((x+u)/2,y,(z+v)/2,Math.hypot(u-x,v-z),w,w,c,p).rotation.y=-Math.atan2(v-z,u-x);
 }
 const lamp=(x,y,z,range)=>{
  const l=new T.PointLight(0xffb44e,4.8,range,1.4);l.position.set(x,y,z);scene.add(l);
 };
 scene.add(new T.HemisphereLight(0xffefda,0xffc3bd,1.57));
 const sun=new T.DirectionalLight(0xffdeb1,1.6);sun.position.set(-5,-9,13);scene.add(sun);
 function windowAt(x,z){
  box(x,2.27,z,1.8,.21,2.36,oak);
  box(x,2.1,z,1.56,.18,2.11,0x684f91);
  for(let j=0;j<6;j++){
   const h=.4+.58*Math.sin(j*12.2+x)**2;
   box(x-.65+j*.26,1.98,z-1+h/2,.24,.04,h,0x38304f);
   for(let k=0;k<3;k++)box(x-.63+j*.26,1.94,z-1+h-.13-k*.11,.05,.02,.045,k===1?0xffd970:0xb47a79);
  }
  for(const a of [-.81,0,.81])box(x+a,1.9,z,.066,.084,2.15,flour);
  for(const a of [-1.04,.25,1.04])box(x,1.9,z+a,1.7,.1,.079,flour);
  box(x,1.8,z-1.12,2,.39,.11,honey);
  for(const side of [-1,1])for(let j=0;j<3;j++)
   oval(x+side*(.69+j*.11),1.83,z+.24,.12,.12,.99,j%2?jam:plum).rotation.y=side*.13;
 }
 function door(x,z){
  box(x,2.09,z+1.26,1.57,.23,2.59,oak);
  box(x,1.94,z+1.22,1.37,.14,2.45,green);
  for(const a of [-1,1]){
   box(x+a*.31,1.84,z+.58,.51,.07,.82,0x194955);
   box(x+a*.3,1.85,z+1.73,.51,.07,.97,0xffd970);
  }
  box(x,1.77,z+1.76,1.2,.08,.073,green);
  oval(x+.52,1.73,z+1.09,.09,.11,.09,brass);
  box(x,1.97,z+2.59,1.87,.43,.16,flour);
 }
 for(let f=0;f<4;f++){
  const z=f*3.6;
  box(0,2.51,z+1.8,16.6,.32,3.6,[0x64445d,0xd8804e,0x447972,0x925041][f]);
  for(let i=-16;i<=16;i++){
   box(i*.5,2.29,z+.53,.481,.09,1.06,f===1?green:oak);
   if(f>=2)box(i*.5,2.32,z+2.27,.027,.035,2.39,f===2?mint:honey);
  }
  for(const h of [.13,1.04,3.39])box(0,2.16,z+h,16.55,.19,.117,h===1.04?brass:oak);
  // Open shafts behind the walkable lip.
  const spans=f===2?[[-8.32,-7.45],[-5.75,2.11],[3.93,8.32]]:[[-8.32,-7.45],[-5.75,8.32]];
  for(const [a,b] of spans)box((a+b)/2,.45,z-.13,b-a,3.93,.25,oak);
  box(3.02,-.97,z-.13,1.83,1.14,.25,oak);
  box(1.28,-1.54,z-.084,14.19,.15,.11,honey);
  for(let j=-13;j<=13;j++){
   if(j>=-12&&j<=-10)continue;
   if(f===2&&j>=4&&j<=6){box(.605*j,-.97,z,.596,1.14,.022,honey);continue}
   if(f===1)for(let k=0;k<6;k++)box(.605*j,-1.16+.61*k,z,.6,.6,.022,(j+k)%2?flour:green);
   else box(.605*j,.39,z,.596,3.72,.022,j%3?honey:0xba6837);
  }
  for(const a of [-1,1])box(8.3*a,.44,z+1.7,.24,4,3.54,oak);
  for(const x of [-4.15,.14,5.35]){
   box(x,.75,z+3.21,.036,.036,.61,ink);
   oval(x,.75,z+2.88,.32,.32,.14,green);
   oval(x,.75,z+2.78,.155,.155,.139,0xffd970);
   lamp(x,.37,z+2.53,4);
  }
 }
 for(const side of [-1,1]){
  bar(0,16.36,side*8.63,13.88,.6,.35,ink);
  bar(0,16.36,side*8.63,13.88,-1.44,.21,honey);
  bar(0,16.09,side*8.36,13.69,2.22,.24,oak);
 }
 for(let i=0;i<18;i++)box(0,2.5,14.39+i*.105,15.87-i*.86,.35,.11,oak);
 wheel(0,2.19,14.65,.76,.15,brass);wheel(0,2.06,14.65,.65,.16,0xffd970);
 for(const a of [0,pi/2])box(0,1.93,14.65,.08,.1,1.36,oak).rotation.y=a;
 for(const [x,z] of [[-1.84,5.4],[1.24,5.4],[-4.15,9.02],[.6,9.02],[5,12.66],[-2,12.66]])windowAt(x,z);
 door(-4.72,3.6);door(7.34,3.6);door(7.34,7.2);
 // A brass-caged bread hoist and its travelling platform.
 for(const x of [-7.44,-5.76]){
  box(x,.83,7.08,.14,.27,14.38,ink);box(x,.65,7.08,.065,.08,14.38,brass);
 }
 wheel(-6.6,.75,13.81,.47,.21,ink);wheel(-6.6,.58,13.81,.31,.15,brass);
 box(-6.6,.68,7,.045,.04,13.7,honey);
 const lift=group(-6.6,0,0);
 box(0,-.16,.065,1.75,2.4,.14,brass,lift);
 for(let i=-3;i<=3;i++)box(i*.21,.49,1.11,.2,.1,2.1,green,lift);
 for(const h of [.31,2.16])box(0,.36,h,1.68,.18,.14,brass,lift);
 for(const side of [-1,1])box(side*.79,.4,1.1,.1,.16,2.18,oak,lift);
 // Pastry case, rows of fruit buns, cannoli and striped valance.
 box(-1.26,1.17,3.95,5.08,1.5,.7,green);
 for(let i=0;i<5;i++)box(-3.2+i*.97,.396,3.96,.85,.074,.46,0x175656);
 for(const z of [4.33,4.89,5.46]){
  box(-1.26,1.08,z,5.19,1.68,.087,flour);
  box(-1.26,.214,z,5.2,.06,.047,brass);
 }
 for(let i=0;i<10;i++){
  const x=-3.45+i*.49;
  oval(x,.68,4.49,.207,.24,.125,honey);
  oval(x,.68,4.57,.179,.22,.088,i%2?white:plum);
  oval(x,.68,4.665,.053,.055,.052,jam);
  wheel(x,.66,5.09,.143,.6,honey);wheel(x,.64,5.09,.102,.69,white);
  for(let j=-1;j<=1;j++)oval(x+.057*j,.27,5.08+.04*Math.cos(i+j),.025,.025,.026,oak);
 }
 for(let j=-1;j<=1;j++)box(-1.26+j*2.48,.24,4.91,.067,.08,1.21,brass);
 for(let i=0;i<16;i++){
  const x=-3.75+i*.332,c=i%2?flour:jam;
  box(x,1.41,6.46,.335,1.77,.11,c).rotation.x=.22;
  oval(x,.55,6.24,.169,.09,.21,c);
 }
 // Flat and loft. The pin is stopped by a peg on the clothesline.
 box(-1.96,1.14,7.71,3.23,1.4,.44,oak);
 for(let i=-1;i<=1;i++){
  oval(-1.96+i*.87,1.64,8.05,.63,.38,.69,jam);
  oval(-1.96+i*.87,.99,7.84,.59,.63,.24,0xdb5742);
 }
 for(const x of [-3.36,-.54])oval(x,1.05,7.94,.27,.62,.46,plum);
 for(const x of [-4.91,4.9,5.66,6.42]){
  box(x,1.44,8.54,.77,1.11,2.6,oak);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)
   box(x-.245+i*.16,.85,7.53+j*.62,.133,.38,.4+.09*Math.sin(j+i),[ink,green,honey,jam][(i+j)%4]);
 }
 const crank=group(-1.52,.16,8.19);
 bar(-.34,.23,.28,-.11,0,.097,brass,crank);wheel(-.34,0,.23,.09,.16,brass,crank);wheel(.28,-.09,-.11,.106,.26,jam,crank);
 for(let j=0;j<3;j++){
  box(1.3+j*.85,1.47,11.31,.8,.95,.96,oak);
  bar(.98+j*.85,10.97,1.62+j*.85,11.65,.93,.08,honey);
 }
 bar(-5.6,13.43,5.97,13.22,.42,.04,flour);
 for(let i=0;i<7;i++){
  const x=-2.89+i*1.21;
  box(x,.42,12.85,.88,.055,i%2?.74:1.05,[white,mint,0xf7b063][i%3]).rotation.y=.07*Math.sin(i);
  for(const k of [-1,1])box(x+k*.29,.36,13.32,.075,.07,.24,honey);
 }
 const line=group(-3.83,.12,12.3);
 box(0,0,.42,.045,.05,1.82,brass,line);wheel(0,0,-.48,.16,.15,jam,line);
 bar(-4.6,9.74,3.22,8.6,.32,.125,honey);
 const peg=group(-3.45,.29,10.1);box(0,0,0,.09,.19,1.19,jam,peg);
 const pin=group(-3.9,.32,9.98);
 wheel(0,0,0,.318,.86,honey,pin);wheel(0,0,0,.105,1.21,oak,pin);
 bar(0,0,.24,.08,-.444,.055,flour,pin);
 // The delivery shutter and its broken counterweight.
 const sack=group(2.94,.33,9.08);
 oval(0,0,0,.386,.29,.48,flour,sack);oval(0,0,.46,.17,.14,.124,white,sack);
 box(0,-.285,0,.34,.03,.13,jam,sack);
 const basket=group(2.92,.23,4.88);
 for(let i=0;i<4;i++)box(0,0,-.26+i*.137,1.11+i*.061,.83,.111,i%2?oak:honey,basket);
 box(0,-.44,-.04,.14,.04,.45,brass,basket);
 const cable=group(2.92,.24,6.67);
 for(const x of [2.92,5.61]){wheel(x,.31,6.67,.227,.2,ink);wheel(x,.16,6.67,.11,.14,brass)}
 box(4.26,.27,6.86,2.7,.055,.053,brass);
 const rope=box(0,0,0,.055,.05,1,brass,cable);
 const hook=wheel(0,0,0,.11,.09,jam,cable);
 box(5.61,1.08,4.87,2.12,1.16,2.48,green);
 box(5.61,.45,4.76,1.75,.12,1.94,ink);
 const shutter=group(5.61,-.16,3.7);
 for(let i=-3;i<=3;i++)box(i*.248,0,.964,.044,.045,1.88,brass,shutter);
 for(const z of [.05,1.92])box(0,0,z,1.93,.14,.116,honey,shutter);
 for(const x of [4.59,6.63])box(x,.1,4.86,.16,.38,2.5,oak);
 box(5.61,.1,6.05,2.35,.68,.19,brass);
 lamp(5.5,-.72,5.01,3);
 // Flour mill and cellar drive.
 for(let i=0;i<8;i++){
  const x=-4.8+i*.89;
  part(drum,x,1.37,.68,.435,.435,1.33,oak);
  for(const z of [.18,1.17])part(drum,x,1.37,z,.45,.45,.087,ink);
  oval(x,1.33,1.69,.36,.3,.44,flour);
 }
 for(const x of [3.23,4.41,5.66]){
  box(x,1.56,1.7,.186,.18,3.36,honey);
  wheel(x,1.09,1.39,.66,.18,ink);
 }
 bar(4.45,1.36,5.48,3.66,.74,.065,brass);
 const drive=group(4.41,.68,1.36);
 wheel(0,0,0,.61,.28,brass,drive);wheel(0,-.19,0,.48,.15,green,drive);
 for(let i=0;i<8;i++)bar(0,0,.53*Math.cos(i*pi/4),.53*Math.sin(i*pi/4),-.29,.065,brass,drive);
 wheel(0,-.31,0,.149,.19,jam,drive);
 // Batch the scenery by shape and finish. Moving parts live in groups.
 const batches=new Map();
 for(const m of scene.children.filter(m=>m.isMesh&&m!==rope&&m!==hook)){
  const id=m.geometry.id+':'+m.material.id;
  if(!batches.has(id))batches.set(id,[]);
  batches.get(id).push(m);
 }
 for(const list of batches.values()){
  const first=list[0],batch=new T.InstancedMesh(first.geometry,first.material,list.length);
  list.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);scene.remove(m)});
  scene.add(batch);
 }
 const ginger=0xed8231,cat=group(5.61,.04,3.72),head=group(0,0,.66,cat);
 oval(0,.06,.32,.27,.24,.34,ginger,cat);
 oval(0,-.148,.31,.16,.064,.24,white,cat);
 for(const a of [-1,1]){
  oval(a*.152,-.13,.059,.11,.126,.08,white,cat);
  const ear=group(a*.234,0,.234,head);ear.rotation.y=a*.39;
  const tip=new T.ConeGeometry(1,1,4).rotateX(pi/2);
  part(tip,0,0,.04,.173,.16,.38,ginger,ear);
  part(tip,0,-.073,.048,.11,.12,.27,0xf17c76,ear);
 }
 oval(0,0,0,.386,.284,.319,ginger,head);
 const eyes=group(0,-.25,.018,head);
 for(const a of [-1,1]){
  oval(a*.133,0,0,.074,.038,.101,ink,eyes);
  oval(a*.133-.017,-.034,.042,.022,.012,.026,white,eyes);
  oval(a*.064,-.269,-.097,.095,.044,.071,white,head);
  for(const h of [-.15,-.09])bar(a*.162,h,a*.42,h+.02,-.275,.012,flour,head);
 }
 oval(0,-.312,-.058,.048,.027,.032,plum,head);
 const tail=group(.13,.12,.17,cat);
 oval(.24,0,.09,.29,.081,.09,ginger,tail).rotation.y=-.34;
 oval(.48,0,.22,.106,.091,.14,white,tail);
 // Soft flour mist gives way to a dusting left on the tiles.
 const puffCanvas=document.createElement('canvas');puffCanvas.width=puffCanvas.height=64;
 const paint=puffCanvas.getContext('2d'),fade=paint.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff7df');fade.addColorStop(.55,'#fff6d888');fade.addColorStop(1,'#fff5db00');
 paint.fillStyle=fade;paint.fillRect(0,0,64,64);
 const fog=new T.SpriteMaterial({map:new T.CanvasTexture(puffCanvas),transparent:true,depthWrite:false});
 const dust=Array.from({length:78},(_,i)=>{
  if(i%3===0)return oval(0,0,0,1,1,1,white);
  const m=new T.Sprite(fog);scene.add(m);return m;
 });
 const glints=[[-3.83,12.79,'line'],[-1.52,8.89,'crank'],[2.92,5.74,'hook'],[4.4,2.29,'winch'],[5.61,6.31,'cat']]
 .map(([x,z,id])=>{
  const g=group(x,-.53,z);
  for(const a of [0,pi/2])oval(0,0,0,.041,.05,.17,0xffd970,g).rotation.y=a;
  return {g,z,id};
 });
 const contact=oval(0,0,0,.69,.37,.022,ink);
 const ease=t=>t*t*(3-2*t);
 function update(panda,state,p,t,aspect,overview,playing){
  const {line:pull=0,pin:roll=0,sack:fall=0,basket:drop=0,winch=0,open=0,escape=0}=p;
  const run=roll**1.55,down=fall*fall,free=ease(escape);
  lift.position.z=Math.max(0,panda.position.z-(Math.abs(panda.position.x+6.6)<.82?.15:.035));
  contact.position.copy(panda.position);contact.position.z+=.006;
  line.position.z=12.3-.54*pull;peg.position.z=10.1+.86*pull;
  pin.position.set(-3.9+6.52*run,.32,9.98-.97*run);pin.rotation.y=20.5*run;
  sack.position.set(2.94+.26*Math.sin(pi*fall),.33,9.08-3.74*down-.96*drop);
  sack.rotation.y=.51*Math.sin(pi*fall);
  basket.position.z=4.88-.96*drop;
  rope.scale.z=state.hook?1.64+.96*drop:1.1;
  rope.position.z=-rope.scale.z/2;hook.position.z=-rope.scale.z;
  drive.rotation.y=winch*4*pi;crank.visible=!state.crank;
  shutter.position.z=3.7+1.54*ease(open);
  cat.position.set(5.61-1.06*free,.04-.88*Math.min(1,escape*3),3.72+.48*Math.max(0,Math.sin(escape*2*pi))-.094*free);
  head.rotation.y=.14*Math.sin(t*2.3);head.position.z=.66+.025*Math.sin(t*4);
  eyes.scale.z=.08+.92*Math.min(1,Math.abs(Math.sin(t*1.15))*18);
  tail.rotation.y=-.35-.53*Math.sin(t*3);
  const puff=(drop+open+escape)/3;
  fog.opacity=.56*(1-puff*puff);
  dust.forEach((m,i)=>{
   m.visible=puff>0;
   if(!m.visible)return;
   const u=Math.min(1,puff*(1+i%6*.096)),r=Math.sin(i*45)*Math.sqrt(u);
   m.position.set(2.92+2.52*r,-.43+.39*Math.cos(i),4.93+u*(1-u)*(4+i%8*.46)-1.31*u);
   m.scale.setScalar(i%3?.42+1.06*Math.sin(pi*u):.041+.015*Math.cos(i));
  });
  for(const {g,z,id} of glints){
   g.visible=!playing&&!state.rescued&&!state[id];
   g.position.z=z+.09*Math.sin(t*3);g.rotation.y=.22*Math.sin(t*4);
  }
  let cx=T.MathUtils.clamp(panda.position.x,-3.69,3.69),cz=panda.position.z+1.43;
  let h=Math.max(5.72,9.82/aspect);
  if(playing){
   const follow=ease(Math.min(1,(roll+pull)*.75));
   cx+=follow*(pin.position.x-cx);
   cz+=follow*(9.94-.96*run-cz)-3.8*down;
   const focus=ease(Math.min(1,drop+winch));
   cx+=(4.36-cx)*focus;cz+=(5.13-cz)*focus;
  }
  h+=(Math.max(18.3,19.7/aspect)-h)*overview;
  cx*=1-overview;cz+=(7.94-cz)*overview;
  camera.left=-h*aspect/2;camera.right=-camera.left;camera.top=h/2;camera.bottom=-h/2;
  camera.position.set(cx,-25,cz+3.35);camera.lookAt(new V(cx,0,cz));camera.updateProjectionMatrix();
 }
 return {scene,camera,update};
}
