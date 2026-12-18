import {hiker,bladeGuide} from './reference.js';
import {mesh,texture,leaves} from './spray.js';
import {renderer} from './render.js';
import {sites,branches,wood,tris} from './oak.js';
import {historyTrial,restore} from './history.js';
import {pack,duration,audit} from './air.js';

const person=hiker(3.45,-.55);
const all=new Float32Array(8*sites.length),dummy=new Float32Array(8),flight=new Float32Array(all.length*14),free=mesh(4);
const near=new Float32Array(all.length),far=new Float32Array(all.length);
const individual=mesh(1),svg=mesh(2),field=mesh(3);
const sets=[[[individual,all]],[[svg,all]],[[field,all]],[[individual,near],[svg,far]]];
const $=id=>document.getElementById(id),canvas=$('view'),stage=$('stage');
const cards=[...document.querySelectorAll('article')];
const median=group=>group.flatMap(p=>leaves.map(l=>l.L*p[5]*100)).sort((a,b)=>a-b)[group.length*7];
$('measure').innerHTML=bladeGuide(median(branches),median(sites));
const fmt=x=>x.toLocaleString('en-US');
let solo=-1,angle=0,clock=0,dirty=true,orbit=false,playing=false,mode='burst',spin=1;
let trial=historyTrial(mode,spin);
const storageKey='mojulo:oak-memory:2';
let memory;
function markMode(){
  for(const el of document.querySelectorAll('[data-mode]'))active(el.id,el.dataset.mode===mode);
  $('spin').textContent=spin===1?'↺ Reverse':'↻ Reverse';
}
$('save').onclick=()=>{
  play(false);
  memory=trial.save(clock);
  try{
    localStorage.setItem(storageKey,memory);
    $('notice').textContent='Saved in this browser';
  }catch{$('notice').textContent='Saved for this tab only';}
};
$('load').onclick=()=>{
  try{
    const data=memory||localStorage.getItem(storageKey);
    if(!data){$('notice').textContent='No saved oak yet';return;}
    const saved=restore(data);
    ({mode,spin,trial}=saved);
    markMode();seek(saved.clock);
    $('notice').textContent='Restored at '+clock.toFixed(2)+' s';
  }catch{$('notice').textContent='Cannot restore this save';}
};
cards.forEach((card,i)=>{
  card.querySelector('button').onclick=()=>show(solo===i?-1:i);
});
function show(i){
  solo=i;
  cards.forEach((c,j)=>{c.hidden=i!==-1&&j!==i;c.querySelector('button').textContent=i===j?'All four':'Expand';});
  stage.classList.toggle('solo',i!==-1);
  dirty=true;
}
const active=(id,b)=>$(id).setAttribute('aria-pressed',String(b));
$('orbit').onclick=()=>active('orbit',orbit=!orbit);
function play(value){
  playing=value;
  $('play').textContent=value?'Pause':clock>=duration?'Replay':'Play';
}
function seek(t){
  clock=t;dirty=true;play(false);
}
function choose(key){
  mode=key;
  markMode();
  trial=historyTrial(mode,spin,trial.commit(clock));
  $('notice').textContent='Earlier releases settled';
  seek(0);play(true);
}
for(const el of document.querySelectorAll('[data-mode]'))el.onclick=()=>choose(el.dataset.mode);
$('spin').onclick=()=>{spin*=-1;$('spin').textContent=spin===1?'↺ Reverse':'↻ Reverse';choose('spiral');};
$('play').onclick=()=>{if(clock>=duration)clock=0;play(!playing);};
$('time').oninput=()=>seek(+$('time').value);

$('turn').oninput=()=>{angle=+$('turn').value;active('orbit',orbit=false);dirty=true;};
$('zoom').oninput=()=>{dirty=true;};
$('reset').onclick=()=>{
  $('turn').value=angle=clock=0;$('zoom').value=1;
  trial=historyTrial(mode,spin);$('notice').textContent='Intact oak';
  active('orbit',orbit=false);seek(0);show(-1);
};
$('guide').onchange=()=>{dirty=true;};
new ResizeObserver(()=>{dirty=true;}).observe(stage);
async function start(){
  const api=await renderer(canvas,cards,await texture());
  $('stats').textContent=api.name+'   /   '+fmt(sites.length)+' sprays   /   '+fmt(tris.length)+' wood triangles';
  let last=performance.now();
  function frame(now){
    const dt=Math.min(.1,(now-last)*.001);last=now;
    if(orbit){angle=(angle+dt*.22)%6.283;$('turn').value=angle;}
    if(playing){
      clock=Math.min(duration,clock+dt);dirty=true;
      if(clock>=duration)play(false);
    }
    if(dirty||orbit){
      dirty=false;
      const dpr=Math.min(1.5,devicePixelRatio),box=stage.getBoundingClientRect();
      const w=Math.round(box.width*dpr),h=Math.round(box.height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const zoom=+$('zoom').value,fraction=Math.min(1,(zoom-1)/3);
      const state=trial.sample(clock),packed=pack(state,angle,fraction),released=audit(packed);
      all.set(packed.all);near.set(packed.near);far.set(packed.far);flight.set(packed.flight);
      api.refresh(all);api.refresh(near,packed.near);api.refresh(far,packed.far);api.refresh(flight,packed.flight);
      const ids=state.loose.map(v=>v[6]),fallen=state.loose.filter(v=>v[2]===0).length;
      $('time').value=clock;
      $('seconds').textContent=clock.toFixed(2)+' s';
      $('balance').textContent=fmt(14*sites.length-ids.length)+' attached   /   '+(ids.length-fallen)+' airborne   /   '+fallen+' grounded';
      api.begin();
      cards.forEach((card,i)=>{
        if(card.hidden)return;
        const r=card.querySelector('section').getBoundingClientRect();
        const rect=[r.left-box.left,r.top-box.top,r.width,r.height].map(v=>Math.round(v*dpr));
        const aspect=rect[3]/rect[2];
        const scale=Math.min(2/8,2/(15*aspect))*zoom;
        const u=new Float32Array([clock,scale*aspect,scale,i,0,3.55+1.07*(1-1/zoom),0,0,angle,0,0,0]);
        for(const [v,a] of [[wood,dummy],...($('guide').checked?[[person,dummy]]:[]),...sets[i]]){
          const count=a===near?packed.cut:a===far?sites.length-packed.cut:a.length/8;
          if(count)api.draw(i,rect,u,v,a,count);
        }
        if(ids.length)api.draw(i,rect,u,free,flight,ids.length);
        const foot='<strong>'+released[i].length+'</strong> released<br>'+['One quad per leaf','SVG coverage mask','Analytic cutouts',Math.round(100*packed.cut/sites.length)+'% individual'][i];
        if(card.querySelector('footer').innerHTML!==foot)card.querySelector('footer').innerHTML=foot;
      });
      api.end();
      window.stats={backend:api.name,ids,detail:packed.cut,fallen,mode,spin,angle,clock,solo};
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(e=>{$('stats').textContent=e.message;console.error(e.stack);});
