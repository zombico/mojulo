// Initial interaction profile for level floors in world metres (Z up).
// All input is data. Validate before packing, never interpolate recipe text.
export function packWalk(scene,spec){
  function check(ok,what){if(!ok)throw Error('participantWorld: '+what);}
  function vector(v,size=3){
    check(Array.isArray(v)&&v.length===size&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<1e4),'expected finite coordinates');
    return v;
  }
  function rect(v){
    const [a,b,c,d]=vector(v,4);
    check(a<b&&c<d,'empty rectangle');
    return v;
  }
  function extent(name){
    check(typeof name==='string'&&name.length,'missing group name');
    const rows=scene.draws.filter(d=>scene.meshes[d.mesh].name.split('#')[0]===name)
      .map(d=>{check(d.count===1,'expected a unique prop');return d.first;});
    check(rows.length,'unresolved group '+name);
    const pairs=rows.map(i=>scene.meshes[scene.draws.find(d=>d.first===i).mesh].extent);
    const min=[0,1,2].map(i=>Math.min(...pairs.map(e=>e[0][i])));
    const max=[0,1,2].map(i=>Math.max(...pairs.map(e=>e[1][i])));
    return {rows,box:rect([min[0],max[0],min[1],max[1]]),bottom:min[2],top:max[2]};
  }
  check(spec?.version===1 && scene.participants?.length && scene.participants.length<=12,'expected v1 and 1–12 rig owners');
  check(scene.participants.every(p=>p.rows.length&&p.at[2]===0),'walkers require a packed rig at z=0');
  const bounds=rect(spec.bounds), blocks=(spec.blocks??[]).map(rect);
  const radius=spec.radius??.32,height=spec.height??1.85;
  check(Number.isFinite(radius)&&radius>=.1&&radius<=2&&Number.isFinite(height)&&height>0&&height<=10,'invalid body envelope');
  const pool=rect(spec.pool),g=spec.gate;
  check(g&&Number.isFinite(g.lift)&&g.lift>height&&g.lift<=20,'gate must clear bodies');
  const floor=extent(spec.floorGroup),gate={...extent(g.group),lift:g.lift};
  check(Math.abs(floor.top)<.001&&Math.abs(gate.bottom)<.001&&gate.top>=height,'expected floor and closed gate at z=0');
  check(bounds.every((v,i)=>i%2?v<=floor.box[i]:v>=floor.box[i]),'bounds exceed support');
  check(scene.participants.every(p=>p.proxyRows?.length),'expected a proxy group per participant');
  check(new Set(scene.participants.map(p=>p.id)).size===scene.participants.length,'duplicate ID');
  check(scene.participants.filter(p=>p.role==='pilot').length===1,'expected one pilot');
  check(scene.participants.every(p=>p.at.every(Number.isFinite)&&Number.isFinite(p.heading+p.yawOffset)),'invalid placement');
  if(spec.sunIntensity!=null){
    check(Number.isFinite(spec.sunIntensity)&&spec.sunIntensity>=0&&spec.sunIntensity<=10,'invalid sun');
    scene.environment.sun={...scene.environment.sun,intensity:spec.sunIntensity};
  }
  const occupied=new Set(scene.participants.flatMap(p=>p.rows.concat(p.proxyRows)));
  check(gate.rows.every(i=>!occupied.has(i)),'gate overlaps body rows');
  const views=spec.views?.map(({name,at,look,yfov})=>{
    vector(at);vector(look);
    check(typeof name==='string'&&/^[\w -]{1,40}$/.test(name)&&
      Math.hypot(at[0]-look[0],at[1]-look[1])>1e-5 && Number.isFinite(yfov)&&yfov>.1&&yfov<2.6,'invalid view');
    return {name,at,look,yfov};
  });
  check(views?.length&&new Set(views.map(v=>v.name)).size===views.length,'expected named views');
  scene.cameras=views;
  const lamps=spec.lamps;
  check(Array.isArray(lamps)&&lamps.length>0&&lamps.length<=4,'expected 1–4 lamps');
  scene.lights=lamps.map(({at,color,intensity,range})=>{
    check(vector(color).every(v=>v>=0&&v<=1)&&Number.isFinite(intensity)&&intensity>=0&&intensity<=2000&&
      Number.isFinite(range)&&range>0&&range<100,'invalid lamp');
    return {at:vector(at),color,intensity,range};
  });
  const profile={bounds,blocks,pool,gate,radius,height,floor};
  scene.participants.forEach(p=>{
    const [x,y]=p.at;
    check(fits(profile,scene.participants,p,x,y,0),'invalid initial clearance for '+p.id);
  });
  scene.participantWorld=profile;
  scene.bounds.max[2]+=gate.lift;
}

// Keep one simulation owner per ID regardless of camera, visibility or control.
// The shared Rupa memory receives accepted motion, including stationary ticks.
export function fits({bounds,radius,blocks,gate,height},people,who,x,y,z){
  const [l,r,b,t]=bounds;
  const inside=([a,b,c,d])=>Math.hypot(x-Math.max(a,Math.min(x,b)),y-Math.max(c,Math.min(y,d)))<radius;
  return x>=l+radius&&x<=r-radius&&y>=b+radius&&y<=t-radius&&
    !blocks.some(inside)&&(z>=height||!inside(gate.box))&&
    !people.some(p=>p!==who&&Math.hypot((p.transform?.pos??p.at)[0]-x,(p.transform?.pos??p.at)[1]-y)<2*radius);
}

export function mountParticipants(scene,rows,memory,stride,actors,fits){
  const {gate,pool,height}=scene.participantWorld;
  const people=scene.participants.map(p=>({...p,grounded:true,transform:{pos:[...p.at]}}));
  const [x0,x1,y0,y1]=pool;
  const world={rupa:{pools:[{min:[x0,y0,-.05],max:[x1,y1,.035]}]}};
  // Query each body as the focus so render proximity cannot erase sole state.
  const subjects=()=>people.flatMap(body=>actors({pilotId:'self',byId:{self:body}}));
  const marks=memory(stride,{},subjects,[]);
  let selected=people.findIndex(p=>p.role==='pilot');
  if(selected<0)selected=0;
  let open=false,z=0,time=0,blocked=false,proxy=false;
  const base=gate.rows.map(i=>rows[12*i+2]);
  const occupied=()=>people.some(p=>!fits(scene.participantWorld,[p],p,...p.transform.pos.slice(0,2),0));
  const allowed=(x,y,p)=>fits(scene.participantWorld,people,p,x,y,z);
  function update(p){
    for(const i of [...p.rows,...(p.proxyRows??[])]){
      const a=(p.heading+p.yawOffset)*.5;
      rows.set(p.transform.pos,i*12);
      rows.set([0,0,Math.sin(a),Math.cos(a)],i*12+4);
    }
  }
  for(const p of people){
    if(!allowed(p.at[0],p.at[1],p))throw Error('Invalid initial clearance for '+p.id);
    update(p);
  }
  marks.tick(0,world);
  function step(dt,x,y){
    // Split large frames to avoid crossing a closed barrier in a single step.
    let changed=false;
    const n=Math.ceil(dt*60);
    for(let i=0;i<n;i++){
      const h=dt/n;
      time+=h;
      if(blocked&&!occupied())blocked=false;
      if(!open&&occupied()){open=true;blocked=true;}
      const next=Math.max(0,Math.min(gate.lift,z+(open?1:-1)*h*gate.lift*1.55));
      if(next!==z){
        z=next;
        gate.rows.forEach((r,k)=>{rows[12*r+2]=base[k]+z;});
        changed=true;
      }
      const p=people[selected],pos=p.transform.pos;
      if(x||y){
        const [oldX,oldY]=pos,heading=p.heading;
        const speed=h*2.45/Math.max(1,Math.hypot(x,y));
        const nx=pos[0]+x*speed,ny=pos[1]+y*speed;
        if(allowed(nx,pos[1],p))pos[0]=nx;
        if(allowed(pos[0],ny,p))pos[1]=ny;
        p.heading=Math.atan2(y,x);
        if(pos[0]!==oldX||pos[1]!==oldY||heading!==p.heading){update(p);changed=true;}
      }
      marks.tick(time,world);
    }
    return changed;
  }
  return {step,marks:marks.marks,people,
    get time(){return time;},get pilot(){return people[selected].id;},
    get gate(){return {z,open,blocked,clear:z>=height};},
    switch(){selected=(selected+1)%people.length;},
    toggle(){blocked=open&&occupied();if(!blocked)open=!open;},
    get proxy(){return proxy;},swap(){proxy=!proxy;}};
}
