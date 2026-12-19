import {prepareApron} from '../rupa/apron.js';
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
  check(scene.participants.every(p=>p.rows.length&&(p.at[2]===0||spec.flight)),'walkers require a packed rig at z=0');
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
  // Each material is shared by all faces of its named group.
  for(const f of spec.finishes??[]){
    const matches=scene.materials.filter(m=>m.name===f.group&&m.surface?.version===1);
    check(typeof f.group==='string'&&matches.length,'unknown finish group '+f.group);
    for(const key of ['roughness','metallic']){
      if(f[key]==null)continue;
      check(Number.isFinite(f[key])&&f[key]>=0&&f[key]<=1,'invalid '+key);
      for(const m of matches)m.surface[key]=f[key];
    }
    if(f.finish!=null){
      check(['aggregate','paintedMetal'].includes(f.finish),'unknown surface response');
      for(const m of matches)m.surface.finish=f.finish;
    }
    if(f.emission){
      check(vector(f.emission).every(n=>n>=0&&n<=32),'invalid emission');
      for(const m of matches)m.emissive=f.emission;
    }
  }
  if(spec.sky){
    const {zenith,horizon,ambient}=spec.sky;
    check([zenith,horizon].every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)),'invalid sky');
    check(vector(ambient).every(n=>n>=0&&n<=1),'invalid ambient');
    Object.assign(scene.environment,{sky:{zenith,horizon},background:horizon,ambient});
  }
  const initialGap=g.initialGap??0;
  check(Number.isFinite(initialGap)&&initialGap>=0&&initialGap<=g.lift,'invalid initial gap');
  gate.initialGap=initialGap;
  // Ascending strip ending on a wider deck. Project the run onto a signed axis.
  let run=null;
  if(spec.flight){
    const {groups,direction,maxStep=.22}=spec.flight;
    check(['+x','-x','+y','-y'].includes(direction),'invalid stair direction');
    check(Array.isArray(groups)&&groups.length>=2&&groups.length<=128&&new Set(groups).size===groups.length,'invalid support list');
    check(Number.isFinite(maxStep)&&maxStep>0&&maxStep<=.4,'invalid step limit');
    const axis=direction[1]==='x'?0:1,sign=direction[0]==='+'?1:-1;
    const surfaces=groups.map(name=>{
      check(name!=='floor'&&![spec.floorGroup,g.group,spec.proxyGroup].includes(name),'support must be separate');
      const {box,top,bottom}=extent(name);
      const [a,b]=box.slice(2*axis,2*axis+2).map(v=>sign*v);
      const [l,r]=box.slice(2-2*axis,4-2*axis);
      return {name,start:Math.min(a,b),end:Math.max(a,b),l,r,top,bottom};
    });
    const first=surfaces[0],last=surfaces.at(-1);
    check(first.r-first.l>2*radius&&last.end-last.start>2*radius,'narrow flight or landing');
    for(const [i,s] of surfaces.entries()){
      const prev=surfaces[i-1],rise=s.top-(prev?.top??0);
      check(rise>=0&&rise<=maxStep+.0001&&(s===last||rise>0),'unreachable step '+s.name);
      check(s.end-s.start>=.1&&s.top>=s.bottom&&s.top>0,'invalid support '+s.name);
      if(prev)check(Math.abs(prev.end-s.start)<.0001,'disconnected step '+s.name);
      if(s!==last)check(Math.abs(s.l-first.l)<.0001&&Math.abs(s.r-first.r)<.0001,'inconsistent flight width');
      else check(s.l<=first.l+.0001&&s.r>=first.r-.0001,'landing misses flight');
    }
    run={axis,sign,surfaces};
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
  const profile={bounds,blocks,pool,gate,radius,height,floor,run};
  if(spec.apron){
    const plan=prepareApron(spec.apron);
    const {west,north,nx,ny,cell,column,height,thickness}=plan;
    const x=west+cell*column;
    check(west>=bounds[0]&&west+(nx-1)*cell<=bounds[1]&&north-(ny-1)*cell>=bounds[2]&&north<=bounds[3],'tray outside floor');
    plan.panels=Array.from({length:ny},(_,j)=>{
      const {box,bottom,top,rows}=extent('divider-'+j);
      const expected=[x-thickness/2,x+thickness/2,north-(j+.5)*cell,north-(j-.5)*cell];
      check(Math.abs(bottom)<.001&&Math.abs(top-height)<.001&&box.every((v,i)=>Math.abs(v-expected[i])<.001),'divider mismatch');
      return {box,rows};
    });
    const sheet=scene.meshes.find(m=>m.name==='tray-water');
    check(sheet&&sheet.vertices===nx*ny,'expected sampled water mesh');
    sheet.far=true;
    const material=scene.materials[sheet.material];
    material.castsLocal=false;
    material.surface.finish='tray';
    profile.apron=plan;
  }
  scene.participants.forEach(p=>{
    const [x,y]=p.at;
    const hit={};
    check(fits(profile,scene.participants,p,x,y,initialGap,hit)&&Math.abs(hit.z-p.at[2])<.001,'invalid initial clearance for '+p.id);
    p.support=hit.support;
  });
  scene.participantWorld=profile;
  scene.bounds.max[2]+=gate.lift;
}

// A participant may enter a different sheet only through an adjoining edge.
// Resolve the candidate contact before checking headroom and body overlap.
export function fits({bounds,radius,blocks,gate,height,run,apron},people,who,x,y,gap,hit={}){
  const [l,r,b,t]=bounds;
  const inside=([a,b,c,d])=>Math.hypot(x-Math.max(a,Math.min(x,b)),y-Math.max(c,Math.min(y,d)))<radius;
  if(x<l+radius||x>r-radius||y<b+radius||y>t-radius||blocks.some(inside))return false;
  let z=0,support='floor';
  if(run){
    const {axis,sign,surfaces}=run;
    const pos=who.transform?.pos??who.at;
    const u=sign*(axis?y:x),v=axis?x:y,old=sign*pos[axis];
    const first=surfaces[0],deck=surfaces[surfaces.length-1];
    const lane=v>=first.l+radius&&v<=first.r-radius;
    const upper=who.support!=null?who.support!=='floor':pos[2]>0;
    const entry=old<=first.start&&u>=first.start&&lane;
    if((upper||entry)&&u>=first.start){
      if(u>=deck.start){
        if(u>deck.end-radius||v<deck.l+radius||v>deck.r-radius||(!lane&&u<deck.start+radius))return false;
        z=deck.top;support=deck.name;
      }else{
        if(!lane)return false;
        const tread=surfaces.find(s=>u<s.end);
        z=tread.top;support=tread.name;
      }
    }else{
      // Side stringers enclose the run. The open space below the deck is usable.
      if(u>first.start-radius&&u<deck.start+radius&&v>first.l-radius&&v<first.r+radius&&
         !(lane&&u<first.start))return false;
      if(u>deck.start-radius&&u<deck.end+radius&&v>deck.l-radius&&v<deck.r+radius&&deck.bottom<height)return false;
    }
  }
  if(inside(gate.box)&&z+height>gap&&z<gap+gate.top)return false;
  if(apron&&z<apron.height&&apron.panels.some(panel=>!panel.down&&inside(panel.box)))return false;
  if(people.some(p=>{
    const q=p.transform?.pos??p.at;
    return p!==who&&Math.abs(q[2]-z)<height&&Math.hypot(q[0]-x,q[1]-y)<2*radius;
  }))return false;
  hit.z=z;hit.support=support;
  return true;
}

export function createWorld(scene,memory,stride,actors,fits,makeApron){
  const {gate,pool,height}=scene.participantWorld;
  const people=scene.participants.map(p=>({...p,grounded:true,transform:{pos:[...p.at]}}));
  const [x0,x1,y0,y1]=pool;
  const world={rupa:{pools:[{min:[x0,y0,-.05],max:[x1,y1,.035]}]}};
  const tray=scene.participantWorld.apron;
  const water=tray?makeApron(tray):null;
  let refresh=false;
  // Reuse Rupa's ground water and foot-plant hooks. Like the shoreline,
  // the liquid surface owns its disturbance, so no fixed pool stamps silt.
  const host={};
  if(water){
    world.rupa.pools=[];
    host.__mojGround={
      waterAt(x,y){const p=water.at(x,y);return p&&p.depth>=water.limit?p.z:null;},
      dampAt(x,y,z){return Math.abs(z)<=.001&&water.damp(x,y);},
      plant(f){
        if(!water.poolAt(f.x,f.y,f.z)){
          if(!this.dampAt(f.x,f.y,f.z))return false;
          water.bed.touch();
          return true;
        }
        water.onPlant(f);
        return true;
      }
    };
  }
  function syncPanels(){
    water.state.field.bars.forEach((bar,i)=>{tray.panels[i].down=!!bar.broken;});
  }
  function resetTray(options){
    // Do not restore a panel inside an occupant.
    if(people.some(({transform:{pos:[x,y,z]}})=>z<tray.height&&tray.panels.some(({box:[l,r,b,t]})=>
      Math.hypot(x-Math.max(l,Math.min(x,r)),y-Math.max(b,Math.min(y,t)))<scene.participantWorld.radius)))return false;
    water.reset(options);
    syncPanels();refresh=true;
    return true;
  }
  // Query each body as the focus so render proximity cannot erase sole state.
  const subjects=()=>people.flatMap(body=>actors({pilotId:'self',byId:{self:body}}));
  let marks=memory(stride,host,subjects,[]);
  let selected=people.findIndex(p=>p.role==='pilot');
  if(selected<0)selected=0;
  let z=gate.initialGap??0,open=z>0,moving=false,time=0,blocked=false;
  function occupied(){
    const [l,r,b,t]=gate.box;
    return people.some(({transform:{pos:[x,y,h]}})=>h<gate.top+gate.lift&&
      Math.hypot(x-Math.max(l,Math.min(x,r)),y-Math.max(b,Math.min(y,t)))<scene.participantWorld.radius);
  }
  const allowed=(x,y,p,hit)=>fits(scene.participantWorld,people,p,x,y,z,hit);
  function move(p,x,y){
    const hit={};
    if(!allowed(x,y,p,hit))return;
    const pos=p.transform.pos;
    pos[0]=x;pos[1]=y;pos[2]=hit.z;p.support=hit.support;
  }
  for(const p of people){
    if(!allowed(p.at[0],p.at[1],p))throw Error('Invalid initial clearance for '+p.id);
  }
  marks.tick(0,world);
  function step(dt,x,y){
    // Split large frames to avoid crossing a closed barrier in a single step.
    let changed=refresh;refresh=false;
    const n=Math.ceil(dt*60);
    for(let i=0;i<n;i++){
      const h=dt/n;
      time+=h;
      if(water?.step(h)){syncPanels();changed=true;}
      if(blocked&&!occupied())blocked=false;
      if(moving&&!open&&occupied()){open=true;blocked=true;}
      const next=!moving?z:Math.max(0,Math.min(gate.lift,z+(open?1:-1)*h*gate.lift*1.55));
      if(next!==z){
        z=next;
        changed=true;
      }
      const p=people[selected],pos=p.transform.pos;
      if(x||y){
        const [oldX,oldY]=pos,heading=p.heading;
        const speed=h*2.45/Math.max(1,Math.hypot(x,y));
        const nx=pos[0]+x*speed,ny=pos[1]+y*speed;
        if(x)move(p,nx,pos[1]);
        if(y)move(p,pos[0],ny);
        p.heading=Math.atan2(y,x);
        if(pos[0]!==oldX||pos[1]!==oldY||heading!==p.heading){changed=true;}
      }
      marks.tick(time,world);
    }
    return changed;
  }
  // Explicit test restart only. Ordinary changes of controller or view never do this.
  function restart(options){
    selected=Math.max(0,people.findIndex(p=>p.role==='pilot'));
    time=0;blocked=false;moving=false;
    z=gate.initialGap??0;open=z>0;
    people.forEach((p,i)=>{
      p.transform.pos=[...p.at];p.support=scene.participants[i].support;
      p.heading=scene.participants[i].heading;
    });
    if(water)resetTray(options);
    marks=memory(stride,host,subjects,[]);
    marks.tick(0,world);refresh=true;
  }
  return {step,get marks(){return marks.marks;},people,water,resetTray,restart,
    get time(){return time;},get pilot(){return people[selected].id;},
    get gate(){return {z,open,blocked,clear:z>=height};},
    switch(){selected=(selected+1)%people.length;},
    toggle(){blocked=open&&occupied();if(!blocked){open=!open;moving=true;}},
    get panels(){return tray?.panels.map(p=>!!p.down)??[];}};
}

// Legacy caller interface for direct scene tests and consumers of the packed row API.
// The solver never receives the buffer. New hosts use a clock and bind a view separately.
export function mountParticipants(scene,rows,memory,stride,actors,fits,makeApron){
  const world=createWorld(structuredClone({participants:scene.participants,participantWorld:scene.participantWorld}),
    memory,stride,actors,fits,makeApron);
  let proxy=false;
  world.swap=()=>{proxy=!proxy;};
  Object.defineProperty(world,'proxy',{get:()=>proxy});
  if(rows){
    const draw=bindPose(scene,rows);
    draw(world);
    for(const key of ['step','resetTray','restart']){
      const run=world[key];
      world[key]=(...args)=>{
        const changed=run(...args);
        if(key==='restart')proxy=false;
        if(changed||key==='restart')draw(world);
        return changed;
      };
    }
  }
  return world;
}

// Capture rest heights once, even when the first observation is after a breach.
export function bindPose(scene,rows){
  const {gate,apron}=scene.participantWorld;
  const offsets=part=>part.rows.map(r=>[12*r+2,rows[12*r+2]]);
  const shutter=offsets(gate), panels=apron?.panels.map(offsets);
  const rigs=new Map(scene.participants.map(p=>[p.id,p]));
  return revision=>{
    for(const [i,z] of shutter)rows[i]=z+revision.gate.z;
    const down=revision.panels;
    panels?.forEach((panel,j)=>{
      for(const [i,z] of panel)rows[i]=z-(down[j]?apron.height+.02:0);
    });
    for(const p of revision.people){
      const rig=rigs.get(p.id),a=(p.heading+rig.yawOffset)*.5;
      for(const i of [...rig.rows,...(rig.proxyRows??[])]){
        rows.set(p.transform.pos,i*12);
        rows.set([0,0,Math.sin(a),Math.cos(a)],i*12+4);
      }
    }
  };
}
