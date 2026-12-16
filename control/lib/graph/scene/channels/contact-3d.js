import {contactMatter,contactResponse,sampleContact,sampleContact3D} from '../../rupa/contact.js';

// Convert already scheduled landings to visual events. Do not inflict damage
// or create a second impact for the puff queued by the same beam.
export function contactEvents(world){
  const hits=[],landings=new Map();
  const element=k=>({ignite:'fire',fireball:'fire',freeze:'ice',thunder:'lightning',strike:'lightning'})[k]||k;
  const matter=e=>e?.rupa?.matter||e?.body?.matter||e?.matter||(e?.rule?.type==='frame'?'steel':null);
  const moments=world.moments||[];
  for(const m of moments){
    if(m.is!=='beam'||!Number.isFinite(m.hit)||!m.to||!m.from)continue;
    const target=world.byId?.[m.target];
    const strands=m.spec?.strands||[];
    const inferred=strands.some(s=>s.fire)?'fire':strands.some(s=>s.jag&&s.forks)?'lightning':m.spec?.energy?'ki':null;
    const kind=element(m.element||inferred||m.spec?.impact||m.name);
    const d=m.from.map((x,i)=>x-m.to[i]),len=Math.hypot(...d);
    if(!len)continue;
    const normal=m.normal||d.map(x=>x/len);
    const id=m.matter||matter(target);
    if(!id&&!['fire','ice','lightning','sparks','ki'].includes(kind))continue;
    const key=m.hit+'|'+m.spec?.impact;
    landings.set(key,1+(landings.get(key)||0));
    hits.push({record:m,at:m.to,born:m.hit,normal,matter:id||'steel',element:kind,target:m.target,
      closing:m.closing??Math.min(13,len/Math.max(.1,m.hit-m.t0-(m.spec?.charge?.time||0))),slide:m.slide});
  }
  for(const m of moments){
    if(!['ignite','freeze','thunder','sparks'].includes(m.is))continue;
    const key=m.t0+'|'+m.is;
    if(landings.get(key)){landings.set(key,landings.get(key)-1);continue;}
    hits.push({record:m,at:m.at,born:m.t0,normal:m.normal||[0,0,1],matter:m.matter||'steel',target:m.target,element:element(m.is),closing:8*(m.scale||1)});
  }
  for(const c of world.clashes||[]){
    if(!c.matter||!c.dir||world.time-c.t>1.6)continue;
    hits.push({record:c,at:c.pos,born:c.t,normal:[c.dir[0],c.dir[1],c.dir[2]||0],matter:c.matter,
      closing:c.closing??(c.fxScale??3)*3,slide:c.slide,element:c.element,target:c.target});
  }
  return hits;
}

// One bounded batch for the scene. Positions are world-space. Only the
// streak's width faces the camera, so the flight survives a camera orbit.
export function mountContacts(T,scene,camera,api){
  const {table,solve,sample,lift,events}=api;
  const geometry=new T.BufferGeometry(),capacity=3072;
  const pos=new T.BufferAttribute(new Float32Array(capacity*3),3);
  const ink=new T.BufferAttribute(new Float32Array(capacity*4),4);
  geometry.setAttribute('position',pos);geometry.setAttribute('color',ink);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));
  mesh.userData.contact=true;mesh.material.userData.__fire=true;
  mesh.raycast=()=>{};mesh.frustumCulled=false;mesh.renderOrder=12;
  const lamp=new T.PointLight(0xffffff,0,2.5);
  scene.add(mesh,lamp);
  const V=(...a)=>new T.Vector3(...a),color=new T.Color(),white=new T.Color(1,1,.96);
  const sockets=new WeakMap();
  function socket(body,hit,origin){
    const named=body.getObjectByName('contactSocket');
    if(named)return named.getWorldPosition(V());
    let entry=sockets.get(hit.record);
    if(!entry||entry.body!==body){
      let nearest=body,best=Infinity;
      body.traverse(o=>{
        if(!(o.isBone||o.isMesh)||o.userData?.coat||o.userData?.ink)return;
        const d=o.getWorldPosition(V()).distanceToSquared(origin);
        if(d<best){nearest=o;best=d}
      });
      entry={body,nearest,point:nearest.worldToLocal(origin.clone())};
      sockets.set(hit.record,entry);
    }
    return entry.nearest.localToWorld(entry.point.clone());
  }
  let n=0;
  function vertex(p,c,a){pos.setXYZ(n,p.x,p.y,p.z);ink.setXYZW(n++,c.r,c.g,c.b,a)}
  function streak(head,d,w,hue,alpha=1,hot=true){
    if(n+6>capacity||d.lengthSq()<1e-10)return;
    const axis=V().crossVectors(d,camera.position.clone().sub(head)).normalize().multiplyScalar(w);
    const mid=head.clone().addScaledVector(d,.3),tail=head.clone().add(d);
    color.setHex(hue);
    for(const sign of [-1,1]){
      vertex(head,hot?white:color,alpha);
      vertex(mid.clone().addScaledVector(axis,sign),color,alpha);
      vertex(tail,color,hot?.08:alpha*.65);
    }
  }
  function draw(world,bodies={},enabled=true,reduced=false){
    n=0;lamp.intensity=0;
    const now=world.time;
    for(const hit of enabled?events(world):[]){
      const age=now-hit.born;
      if(age<0||age>1.6||!hit.at||!hit.normal||n>=capacity)continue;
      const r=solve(table[hit.matter],{closing:hit.closing,slip:Math.hypot(...(hit.slide||[]))});
      if(!r)continue;
      const normal=V(...hit.normal).normalize(),origin=V(...hit.at).addScaledVector(normal,.035);
      const seed=Math.round(hit.born*1000)+17;
      const ice=hit.element==='ice',electric=hit.element==='lightning',fire=hit.element==='fire';
      const metal=r.kind==='spark',liquid=r.kind==='drop';
      const hue=hit.element==='ki'?0x47dbff:electric?0x779bff:ice?0x47ecff:fire?0xff6915:r.color;
      const power=r.intensity*(reduced?.22:1);
      const light=power*(fire?.65:3)*Math.max(0,1-age/.17)**2;
      if(light>lamp.intensity){
        lamp.intensity=light;lamp.color.setHex(hue);lamp.position.copy(origin).addScaledVector(normal,.26);
      }
      if(reduced)continue;
      function spray(t,base,amount,scale,offset){
        const response={...r,count:amount,speed:r.speed*scale,aspect:ice?.9:r.aspect};
        lift(sample,response,t,seed+offset,hit.normal,hit.slide,(p,d,w,col,j)=>{
          const a=base.clone().add(V(...p)),delta=V(...d);
          const tint=j%4===0?r.hot:hue;
          const bright=metal||ice||electric;
          if(bright)streak(a,delta,w*2.85,tint,.28);
          if(ice&&j!=null){
            const shard=delta.clone().multiplyScalar(.64);
            streak(a,shard,w*2.7,0x1388da,.92,false);
            streak(a,shard,w*1.1,0xdfffff,.98);
          }
          streak(a,delta,w*(ice?1.65:1.03),bright?tint:col,.98,bright);
          if(electric&&j%3===1){
            const bend=a.clone().lerp(base,.52).add(V(.015,.035,.064));
            for(const [b,c] of [[base,bend],[bend,a]]){
              const edge=c.clone().sub(b);
              streak(b,edge,.033,hue,.34);streak(b,edge,.009,0xebfdff,.96);
            }
          }
        },liquid?12:9.81);
      }
      spray(age,origin,r.count,metal?1.75:1.25,0);
      if(metal||ice) spray(age-.045,origin,r.count,1.23,53);
      if(metal) spray(age-.018,origin,r.count,1.51,92);
      // Surface afterglow and cooling debris stay near the contact.
      const ttl=fire?1.2:electric?.72:.86;
      if(age<ttl){
        const fade=(1-age/ttl)*power;
        for(let i=0;i<9;i++){
          const a=i*2.4+seed;
          const p=origin.clone().add(V(.08*Math.cos(a),.16*Math.sin(a),.15*Math.cos(a)));
          if(liquid&&fire)p.z+=age*(.4+i*.055);
          const size=(.03+.085*fade)*(liquid&&fire?2:1);
          streak(p,V(.006,.012,size),size*.42,liquid&&fire?0xb2c8da:hue,fade*.72);
        }
      }
      // Sample a damaged part in its local frame. The rig may have moved
      // since contact. No health, pose or collision state is changed.
      const e=world.byId?.[hit.target],body=bodies[hit.target];
      const hp=e?.body?.hp??e?.hp,max=e?.hpMax??e?.body?.hpMax;
      if(!metal||!body||!(hp>0&&max>0&&hp/max<.65)||e.gone)continue;
      const interval=hp/max<.3?.25:.46;
      const cycle=Math.floor((age-.26)/interval);
      if(cycle<0)continue;
      const p=socket(body,hit,origin);
      spray(age-.26-cycle*interval,p,4,.54,187+cycle);
    }
    mesh.visible=n>0;geometry.setDrawRange(0,n);
    if(n)for(const attr of [pos,ink]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
    }
  }
  return {draw,mesh,lamp,accepts:id=>Object.hasOwn(table,id),dispose(){scene.remove(mesh,lamp);geometry.dispose();mesh.material.dispose()}};
}

export function contactsSource(){
  return '('+mountContacts.toString()+')(THREE,scene,camera,{table:'+JSON.stringify(contactMatter)+
    ',solve:'+contactResponse.toString()+',sample:'+sampleContact.toString()+',lift:'+sampleContact3D.toString()+
    ',events:'+contactEvents.toString()+'})';
}
