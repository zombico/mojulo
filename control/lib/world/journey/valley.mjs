const {season,world:story,checkpoint:opening}=edition;
const snow=season==='winter', wet=season==='rain';
const make=()=>journeyGame(story,opening.identity,startSwordGame);
let run=make();run.restore(opening);
const {route}=run,end=route.exit;
const light=snow?0xe4f7ff:wet?0xffb97c:0xffe1aa;
scene.background=new T.Color(snow?0xaac4d9:0xf6b58b);
scene.fog=new T.FogExp2(snow?0x90afc8:wet?0x917d8e:0xb4998a,.022);
scene.add(new T.HemisphereLight(snow?0xd9edff:0xffe6cb,0x7283ac,1.7));
const sun=new T.DirectionalLight(light,2.7);sun.position.set(-5,7,-4);scene.add(sun);
const moon=mesh(scene,new T.SphereGeometry(3.1,42,24),unlit(0xffefc1),-15,13,-66);
moon.material.fog=false;
glow(scene,-14.7,13,-65,light,26,.78);
const clouds=texture((q,n)=>{
 const g=q.createLinearGradient(0,0,0,n);
 g.addColorStop(0,'#132645');g.addColorStop(.5,snow?'#497ca7':'#36557a');
 g.addColorStop(.82,snow?'#b7dde8':'#efa585');g.addColorStop(1,'#e3d0bf');q.fillStyle=g;q.fillRect(0,0,n,n);
});
const sky=mesh(scene,new T.SphereGeometry(107,60,36),new T.MeshBasicMaterial({map:clouds,side:T.BackSide,fog:false}),0,63,0);
sky.scale.y=1.2;
const ground=snow?0xccdce6:wet?0x324254:0x7d745f;
const water=mesh(scene,new T.PlaneGeometry(130,end-5),new T.MeshPhongMaterial({color:snow?0x385c7c:0x1d5666,shininess:85,specular:0x9abcde}),0,-1.34,-(5+end)/2);
water.rotation.x=-pi/2;
const ripple=[];
for(let i=0;i<115;i++){
 const o=box(scene,unlit(pick([0x7aa5af,0x4c818e,0x3b6f7c])),random()*42-21,-1.32,-5-random()*(end-5),.18+random()*1.5,.012,.036);
 ripple.push(o);
}
for(const z of [9,-end-14]){
 box(props,0x31384d,0,-1.82,z,120,3.53,28);
 box(props,ground,0,-.065,z,120,.12,28);
 for(let j=0;j<42;j++){
  const x=random()*38-19;
  oval(props,pick([0x414558,0x232e40,0x686573]),x,-.82,z>0?-5.06:-end,.64+random(),.8,.68,0);
 }
}
for(let i=0;i<17;i++){
 const x=i*5-40,z=-end-22-random()*15,h=8+random()*13;
 const mountain=tube(props,pick([0x24324b,0x293751,0x28334a]),x,h*.32,z,.2,10+random()*8,h,6);
 mountain.rotation.z=random()*.46-.23;
 if(snow)tube(props,0xcbdbea,x,h*.76,z,.18,2.65,h*.16,6).rotation.z=mountain.rotation.z;
}
function cedar(x,z,h){
 const tree=group(props,x,0,z);
 tube(tree,wood,0,h*.41,0,.07,.25,h*.82,7);
 for(let i=0;i<6;i++){
  const y=(.34+i*.11)*h,r=(.24-i*.026)*h;
  const branch=tube(tree,pick([0x132e36,0x1a3439,0x22433f]),0,y,0,.015,r,.35*h,8);
  branch.rotation.y=i*1.6;
  if(snow)tube(tree,0xb7d0df,0,y+.04*h,0,.01,r*.94,.32*h,8).rotation.y=i*1.6;
 }
}
for(const s of [-1,1]){
 for(let i=0;i<17;i++)cedar(s*(5.7+random()*9),5-random()*10,3+random()*4);
 for(let i=0;i<16;i++)cedar(s*(5+random()*19),-end-1-random()*12,3+random()*6);
 hall(s*5.8,-end-3,-s*.65,.81,2);
 hall(s*11,-end-2,-s*.3,.86,2);
 hall(s*3.6,-end-10,-s*.26,.68,3);
 hall(s*15,-end-8,-s*.22,1,2);
 for(let j=0;j<5;j++)lantern(props,s*2.42,0,-end-1-j*1.72,.83);
}
gate(-end-1);
hall(0,-end-14,0,1.12,1);
const slab=snow?[0xc9dbea,0xc2d3e5,0xd1e1ed]:[0x434957,0x494e60,0x50515b,0x343d4c];
for(let j=-7;j<end+10;j++){
 if(j>=5&&j<end)continue;
 for(let i=-2;i<=2;i++){
  const o=box(props,pick(slab),i*.795,.002,-j-.49,.783,.018,.96);
  o.rotation.y=(random()-.5)*.03;
  if(wet&&random()<.65)pool(props,0xbadbe2,i*.79,.015,-j-.5,.74,.9,.21,true);
 }
}
for(let j=0;j<2;j++){
 const dir=story.side==='left'?-1:1;
 box(props,pick(slab),dir*(2.24+j*.87),.006,-2,.815,.032,1.25);
}
for(let i=0;i<(end-5)*3;i++){
 const z=-5-(i+.5)/3;
 box(props,pick(snow?[0xb3c9d6,0xbeccd8,0xd3dce1]:[0x754236,0x684037,0x83503f,0x704132]),0,-.087,z,4.4,.17,.321);
 for(const s of [-1,1])box(props,black,s*1.62,.008,z,.045,.012,.045);
}
for(const s of [-1,1]){
 const x=s*2.03;
 for(let i=5;i<=end;i+=1){
  box(props,red,x,.47,-i,.11,.99,.11);box(props,gold,x,1,-i,.13,.09,.13);
  if(i%3===2){
   lantern(props,x,.74,-i,.68);
   pool(scene,0xff9b49,s*1.64,.022,-i,1.36,2.7,.52,true);
   box(props,wood,x,-.84,-i,.25,1.64,.3);
  }
 }
 for(const h of [.31,.86,.98])box(props,h===.98?(snow?0xf5f8ff:0x211c2a):red,x,h,-(end+5)/2,.17,.1,end-4.76);
 lantern(props,s*2.28,0,-4.7,1.31);
 for(const z of [-4.95,-end]){
  tube(props,black,s*2.52,2,z,.04,.055,4.1);
  box(props,gold,s*2.52,3.93,z,.82,.055,.052);
  box(props,0x8d242a,s*2.52,2.9,z,.65,1.93,.025);
  box(props,0xffc677,s*2.52,3.16,z+.03,.31,.31,.02).rotation.z=.785;
  box(props,0xda963f,s*2.52,2.14,z+.03,.62,.045,.02);
 }
}
const shrineX=route.shrine[1];
box(props,black,shrineX,.22,-2.65,1.22,.44,.72);
for(const s of [-1,1])box(props,red,shrineX+s*.44,1,-2.65,.115,1.64,.11);
tube(props,snow?0xe6f8ff:0x283247,shrineX,1.95,-2.65,.16,.98,.69,4).rotation.y=pi/4;
const treasure=mesh(scene,new T.OctahedronGeometry(.25),unlit(0xffed91),shrineX,1.18,-2.5);
glow(treasure,0,0,0,0xff9d35,2.4,1);
const sash=glow(ronin.root,.32,1.18,.22,0x73ffff,.92,.65);
batch(props);
const enemies=[guard,...story.guards.slice(1).map(()=>fighter(true))];
const particles=new Float32Array(3*(snow?530:120));
for(let i=0;i<particles.length;i+=3){
 particles[i]=random()*22-11;particles[i+1]=random()*11;particles[i+2]=5-random()*(end+14);
}
const flakes=new T.BufferGeometry();
flakes.setAttribute('position',new T.BufferAttribute(particles,3));
scene.add(new T.Points(flakes,new T.PointsMaterial({size:snow?.053:.042,color:snow?0xf3fbff:0xffdb85,transparent:true,opacity:.8})));
function weather(t,dt){
 treasure.rotation.y=t*1.9;treasure.position.y=1.14+.08*sin(t*2);
 for(let i=0;i<particles.length;i+=3){
  particles[i]+=.18*sin(t+i)*dt;
  particles[i+1]=(particles[i+1]+11-dt*(snow?.86:.33))%11;
 }
 flakes.attributes.position.needsUpdate=true;
 for(const line of ripple)line.position.x=(line.position.x+21+dt*1.8)%42-21;
}
