import {leafCards,leafProfiles} from '../../../lib/graph/vegetation/leaf-material.js';
import {grow,ARCHITECTURES,mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {woodMaps} from '../../../lib/graph/vegetation/bark-material.js';
import {plantTris,axisChains,barkQuads} from '../../../lib/graph/vegetation/tree-mesh.js';
import {grassTuft} from '../../../lib/graph/vegetation/grass.js';
import {wildflower} from '../../../lib/graph/vegetation/wildflowers.js';
import {taijiOrbit,taijiRate} from '../../../lib/graph/effects/taiji-field.js';
import {formBrush} from '../../../lib/graph/effects/rbrush-form.js';
import {renderer} from './render.js';

const start=performance.now(),{sin,cos,exp,max,min,hypot}=Math;
const field=(x,y)=>sin(.63*x+.4*y)+.6*cos(.9*y-.7*x)+.26*sin(3*x+y);
const ground=(x,y)=>.24*sin(x*.59+y*.27)+.17*cos(y*.7-x*.21)+.017*y+
 max(0,y-14)*(.17+.08*cos(.39*x+.12*y)+.04*sin(.71*x))+.009*x*x;
const trail=y=>1.4*sin(.49*y)-.35;
const hill=[];
function point(x,y){
  const z=ground(x,y), k=.92+.07*field(x,y)+.061*sin(22*x+15*y)-.16*(ground(x+.4,y)-z);
  return [x,y,z,121*k,144*k,63*k,0,0];
}
for(let i=-64;i<64;i++)for(let j=-24;j<92;j++){
  const a=point(i/2,j/2),b=point((i+1)/2,j/2),c=point((i+1)/2,(j+1)/2),d=point(i/2,(j+1)/2);
  hill.push(...a,...b,...c,...a,...c,...d);
}
const oak=grow({...ARCHITECTURES.rauh,apical:[.58,.42],matureAt:8,insertion:[60,53,49],setPoint:[0,68,64,56]},
 {years:10,seed:41,pipe:.000032,wander:.12});
const tree=plantTris(oak,{leafScale:4.3,minDiameter:.012,sidesFor:()=>5}).tris;
// Attach the parallel-transport UVs to the existing five-sided trunk faces.
// Terminal cones and twigs keep their vertex colours.
let cursor=0;
for(const chain of axisChains(oak)){
  if(chain.dMax<.012)continue;
  const segments=chain.pts.length-1, pairs=segments-Number(!chain.continues);
  if(chain.dMax>.09){
    const quads=barkQuads(chain,{tile:.64,sidesFor:()=>5});
    const repeats=Math.max(1,Math.round(Math.PI*chain.dMax/.64));
    for(let i=0;i<5*pairs;i++){
      const uv=quads[i].uv.map(([,v],k)=>[(i%5+Number(k===1||k===2))*repeats/5,-v]);
      tree[cursor+i*2].bark=[uv[0],uv[1],uv[2]];
      tree[cursor+i*2+1].bark=[uv[0],uv[2],uv[3]];
    }
  }
  cursor+=pairs*10+Number(!chain.continues)*5;
}
if(cursor!==tree.filter(t=>t.kind==='wood').length)throw Error('Wood UV count mismatch');
let cards3D=leafCards(tree);
const grain=formBrush({load:'wood',seed:41,pressure:.25,variation:.9});
function mesh(tris,type,bent=false){
  const out=[],rand=mulberry32(49);
  for(const t of tris){
    const tone=.79+.38*rand();
    const rgb=t.c||(t.part==='eye'?[255,182,41]:t.part==='petal'?(type===3?[247,61,25]:[255,250,219]):[80,116,37]);
    for(const [index,point] of t.p.entries()){
      let [x,y,z]=point;
      const h=max(0,z/6.4);
      let brightness=tone*(type===1?.58+.65*h:.57+.59*z);
      if(type===1&&bent){
        const r=hypot(x,y);
        [x,y]=taijiOrbit(x,y,taijiRate(1.4,r/5,.41,.52,.4)*h);
        const relief=grain(x,y,h);
        x=x*1.19+.69*sin(z*1.26)*min(1,z)+.47*h;
        y=y*1.19+.21*sin(2*z);
        z=.86*z+.29*sin(x*1.6+z)*min(1,r);
        brightness*=1+relief*1.6;
      }
      const flex=type===1?.14*h*h:.37*z*z;
      if(t.bark)out.push(x,y,z,...t.bark[index],0,flex,1.125);
      else if(t.uv)out.push(x,y,z,...t.uv[index],t.pigment,flex,t.material);
      else out.push(x,y,z,...rgb.map(c=>c*brightness),flex,type);
    }
  }
  return out;
}
const templates=[hill,mesh(cards3D,1),mesh(grassTuft('meadow',{level:'L0'}),2),
 mesh(wildflower('poppy',{level:'L1'}),3),mesh(wildflower('daisy',{level:'L1'}),4)];
const twisted=mesh(cards3D,1,true);
const centres=[[-2.65,3.8,1.07],[5.7,7,.89],[-9,11,1],[10,15,1],[-3,18,.68],[3,22,.85],[-14,22,1.3],[14,23,1.2],[-9,28,1],[0,30,.9],[9,32,1],[-17,34,1]];
function layout(arranged){
  const rand=mulberry32(41), trees=[],patches=[],grass=[],flowers=[[],[]];
  const inst=(x,y,s)=>[x,y,ground(x,y)-.025,s,rand()*6.28,.82+rand()*.32,0,0];
  for(const [i,[cx,cy,k]] of centres.entries()){
    for(const stem of window.groups[i]){
      const {x,y,height,role}=stem;
      const a=rand(),b=rand();
      if(['shin','soe','hikae'].includes(role)){
        const X=arranged?cx+x*k:(a-.5)*(12+cy),Y=arranged?cy+y*k:cy+5*b-2;
        trees.push(inst(X,Y,height*k/6.4));
      }else patches.push([cx+x*k,cy+y*k]);
    }
  }
  for(let i=0;i<8500;i++){
    const y=rand()**1.17*23-7.5,x=(rand()-.5)*(5+(y+8)*1.37),f=field(x,y),d=Math.abs(x-trail(y));
    grass.push(inst(x,y,(.35+.39*rand())*(arranged?(.95+.22*f)*min(1,.32+d*.94):1)));
  }
  for(let j=0;j<14;j++)patches.push([(j%2?1:-1)*(1.2+rand()*2)+trail(j*.72-6),j*.72-6]);
  for(let i=0;i<550;i++){
    const [u,v]=patches[i%5===0?(i/5)%(patches.length-14):patches.length-1-i%14],a=rand(),b=rand(),c=rand(),d=rand();
    const x=arranged?u+(a+b-1)*1.45:(a-.5)*12,y=arranged?v+(c+d-1)*1.65:b*12-6;
    flowers[i%2].push(inst(x,y,.45+.29*rand()));
  }
  return [[[0,0,0,1,0,1,1,0]],trees,grass,...flowers];
}
const plain=layout(false),grove=layout(true);
// Cache a footprint per instance. Terrain uses the same approximation at grid vertices.
function shade(x,y,trees){
  let light=1;
  for(const [a,b,,s] of trees){
    const d=((x-a-s*1.65)**2+(y-b-s*.6)**2)/(s*s);
    if(d<38) light=min(light,1-.56*exp(-d*.149));
  }
  return light;
}
for(const set of [plain,grove]){
  for(const row of set.slice(1))for(const p of row)p[6]=shade(p[0],p[1],set[1]);
}
for(let i=0;i<hill.length;i+=8)hill[i+6]=shade(hill[i],hill[i+1],grove[1]);
const data=templates.map(a=>new Float32Array(a)),twist=new Float32Array(twisted);
const lists=[plain,grove].map(rows=>rows.map(row=>new Float32Array(row.flat())));
const passes=[0,1,2,3].map(j=>data.map((t,i)=>[j>=2&&i===1?twist:t,lists[+!!j][i]]));
const buildMs=performance.now()-start;
const $=s=>document.querySelector(s),canvas=$('canvas'),cards=[...document.querySelectorAll('section')];
async function init(){
  const api=await renderer(canvas,passes,woodMaps(['oak'],false));
  let view=0,playing=false,clock=0,last=0,solo=-1,frame;
  function paint(){
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(1.5,devicePixelRatio);
    const W=Math.round(rect.width*dpr),H=Math.round(rect.height*dpr);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    api.begin();
    const counts=[];
    cards.forEach((card,i)=>{
      if(card.hidden)return;
      const r=card.querySelector('article').getBoundingClientRect();
      const [x,y,w,h]=[r.x-rect.x,r.y-rect.y,r.width,r.height].map(v=>Math.round(v*dpr));
      const [tx,ty,tz]=(i?grove:plain)[1][0];
      const eye=[[-.3,-8,1.48,.055],[0,-6,.56,.12],[0,-11,10,-.47],[(i===0?2.5:-2.6),-1,3.7,.18],[tx-(i>=2?.2:0),ty-1.48,tz+.94,.06]][view];
      const zoom=view===3?3.6:view===4?2.2:1.42;
      const u=new Float32Array([clock,zoom*h/w,zoom,i,...eye,-.88,.85,0,0]);
      let tris=0;
      for(const [v,a] of passes[i]){
        api.draw(i,[x,y,Math.min(w,W-x),Math.min(h,H-y)],u,v,a);
        tris+=v.length/24*(a.length/8);
      }
      counts.push(tris);
    });
    api.end();
    if(new Set(counts).size!==1)throw Error('Triangle mismatch');
    window.stats={counts,buildMs,bytes:api.bytes(),backend:api.name,instances:grove.map(g=>g.length)};
    $('#info').textContent=api.name+'   /   '+counts[0].toLocaleString('en-US')+' triangles per view   /   5 draws each';
  }
  const buttons=[...document.querySelectorAll('nav button')];
  buttons.slice(0,5).forEach((b,i)=>b.onclick=()=>{
    view=i;buttons.slice(0,5).forEach((btn,k)=>btn.setAttribute('aria-pressed',k===i));paint();
  });
  function select(i){solo=i;cards.forEach((c,j)=>c.hidden=i>=0&&i!==j);$('main').classList.toggle('solo',i>=0);paint();}
  cards.forEach((card,i)=>card.onclick=()=>select(solo===i?-1:i));
  $('#all').onclick=()=>select(-1);
  function tick(t){
    if(!playing)return;
    clock+=(t-last)*.001;last=t;paint();frame=requestAnimationFrame(tick);
  }
  $('#wind').onclick=()=>{
    playing=!playing;$('#wind').textContent=playing?'Pause wind':'Play wind';
    if(playing){last=performance.now();frame=requestAnimationFrame(tick);}else cancelAnimationFrame(frame);
  };
  let original=false;
  function dress(){
    for(const [target,bent] of [[data[1],false],[twist,true]]){
      target.set(mesh(original?tree:cards3D,1,bent));api.refresh(target);
    }
    $('#leaf').textContent=original?'Show material':'Original leaves';
    paint();
  };
  $('#leaf').onclick=()=>{original=!original;dress();};
  const menu=$('#species');
  for(const [id,profile] of Object.entries(leafProfiles))menu.add(new Option(profile.name,id));
  menu.onchange=()=>{cards3D=leafCards(tree,menu.value);original=false;dress();};
  window.onresize=paint;paint();
}
init().catch(e=>{$('#error').textContent=e.message;console.error(e);});
