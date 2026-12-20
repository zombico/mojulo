import {sceneryActors} from './actors.js';

// Distance, rather than render cadence, decides where each foot lands.
// The same sampler drives the walking camera and the controllable pilot.
export function mountStride(){
  let prev=null, side=1, carry=0;
  return function advance(p,dt,stride,offset,plant){
    const a=prev;prev=p && p.slice();
    if(!a || !p || dt<0 || dt>.3){side=1;carry=0;return;}
    const dx=p[0]-a[0], dy=p[1]-a[1], d=Math.hypot(dx,dy);
    if(!d)return;
    if(!dt || d>Math.max(.5,dt*45)){side=1;carry=0;return;}
    const ux=dx/d, uy=dy/d, speed=d/dt, heading=Math.atan2(uy,ux);
    stride=Math.max(.08,stride);
    let s=stride-carry;
    for(;s<=d+1e-9;s+=stride){
      side=-side;
      plant({x:a[0]+s*ux-uy*offset*side,y:a[1]+s*uy+ux*offset*side,
        z:a[2]+(p[2]-a[2])*s/d,side,heading,speed,ux,uy,lag:(d-s)/speed});
    }
    carry=Math.max(0,d+stride-s);
  };
}

export function mountMemory(strider,host={},actors=sceneryActors,animals=[]){
  return mountMemoryRuntime(strider,host,actors,animals);
}

// Only this function is serialized. Imported defaults belong to the module wrapper.
export function mountMemoryRuntime(strider,host,actors,animals){
  const states=new Map(), marks=[], queued=[];
  let last=-Infinity, owner;
  function add(kind,x,y,z,heading,r,born,life,strength){
    if(marks.length>=96){
      // Recycle the oldest mark of the largest contributor, so a new
      // arrival can still leave a trail when tires have filled the batch.
      const counts=new Map();
      let most=0, victim=null;
      for(const mark of marks){
        const n=(counts.get(mark.owner)||0)+1;
        counts.set(mark.owner,n);
        if(n>most){most=n;victim=mark.owner;}
      }
      marks.splice(marks.findIndex(m=>m.owner===victim),1);
    }
    marks.push({owner,kind,x,y,z,heading,r,born,life,strength});
  }
  function scorch(at,r,delay=0){
    if(at?.length===3 && at.every(Number.isFinite) && r>0 && queued.length<32)
      queued.push({at:at.slice(),r,delay});
  }
  function tick(now,world){
    const dt=now-last;
    if(dt<0){marks.length=0;host.__mojSnow?.reset?.();}
    if(dt<0 || dt>.3)states.clear();
    owner=null;last=now;
    for(let i=marks.length-1;i>=0;i--)if(now>=marks[i].born+marks[i].life)marks.splice(i,1);
    for(const {at,r,delay} of queued)if(!world?.rupa?.scars)add('scorch',...at,0,r,now+delay,14,.58);
    queued.length=0;
    const selected=actors(world,host,animals);
    for(const key of states.keys())if(!selected.some(a=>a.body===key))states.delete(key);
    for(const a of selected){
      const {body,shape,feet,span}=a;
      if(!states.has(body))states.set(body,{advance:strider(),wetUntil:-Infinity,token:{}});
      const state=states.get(body);
      owner=state.token;
      if(!a.grounded){state.lastFeet=null;state.advance(null);continue;}
      contact(a,state,now,world,dt,a===selected[0]);
    }
    return marks;
  }
  function contact({feet,span,shape,source},state,now,world,dt,primary){
    const {advance,lastFeet}=state;
    let {wetUntil}=state;
    if(lastFeet && Math.hypot(feet[0]-lastFeet[0],feet[1]-lastFeet[1],feet[2]-lastFeet[2])>Math.max(.5,dt*45)){
      wetUntil=-Infinity;advance(null);
    }
    state.lastFeet=feet;
    const snow=host.__mojSnow, sand=host.__mojGround;
    const pools=world?.rupa?.pools || [];
    function poolAt(x,y,z){
      for(const b of pools)if(b?.min && b.max && x>=b.min[0] && x<=b.max[0] &&
        y>=b.min[1] && y<=b.max[1] && z>=b.min[2] && z<=b.max[2])return b;
      return null;
    }
    const bed=snow||sand;
    const stride=shape==='wheel'||shape==='slide' ? .24:shape==='paw' ? .33:bed?.stride||.57;
    const offset=shape==='foot'?(bed?.foot?.offset??.105):shape==='paw' ? .095:0;
    advance(feet,dt,stride,offset,f=>{
      if(shape==='wheel'){
        for(const side of [-1,1])stamp({...f,x:f.x-side*span*f.uy,y:f.y+side*span*f.ux});
      }else stamp(f);
    });
    function stamp(f){
      f.primary=primary;
      if(shape==='wheel'){f.length=.34;f.width=.15;}
      if(shape==='paw'){f.length=.155;f.width=.135;}
      if(shape==='slide'){f.length=.34;f.width=span*2;}
      const {x,y,z,heading,ux,uy,speed,lag}=f, born=now-lag, pool=poolAt(x,y,z);
      if(pool){
        const water=pool.max[2];
        wetUntil=born+5;
        if(water-z<.85){
          add('silt',x,y,water,heading,.69,born,3.5,.63);
          marks[marks.length-1].clip=[pool.min[0],pool.min[1],pool.max[0],pool.max[1]];
        }
        return;
      }
      // The beach has its own swash and silt solver. Transfer wetness without
      // overlaying a second water effect on it.
      const sea=sand?.waterAt?.(x,y,born);
      if((sea!=null && sea>z)||sand?.dampAt?.(x,y,z))wetUntil=born+5;
      const pressed=snow?.plant?.(f,now)||sand?.plant?.(f,now);
      if(pressed)return;
      const ground=host.__mojTerrain?.kernel?.groundAt?.(x,y);
      if(source!=='walker' && (ground==null || Math.abs(z-ground)<.3))host.__mojStageGrass?.press?.(x,y,shape==='slide'?Math.max(.24,span):shape==='foot' ? .32:.19,.9,ux*speed,uy*speed);
      if(born<wetUntil){
        add(shape==='foot'?'wet':shape,x,y,z,heading,shape==='paw' ? .112:shape==='foot' ? .19:.137,born,9,.68*(wetUntil-born)/5);
        if(shape==='slide')marks[marks.length-1].width=span;
      }
    }
    state.wetUntil=poolAt(...feet)?now+5:wetUntil;
  }
  return {tick,scorch,marks};
}
