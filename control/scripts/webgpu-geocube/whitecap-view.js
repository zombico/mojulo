// World coordinates in metres. Limit transient geometry independently of terrain.
const patch=terrainOptions.patch;
const {nx:cols,ny:rows,cell:spacing,west,north,source,strike,settings}=patch;
const total=cols*rows,wetZ=new Float32Array(total),reachData=new Float32Array(total*6);
const terrainIndex=k=>(patch.j-Math.floor(k/cols))*nx+patch.i+k%cols;
const runoff=hydro.waterField(patch,Array.from({length:total},(_,k)=>height[terrainIndex(k)]),hydro.profiles);
const density=settings.spray==='high'?1:settings.spray==='low'?.33:0;
localDepth=(x,y)=>{
  const h=hydro.surface(runoff,x,y);
  return h?h.depth>.025:undefined;
};
const reachIndices=[];
for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
  const k=j*cols+i;
  reachIndices.push(k,k+cols,k+1,k+cols,k+cols+1,k+1);
}
const reachB=buffer(reachData,GPUBufferUsage.VERTEX),reachI=buffer(new Uint16Array(reachIndices),GPUBufferUsage.INDEX);
const reachP=pipe('reachV','reachF',[{arrayStride:24,attributes:[0,1].map(i=>({shaderLocation:i,offset:i*12,format:'float32x3'}))}],true,true);
const reachG=bind(reachP,{0:B(uniB)});
const beads=new Float32Array(2304*12),beadB=buffer(beads,GPUBufferUsage.VERTEX);
const beadP=pipe('beadV','beadF',[{arrayStride:48,stepMode:'instance',attributes:[0,1,2].map(i=>({shaderLocation:i,offset:i*16,format:'float32x4'}))}],false,true);
const beadG=bind(beadP,{0:B(uniB)});
let countBeads=0,drops=[],rings=[],impacts=[],seedDrop=41,accReach=0,slowImpact=false,wasFalling=false,lastFoot=null;

function hitReach(kind,x=strike[0],y=strike[1]){
  if(!settings.impacts||!['step','stone','heavy'].includes(kind))return false;
  const spawn=hydro.launch(runoff,x,y,kind,++seedDrop);
  if(!spawn.length)return false;
  hydro.displace(runoff,x,y,kind);
  if(!density)return true;
  drops=drops.concat(spawn.slice(0,Math.ceil(spawn.length*density))).slice(-440);
  impacts.push({x,y,t:0,size:kind==='step'?.26:kind==='stone'?.65:1.18,seed:seedDrop});
  if(impacts.length>6)impacts.shift();
  return true;
}
function dent(x,y){
  if(!terrainOptions.deformation||!hydro.deformBed(runoff,x,y))return false;
  for(let k=0;k<total;k++)height[terrainIndex(k)]=runoff.field.h[k];
  for(let k=0;k<total;k++){
    const i=terrainIndex(k);
    const a=height[i-1]-height[i+1],b=height[i-nx]-height[i+nx];
    const len=Math.hypot(a,b,2*spacing);
    if(Number.isFinite(len))land.set([height[i],a/len,b/len,2*spacing/len],6*i+2);
  }
  device.queue.writeBuffer(landB,0,land);
  return true;
}
const [sx,sy]=strike,sz=hydro.surface(runoff,sx,sy)?.z??patch.level;
CAMS.Splash={at:[sx+4.5,sy-3.2,sz+1.85],look:[sx,sy,sz+.4],yfov:.76};
if(patch.fall)CAMS.Spray={at:[source[0]+5,source[1]-3,sz+1.7],look:[...source.slice(0,2),sz+1],yfov:.89};
const inletRow=patch.river.upstream,dir=inletRow===0?1:-1;
const [bendX,bendZ]=patch.river.rows[inletRow],bendY=north-inletRow*spacing;
const [nearX,nearZ]=patch.river.rows[inletRow+dir*Math.min(18,rows-1)];
CAMS.Bend={at:[nearX-2.1*dir,bendY-dir*10,Math.max(nearZ+4,bendZ+1.6)],
  look:[bendX,bendY-dir*3,bendZ-.75],yfov:.83};
if(['Splash','Spray','Bend'].includes(QS.get('cam'))&&CAMS[QS.get('cam')])setCam(QS.get('cam'));
const actions=document.querySelector('#seasons section')||bar;
if(actions){
  if(settings.impacts&&density){
    const slow=button('Slow splash',false);
    slow.onclick=()=>{slowImpact=!slowImpact;slow.classList.toggle('on',slowImpact);};
    actions.append(slow);
  }
  const names=['Bend',...(patch.fall?['Spray']:[]),'Splash',...(settings.impacts?['Step','Stone','Heavy']:[]),
    ...(terrainOptions.deformation?['Crater']:[])];
  for(const name of names){
    const b=button(name,false);
    b.onclick=()=>{
      if(CAMS[name])setCam(name);
      else{
        if(camName!=='Splash'||walking)setCam('Splash');
        if(name==='Crater')dent(sx,sy);
        hitReach(name==='Crater'?'heavy':name.toLowerCase());
      }
    };
    actions.append(b);
  }
}
window.mojuloEnvironment={
  sample:(x,y)=>hydro.surface(runoff,x,y),
  impact:(kind,x,y)=>kind==='crater'?dent(x,y):hitReach(kind,x,y)
};
function bead(x,y,z,r,vx,vy,vz,stretch,type,alpha,seed){
  if(countBeads>=2304)return;
  beads.set([x,y,z,r,vx,vy,vz,stretch,type,alpha,seed,0],12*countBeads++);
}
function updateReach(delta,now){
  const dt=delta*(slowImpact?.25:1);
  accReach+=delta;
  if(patch.fall&&wasFalling&&Uf[111]<=0)hitReach('heavy',source[0],source[1]);
  wasFalling=Uf[111]>0;
  while(accReach>=hydro.tick){
    const weather=cycle?.state;
    hydro.step(runoff,{rate:patch.rate,rain:weather?.rain??soil?.raining,
      flakes:weather?.flakes,thaw:weather?.phase==='Thaw'});
    accReach-=hydro.tick;
  }
  const f=runoff.field,{d,q}=f.fluid;
  hydro.waterHeights(f,wetZ);
  for(let k=0;k<total;k++){
    const j=k*4,a=spacing*Math.max(.03,d[k]);
    // Match the outer ribbon at the seam. Only rendering blends the first
    // few samples. Gameplay continues to read the conservative field.
    const row=Math.floor(k/cols),x=west+k%cols*spacing;
    const [cx,stage]=patch.river.rows[row];
    const blend=Math.max(0,1-Math.min(row,rows-1-row)*spacing/Math.min(2,spacing*4));
    const weight=blend*blend*Math.max(0,Math.min(1,(patch.river.half+spacing-Math.abs(x-cx))/spacing));
    const z=wetZ[k]+(stage-wetZ[k])*weight;
    reachData.set([x,north-row*spacing,z,Math.max(0,d[k]+z-wetZ[k]),(q[j]-q[j+1])/a,(q[j+3]-q[j+2])/a],k*6);
  }
  device.queue.writeBuffer(reachB,0,reachData);
  const here=hydro.surface(runoff,...eye);
  if(walking&&here?.depth>.025){
    if(!lastFoot||Math.hypot(eye[0]-lastFoot[0],eye[1]-lastFoot[1])>.7){
      lastFoot=eye.slice();hitReach('step',eye[0],eye[1]);
    }
  }else lastFoot=null;
  countBeads=0;
  const rand=i=>{const x=Math.sin(i*127.1+42)*43758.545;return x-Math.floor(x);};
  const foot=hydro.surface(runoff,source[0],source[1]);
  const time=now*.001;
  // Vary each launch independently and lean fine mist with the scene wind.
  const wind=WIND?.dir??0;
  for(let i=1;patch.fall&&foot&&i<=540*density;i++){
    const mist=i<=62*density,slot=mist?2.7:1.34;
    const epoch=time/slot+rand(i),seed=i+Math.floor(epoch)*643;
    const phase=epoch-Math.floor(epoch),t=phase*slot;
    const x=patch.at+.17+.38*rand(seed+77),y=source[1]+1.9*patch.width*(rand(seed+42)-.5);
    const a=(rand(seed)-.5)*4.6;
    if(mist){
      const drift=t*Math.min(WSPEED*.12,1.);
      bead(x+.6*t+drift*Math.cos(wind),y+drift*Math.sin(wind)+.6*t*Math.sin(a),foot.z+.22+t*(.26+.61*rand(seed+3)),.42+.56*t,0,0,1,.84,2,.21*Math.sin(phase*Math.PI),rand(seed));
      continue;
    }
    const speed=1.7+3.85*rand(seed+1)+(Uf[111]<0&&Uf[111]>-2?1:0);
    const vz=speed-9.81*t,z=foot.z+t*(speed-4.905*t);
    if(z<foot.z)continue;
    const vx=.55+2.1*Math.cos(a),vy=2.35*Math.sin(a);
    bead(x+t*vx,y+t*vy,z,.008+.019*rand(seed+2),vx,vy,vz,1+.39*Math.abs(vz),0,.79,0);
  }
  drops=drops.filter(drop=>{
    const p=hydro.travel(runoff,drop,dt);
    if(!p)return false;
    if(p.landed){rings.push({...p,t:0});return false;}
    bead(p.x,p.y,p.z,drop.r*.46,p.vx,p.vy,p.vz,1.6+.63*Math.abs(p.vz),0,.94,0);
    return true;
  });
  rings=rings.slice(-180).filter(r=>{
    r.t+=dt;
    const h=hydro.surface(runoff,r.x,r.y);
    if(!h||h.depth<.015||r.t>.46)return false;
    bead(r.x,r.y,h.z+.019,.035+r.t*.63,0,0,1,1,1,.39*(1-r.t/.46),0);
    return true;
  });
  impacts=impacts.filter(e=>{
    e.t+=dt;
    const scale=e.size,age=e.t/Math.sqrt(scale);
    if(age>1.45)return false;
    const level=hydro.surface(runoff,e.x,e.y).z;
    // Each sector shares its two edges with the surrounding crown.
    if(age<.64){
      const spread=scale*(.14+age*1.65);
      const crest=i=>scale*Math.max(0,age*(2.96+.57*Math.sin(i*.6732)+.59*rand(i%84+e.seed)+.33*Math.sin(i*.2992)-5.8*age));
      for(let i=0;i<84;i++){
        bead(e.x,e.y,level-.085,spread,i*2*Math.PI/84,crest(i),crest(i+1),age,3,.82*(1-age/.64),rand(i));
      }
    }
    // A broken rim ejects fans of coarse drops and finer spray.
    const fans=Math.round(149*scale*density);
    for(let i=0;i<fans;i++){
      const a=6.283185*(i+rand(i)) /fans;
      const j=e.seed*200+i,t=age-.052*rand(j);
      const v=2.25+1.35*rand(j+5)+.69*Math.sin(a*9+e.seed);
      const z=t*(v-4.905*t);
      if(t<0||z<0)continue;
      const speed=1.02+1.74*rand(j+17);
      const radius=scale*(.18+t*speed);
      const x=e.x+Math.cos(a)*radius,y=e.y+Math.sin(a)*radius;
      bead(x,y,level+scale*z,scale*(.004+.015*rand(j+12)),speed*Math.cos(a),speed*Math.sin(a),v-9.81*t,2.15+3.8*Math.exp(-6*t),0,.78,0);
    }
    for(let i=0;i<20;i++){
      const a=6.283*i/20,r=scale*(.14+age*.86);
      bead(e.x+r*Math.cos(a),e.y+r*Math.sin(a),level+scale*age*(.33+rand(i)),scale*(.16+age*.48),0,0,1,1.3,2,.17*Math.exp(-2.4*age),rand(i));
    }
    stats.runoffLast=e.t;
    return true;
  });
  if(countBeads)device.queue.writeBuffer(beadB,0,beads,0,countBeads*12);
  stats.runoff={countBeads,drops:drops.length,rings:rings.length,initial:runoff.initial,input:runoff.input,stored:runoff.stored,out:runoff.out};
}
function drawReach(pass){
  pass.setPipeline(reachP);pass.setBindGroup(0,reachG);pass.setVertexBuffer(0,reachB);
  pass.setIndexBuffer(reachI,'uint16');pass.drawIndexed(reachIndices.length);
  pass.setPipeline(beadP);pass.setBindGroup(0,beadG);pass.setVertexBuffer(0,beadB);pass.draw(6,countBeads);
}
if(['heavy','step','stone'].includes(QS.get('hit'))){
  hitReach(QS.get('hit'));
  const frames=Math.round(Math.max(0,Math.min(2,DIAL('after',.32)))*60);
  for(let i=0;i<frames;i++)updateReach(1/60,4350);
}

localRuntime={update:updateReach,draw:drawReach};
