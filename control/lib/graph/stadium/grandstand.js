import {supporter} from './audience.js';

// Z up, local +Y faces the competition. Emit the silhouette first so the
// distant draw can omit small details without creating a second crowd.
export function standCrowd(T,parent,seats,style) {
  if(!seats.length)return ()=>{};
  const pos=[],parts=[],indices=[];
  const voxel=style.look==='voxel',cel=style.look==='anime';
  const visor=style.motion==='pulse',cap=style.motion==='clap';
  function panel(x,z,w,h,part,y=0,top=w){
    const i=parts.length;
    pos.push(x-w/2,y,z,x+w/2,y,z,x+top/2,y,z+h,x-top/2,y,z+h);
    parts.push(part,part,part,part);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const head=voxel ? .35:cel ? .32:.25;
  const neck=voxel ? .68:.72;
  const height=neck+head;
  panel(0,.07,voxel ? .46:.36,neck-.07,0,0,.46);
  // Lower edges stay on the tread as a spectator rises.
  for(const sign of [-1,1])panel(sign*.097,0,.145,.12,10,-.016);
  panel(0,neck,voxel?head:head*.54,head*.26,2,0,head);
  panel(0,neck+head*.26,head,head*.74,2,0);
  panel(0,height-head*.28,head+.035,head*.38,3,.005,voxel?head+.035:head*.79);
  const distant=indices.length;
  for(const s of [-1,1]){
    panel(s*.26,.11,.108,.54,s,0,voxel ? .108:.134);
    panel(s*.26,.055,.105,.12,s*4,.01);
  }
  // A shoulder stripe, club scarf, cap or illuminated visor.
  if(visor){
    panel(0,neck+.05,head+.04,.14,5,.014);
    panel(0,.15,.045,.51,5,.014);
  }else if(cap){
    panel(0,height-.07,head+.12,.046,5,.012);
    panel(0,height-.03,head+.025,.078,5,.012);
  }else if(style.motion==='chant'){
    panel(0,.64,.46,.093,6,.014);
    panel(.118,.31,.088,.38,6,.012);
    panel(.118,.37,.09,.064,5,.018);
  }else panel(0,.51,.435,.069,6,.012);
  const middle=indices.length;
  if(!visor)for(const s of [-1,1]){
    panel(s*head*.22,neck+head*.43,cel ? .047:.031,cel ? .063:.035,7,.02);
    if(cel)panel(s*head*.22,neck+head*.57,.018,.018,6,.025);
  }
  if(cel&&!cap){
    for(const s of [-1,0,1])panel(s*.102,height-.018,.135,s===0 ? .135:.092,3,.008,.004);
  }
  if(!visor)panel(0,neck+head*.175,.058,.012,11,.022);
  if(!voxel){
    panel(-.166,.02,.038,.57,8,.006,.095);
    panel(-head*.41,neck+head*.23,.046,head*.49,9,.006);
    panel(0,.60,.015,.102,6,.015,.132);
    for(const sign of [-1,1])panel(sign*head*.49,neck+head*.48,.037,.088,12,.014);
    if(!cap)panel(-head*.28,height-.03,head*.46,.075,3,.018,.05);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('part',new T.Float32BufferAttribute(parts,1));
  geometry.setIndex(indices);
  const phase=new T.InstancedBufferAttribute(new Float32Array(seats.length),1);
  const trim=new T.InstancedBufferAttribute(new Float32Array(seats.length*3),3);
  geometry.setAttribute('phase',phase);geometry.setAttribute('trim',trim);
  const time={value:0},excitement={value:0},team={value:0},light={value:1};
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const moves={clap:0,chant:1,wave:2,pulse:3};
  const motion={value:moves[style.motion]};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{time,excitement,team,motion,crowdLight:light});
    shader.vertexShader='attribute float part,phase; attribute vec3 trim; uniform float time,excitement,team,motion,crowdLight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float beat=time*(4.+phase*3.)+phase*25.;
        float local=team*sign(instanceMatrix[3].x)<0. ? .24 : 1.;
        float wave=sin(time*4.-instanceMatrix[3].x*.09);
        float rise=smoothstep(.04,.7,excitement*local*(1.25+wave*.35)-phase*.24);
        float cheer=motion==1.?sin(time*8.+instanceMatrix[3].x*.13):sin(beat);
        if(abs(part)==1.||abs(part)==4.){
          float s=sign(part),r=.65-position.z;
          float a=.075+rise*(2.64+.35*sin(beat+part));
          if(motion==0.)a=-.13-rise*(.17+.17*sin(beat*2.5));
          transformed.x+=s*r*sin(a);
          transformed.z=.65-r*cos(a);
          if(motion==0.)transformed.z+=rise*r*.86;
        }
        float lift=motion==0. ? .14:motion==3. ? .32:.54;
        float anchored=part==10.&&position.z==0. ? 0. : 1.;
        transformed.z+=anchored*(.018*sin(beat*.43)+rise*(lift+.10*cheer));
        if(part==12.)transformed.z-=phase*.035;
        transformed.x+=position.z*(.035*sin(beat*.53)+rise*.055*wave);
        vec3 skin=mix(vec3(.20,.072,.046),vec3(.96,.62,.39),fract(phase*17.3));
        if(part==2.||abs(part)==4.)vColor.xyz=skin;
        if(part==3.||part==12.)vColor.xyz=mix(vec3(.019,.014,.029),vec3(.44,.20,.066),pow(phase,4.));
        if(part==5.)vColor.xyz=trim;
        if(part==6.)vColor.xyz=mix(trim,vec3(1.),.77);
        if(part==10.)vColor.xyz=vec3(.022,.035,.068);
        if(part==11.)vColor.xyz=vec3(.13,.031,.016);
        if(part==7.)vColor.xyz=vec3(.008,.011,.029);
        if(part==8.)vColor.xyz*=.54;
        if(part==9.)vColor.xyz=skin*.64;
        if(motion==3.&&part==5.)vColor.xyz*=1.3+rise*3.+.22*wave;
        else vColor.xyz*=crowdLight;
      `);
  };
  const people=new T.InstancedMesh(geometry,material,seats.length);
  const dummy=new T.Object3D(),color=new T.Color();
  seats.forEach((seat,i)=>{
    const {at,phase:p}=seat,{team,shirt}=supporter(style,seat);
    dummy.position.set(...at);
    dummy.rotation.z=Math.atan2(at[1],at[0])+Math.PI/2;
    dummy.scale.z=voxel?1:.89+p*.19;
    dummy.updateMatrix();
    people.setMatrixAt(i,dummy.matrix);
    people.setColorAt(i,color.set(shirt));
    color.set(team);trim.setXYZ(i,color.r,color.g,color.b);
    phase.setX(i,p);
  });
  parent.add(people);
  return (t,response,wide,close=false,brightness=1)=>{
    geometry.setDrawRange(0,wide?distant:close?indices.length:middle);
    const clock=t*style.pace;
    time.value=voxel?Math.floor(clock*9)/9:clock;
    excitement.value=response.energy;team.value=response.side;light.value=brightness;
  };
}

// Batch structural members and the lights separately so the fascia can respond
// without rebuilding any geometry.
export function standStructure(T,parent,plan) {
  const batches=[[],[]],dummy=new T.Object3D(),v=new T.Vector3(),z=new T.Vector3(0,0,1);
  function beam(a,b,width,depth,colour,lit=0){
    dummy.position.fromArray(a);
    v.fromArray(b).sub(dummy.position);
    dummy.position.addScaledVector(v,.5);
    dummy.scale.set(width,depth,v.length());
    v.normalize();
    if(v.z===0){
      // Keep the cross section vertical along a horizontal span.
      dummy.rotation.set(0,Math.PI/2,Math.atan2(v.y,v.x),'ZYX');
    }else dummy.quaternion.setFromUnitVectors(z,v);
    dummy.updateMatrix();
    batches[lit].push([dummy.matrix.clone(),colour]);
  }
  const {B,bays,towers,skyline,extent,bowl}=plan;
  const colors=B.colours, steel=colors.rib, white=colors.roof;
  const shift=(p,h)=>[p[0],p[1],p[2]+h];
  const mix=(p,q,t)=>p.map((n,i)=>n+(q[i]-n)*t);
  function roof({a,b,c,d,foot}){
    beam(foot,a,.55,.55,steel);
    beam(a,b,.42,.42,white);
    beam(a,c,.29,.29,steel);
    beam(shift(a,2.3),shift(c,2.3),.23,.23,white);
    beam(shift(a,2.3),a,.2,.2,steel);
    beam(shift(a,2.3),c,.16,.16,steel);
    beam(shift(a,2.3),b,.23,.23,white);
    beam(b,d,.35,.35,steel);
    for(let i=0;i<6;i++){
      const p=mix(b,d,(i+.16)/6),q=mix(b,d,(i+.86)/6);
      beam(shift(p,-.35),shift(q,-.35),.42,.42,0xf4fbff,1);
    }
  }
  function barrier({base,wall,portal}){
    beam(base,wall,1.25,1.25,colors.boards);
    beam(shift(base,.68),shift(wall,.68),.13,.13,colors.accent,1);
    if(portal){
      const p=mix(base,wall,.2),q=mix(base,wall,.8);
      beam(p,shift(p,3.1),.35,.35,white);
      beam(q,shift(q,3.1),.35,.35,white);
      beam(shift(p,3.1),shift(q,3.1),.48,.48,steel);
      beam(shift(p,1.49),shift(q,1.49),3,1.25,0x102038);
    }
  }
  function suites({lip,edge}){
    beam(lip,edge,.45,.45,colors.accent);
    for(let j=0;j<5;j++){
      const p=mix(lip,edge,j/5);
      beam(p,shift(p,-3.1),.14,.14,steel);
    }
  }
  function facade({outside:[p,q]}){
    if(['none','arches'].includes(B.facade))return;
    const high=bowl.wallTop;
    const brick=B.facade==='brick',metal=B.facade==='metal';
    for(let z=1.4;z<high-1;z+=metal?1.55:3.8){
      if(brick){
        for(let j=0;j<3;j++)beam(shift(mix(p,q,(j+.15)/3),z),shift(mix(p,q,(j+.85)/3),z),1.55,.21,colors.glass);
      }else beam(shift(p,z),shift(q,z),metal ? .32 : 2.95,.2,metal?steel:colors.glass);
    }
    if(!brick)beam(p,shift(p,high),.24,.24,steel);
  }
  for(const bay of bays){
    if(bay.a)roof(bay);
    if(bay.lip)suites(bay);
    facade(bay);
    barrier(bay);
  }
  for(const p of towers){
    beam([p[0],p[1],0],p,.65,.65,steel);
    const n=Math.hypot(p[0],p[1]);
    const at=(x,h)=>[p[0]-x*p[1]/n,p[1]+x*p[0]/n,p[2]+h];
    beam(at(-3,0),at(3,0),2.6,.7,steel);
    for(let j=-2;j<=2;j++)for(const h of [-.6,.6])beam(at(j-.38,h),at(j+.38,h),.8,.94,0xfff7df,1);
  }
  // Keep the district beyond the plaza, including on non-Olympic footprints.
  for(let i=0;i<(skyline?.n||0);i++){
    const t=(i+.25)*Math.PI*2/skyline.n,r=extent+84+(i*47)%65,x=r*Math.cos(t),y=r*Math.sin(t);
    const h=skyline.height[0]+(skyline.height[1]-skyline.height[0])*((i*13+5)%23)/23;
    const forms=skyline.forms??['column','turning','ziggurat'];
    const form=forms[i%forms.length],steps=Math.ceil(h/5);
    for(let j=0;j<steps;j++){
      const f=j/steps,size=form==='ziggurat'?26-16*f:form==='needle'?17-13*f:14;
      const dx=form==='turning'?Math.sin(f*5)*4:0;
      beam([x+dx,y,j*h/steps],[x+dx,y,(j+1)*h/steps],size,form==='drum'?size*1.4:size,j%3?colors.glass:colors.wall);
    }
  }
  const path=(i,r,z)=>[Math.cos(i*Math.PI/72)*r,Math.sin(i*Math.PI/72)*r,z];
  const radius=extent+30;
  for(let i=0;i<144;i++){
    beam(path(i,radius,-.26),path(i+1,radius,-.26),.2,10,0x435466);
    beam(path(i,radius,-.19),path(i+1,radius,-.19),.2,.2,colors.accent);
    for(const r of [radius-10,radius+10]){
      const h=4+i%4;
      beam(path(i,r,0),path(i,r,h),.5,.5,0x554c3e);
      beam(path(i,r,h-2),path(i,r,h+2),4,4,i%3?0x276849:0x437751);
    }
  }
  const lights=new T.MeshBasicMaterial();
  batches.forEach((list,i)=>{
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),i?lights:new T.MeshLambertMaterial(),list.length);
    list.forEach(([matrix,c],k)=>{mesh.setMatrixAt(k,matrix);mesh.setColorAt(k,new T.Color(c))});
    mesh.castShadow=!i;
    parent.add(mesh);
  });
  return lights;
}
