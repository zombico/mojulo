import {hiker} from './reference.js';
import {grove,home,visible,submitCrown,sprayFrustum,defaultRadius,transition} from './grove.js';
import {profile,stages} from './growth.js';
import {shaders,meadow} from './woodland.js';
import {mesh,texture} from './spray.js';
import {renderer} from './render.js';
const $=id=>document.getElementById(id),canvas=$('view'),status=$('status');
const keys=new Set(),modes=['gust','spiral','burst'],saveKey='mojulo:oak-hollow:3';
let priorView,world=grove(),player=home(),cache,spin=1;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function move(dt){
  const down=k=>+keys.has(k);
  player.yaw+=(down('arrowright')-down('arrowleft'))*dt*1.5;
  const f=down('w')-down('s')+down('arrowup')-down('arrowdown'),r=down('d')-down('a');
  const speed=(down('shift')?8:3.9)*dt/Math.max(1,Math.hypot(f,r));
  const s=Math.sin(player.yaw),c=Math.cos(player.yaw);
  let x=clamp(player.x+speed*(f*s+r*c),-16,16),y=clamp(player.y+speed*(f*c-r*s),-12,54);
  for(const t of world.trees){
    const d=Math.hypot(x-t.x,y-t.y);
    const clearance=.28+t.model.diameter*.6;
    if(d<clearance&&d>0){x=t.x+(x-t.x)*clearance/d;y=t.y+(y-t.y)*clearance/d;}
  }
  player.x=x;player.y=y;
}
function lock(){
  for(const id of [...modes,'save','load'])$(id).disabled=!!world.event;
}
for(const mode of modes)$(mode).onclick=()=>{
  if(world.cast(player,mode,spin)){
    if(mode==='spiral')spin*=-1;
    lock();
  }else status.textContent='Walk closer to an oak';
};
$('home').onclick=()=>{player=home();status.textContent='Back at the trailhead · damage retained';};
$('save').onclick=()=>{
  cache=JSON.stringify({world:world.save(),player,spin});
  try{localStorage.setItem(saveKey,cache);status.textContent='Forest and camera saved in this browser';}
  catch{status.textContent='Forest saved for this tab only';}
};
$('load').onclick=()=>{
  try{
    const raw=cache||localStorage.getItem(saveKey);
    if(!raw){status.textContent='No forest saved yet';return;}
    const data=JSON.parse(raw);
    if(!Object.keys(home()).every(k=>Number.isFinite(data.player[k])))throw Error('Camera');
    world=grove(data.world);priorView=null;player=data.player;spin=data.spin;
    status.textContent='Forest and camera restored';
  }catch{status.textContent='Could not restore the saved forest';}
};
onkeydown=e=>{
  if(e.target.tagName==='SELECT'&&e.key.startsWith('Arrow'))return;
  keys.add(e.key.toLowerCase());
  if(!e.repeat&&modes[+e.key-1])$(modes[+e.key-1]).click();
};
onkeyup=e=>keys.delete(e.key.toLowerCase());
onblur=()=>keys.clear();
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
  b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
let drag;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{
  if(!drag)return;
  player.yaw+=(e.clientX-drag[0])*.004;
  player.pitch=clamp(player.pitch-(e.clientY-drag[1])*.003,-.92,1.49);
  drag=[e.clientX,e.clientY];
};
async function start(){
  const api=await renderer(canvas,[0],await texture(),shaders);
  const trees=world.trees,n=trees.reduce((sum,t)=>sum+t.sprays.length,0);
  function batch(v,capacity){
    return {v,data:new Float32Array(capacity*8),count:0,add(p){this.data.set(p,this.count++*8);}};
  }
  const person=hiker(1.41,5.5),grass=meadow(trees),dummy=new Float32Array(8);
  const wood=stages.map((_,i)=>batch(profile(i).wood,48)),leaves=batch(mesh(1),n),cards=batch(mesh(2),n),loose=batch(mesh(4),n);
  const batches=[...wood,leaves,cards,loose];

  let start=performance.now(),last=start,frames=0,fps=0,cpu=0,cost=0;
  $('backend').textContent=api.name+'   /   LIVE';
  status.textContent='Walk the trail or send a burst through the canopy';
  function frame(now){
    const before=performance.now(),elapsed=Math.max(0,(now-last)*.001),dt=Math.min(.22,elapsed);last=now;
    const aspect=innerWidth/innerHeight,w=Math.min(1600,Math.round(innerWidth*devicePixelRatio)),h=Math.round(w/aspect);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    move(dt);
    const prev=world.event,air=world.step(elapsed);
    if(prev){
      status.textContent=world.event?prev.mode.toUpperCase()+'   ·   '+air.length+' released   ·   '+air.filter(p=>p[2]>.024).length+' airborne':
        prev.cursor+' leaves settled   ·   '+world.litter.length+' on the ground';
      if(!world.event)lock();
    }
    const mode=$('detail').value,radius=+$('radius').value||defaultRadius;
    const view=[player.x,player.y,player.yaw,player.pitch,aspect,mode,radius].join('/');
    const rebuild=!!prev||view!==priorView;
    if(rebuild){
      priorView=view;
      const inView=sprayFrustum(player,aspect);
      $('radius').disabled=mode!=='auto';
      $('radiusValue').textContent=mode==='auto'?radius+' m':'Fixed';
      for(const b of batches)b.count=0;
      for(const t of world.trees){
        if(!visible(t,player,aspect))continue;
        wood[t.stage].add(t.root);
        submitCrown(t,player,mode,leaves,cards,inView,radius);
      }
    }
    loose.count=0;
    for(const list of [air,world.litter])for(const p of list)
      if((p[0]-player.x)**2+(p[1]-player.y)**2<26**2 && loose.count<n)loose.add(p);
    const u=new Float32Array([now*.001,1.5/aspect,1.5,0,player.x,player.y,1.65,player.pitch,player.yaw,mode==='auto'?radius:0,transition,0]);
    const rect=[0,0,w,h];
    api.begin();api.draw(0,rect,u,grass,dummy);
    let tris=grass.length/24,calls=1;
    if($('guide').checked){api.draw(0,rect,u,person,dummy);tris+=person.length/24;calls++;}
    for(const b of batches)if(b.count){
      if(rebuild||b===loose)api.refresh(b.data,b.data.subarray(0,b.count*8));
      api.draw(0,rect,u,b.v,b.data,b.count);
      tris+=b.v.length/24*b.count;calls++;
    }
    api.end();
    frames++;cost+=performance.now()-before;
    if(now-start>=750){
      fps=1000*frames/(now-start);cpu=cost/frames;frames=cost=0;start=now;
    }
    const foliage=leaves.count*28+cards.count*2;
    const fmt=x=>x.toLocaleString('en-US');
    const stats={backend:api.name,mode,radius,tris,foliage,calls,individual:leaves.count,svg:cards.count,submitted:wood.reduce((s,b)=>s+b.count,0),
      lost:world.litter.length+air.length,active:!!world.event,fps,cpu,x:player.x,y:player.y};
    $('metrics').textContent=[(fps?fps.toFixed(1):'…')+' fps  ·  '+cpu.toFixed(1)+' ms CPU',fmt(tris)+' triangles',fmt(foliage)+' foliage tris',
      stats.submitted+' oaks  /  '+calls+' draws',fmt(leaves.count)+' detailed sprays',fmt(stats.svg)+' SVG sprays',fmt(stats.lost)+' leaves lost'].join('\n');
    window.forestStats=stats;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(e=>{status.textContent=e.message;console.error(e.stack);});
