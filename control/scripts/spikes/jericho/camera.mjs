// node scripts/spikes/jericho/camera.mjs [camera.html]
import fs from 'node:fs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
process.env.SQLITE_PATH ??= ':memory:';
const { infiltrationRoom } = await import('../../../lib/graph/gameworld/infiltration-room.js');
const { heroFigure } = await import('../../../lib/graph/worlds/world-scene.js');
const { heroGaitFit, traversalKeys } = await import('../../../lib/graph/playscape/player.js');
const { emitThreeWorld } = await import('../../../lib/graph/scene/scene-three.js');
const { hero } = JSON.parse(fs.readFileSync(new URL('cast.json', import.meta.url)));
const { manifest } = infiltrationRoom({ name:'Steel Serpents', feel:'steel-serpents' }, { refs:{ hero:'coral' }, ...hero.moves });
const e = manifest.entities.find(x=>x.id==='hero');
const { cast, outfit, palette, hair, clips } = hero.mint.spec;
const keys = ['idle','forward','walk','turn','strafe','crouch_idle','crouch_walk','prone_idle','prone_crawl','dodge_roll','vault','mantle','hang','shimmy'];
const source = manifest.figures.hero;
const rig = await heroFigure('hero', {
  hero: { cast, outfit, palette, hair, clips, motion: { sprint: true, rollForward: true, speedVault: true } },
  library: source.library, clips: Object.fromEntries(keys.map(k=>[k,source.clips[k]])),
}, {grade:'play'});
rig.clips = Object.fromEntries(keys.map(k=>[k,rig.clips[source.clips[k]] || rig.clips[k]]));
traversalKeys(rig,e.rule);
Object.assign(e.rule,heroGaitFit(rig,1,e.rule));
e.transform = {pos:[0,0,0],heading:0};
e.body = {type:'figure-rig',figure:'hero'};
for (const key of ['carry','loadout','gunplay','takedown','moveset','aimView','knockout']) delete e.rule[key];
delete e.weapon;
const boxes = [];
function slab(x,y,z,w,d,h,color,climb=false) {
  boxes.push({min:[x-w/2,y-d/2,z],max:[x+w/2,y+d/2,z+h],color,climb});
}
slab(4,0,-0.25,26,20,0.25,'#41545d');
for (const y of [-10,10]) slab(4,y,0,26,0.3,4,'#263b46');
for (const x of [-9,17]) slab(x,0,0,0.3,20,4,'#263b46');
slab(4,0,0,0.5,3.8,0.96,'#966239',true);
slab(9,0,0,3.5,5,1.8,'#3c686d',true);
slab(0,3,0,16,0.45,4,'#365462');
slab(0,-3,0,16,0.45,4,'#365462');
slab(5,-6,0,11,0.4,4,'#325562');
slab(0,-4.55,0,0.45,3,4,'#735343');
slab(3.5,-4.5,2.55,5,3,0.35,'#2b464f');
slab(-4,6,0,0.5,6,4,'#42747b');
for(let i=0;i<7;i++) slab(1+i*0.52,6.3,0,0.52,3,0.24*(i+1),'#536f77');
slab(6,6.3,0,3.4,3,1.68,'#4c6871',true);
for(const y of [-6,-3,0,3,6]) slab(14,y,0,1.4,1.4,1.15,'#92653d',true);

function lab({THREE,scene,renderer,world,turn},boxes) {
  const panel=document.createElement('aside');
  panel.innerHTML=`<style>
  #wrap{width:100vw;height:100dvh}.hint,.moj-readout{display:none}
  aside{position:fixed;inset:0;pointer-events:none;color:#d4ebe7;font:600 13px monospace}
  aside header,aside footer{background:#06131be8;display:flex;align-items:center;gap:8px;padding:12px 2%;pointer-events:auto;flex-wrap:wrap}
  aside header strong{letter-spacing:2px;margin-right:auto}
  aside button{font:inherit;cursor:pointer;background:#18303b;border:1px solid #39616b;color:inherit;padding:8px}
  aside button.on{background:#ffbd65;color:#06131b}
  aside footer{position:absolute;bottom:0;left:0;right:0}aside footer span{margin-left:auto}
  @media(max-width:800px){aside{font-size:11px}aside button{padding:5px}aside footer span{margin:0}}
  </style><header><strong>STEEL SERPENTS　/　CAMERA</strong><button>Original</button><button class="on">Assisted</button><button>Recenter</button></header>
  <footer><button>Vault & climb</button><button>Corner</button><button>Low ceiling</button><button>Stairs</button>
  <span>WASD move · Arrows / mouse look · Esc release · C crouch · B compare · Home center</span></footer>`;
  document.body.append(panel);
  const [old,modern,reset,...places]=panel.querySelectorAll('button');
  const c=world.camera, p=world.byId.hero, config=c.rule.tactical;
  function change(on) {
    if(c.rule.type!=='follow') return;
    c.rule.tactical=on?config:null;
    c.boom=null; c.pivot=null; c.center=null; c.assist=null; c.focusZ=null;
    c.runTime=0; c.quiet=0; c.traverse=0; c.camZ=p.transform.pos[2]; c.camPitch=0;
    old.classList.toggle('on',!on);modern.classList.toggle('on',on);
  }
  old.onclick=()=>change(false);modern.onclick=()=>change(true);
  reset.onclick=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'Home'}));
  const starts=[[0,0,0],[8.8,-5.15,Math.PI/2],[2,-4.5,Math.PI],[-1,6.3,0]];
  places.forEach((button,i)=>button.onclick=()=>{
    if (p.crEye) { c.rule=p.crEye.cam; p.rule=p.crEye.rule; p.crEye=null; }
    const [x,y,h]=starts[i];
    Object.assign(p,{fr:null,frV:null,ledge:null,drive:[0,0],vel:[0,0,0],grounded:true,prone:false,crouched:false,crTilt:0,dodgeT:null,tumble:null});
    p.transform.pos=[x,y,0];p.transform.heading=c.camYaw=h;c.camPitch=0;
    change(!!c.rule.tactical);
    c.transform.pos=[x-4*Math.cos(h),y-4*Math.sin(h),2.7];
  });
  window.addEventListener('keydown',ev=>{
    if(ev.repeat)return;
    if(ev.code==='KeyB')change(!c.rule.tactical);
    if(ev.code==='Home'&&!c.rule.tactical){c.camYaw=p.transform.heading;c.camPitch=0;}
  });
  const arrows=new Set();
  for(const type of ['keydown','keyup'])addEventListener(type,ev=>{
    if(!ev.code.startsWith('Arrow'))return;
    ev.preventDefault();ev.stopImmediatePropagation();
    if(type==='keydown')arrows.add(ev.code);else arrows.delete(ev.code);
  },true);
  addEventListener('blur',()=>arrows.clear());
  let last=performance.now();
  function orbit(now){
    const speed=Math.max(0,Math.min(50,now-last))*0.9;
    last=now;
    turn((arrows.has('ArrowLeft')-arrows.has('ArrowRight'))*speed,
         (arrows.has('ArrowUp')-arrows.has('ArrowDown'))*speed);
    requestAnimationFrame(orbit);
  }
  requestAnimationFrame(orbit);
  function box(x,y,z,w,d,h,color) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),new THREE.MeshBasicMaterial({color}));
    mesh.position.set(x,y,z);scene.add(mesh);
  }
  for(const {min:a,max:b,color,climb} of boxes) {
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,w=b[0]-a[0],d=b[1]-a[1],h=b[2]-a[2];
    box(x,y,a[2]+h/2,w,d,h,color);
    if(h>0.5 || w<0.6)box(x,y,b[2]-0.06,w+0.012,d+0.012,0.085,climb?'#ffbd65':'#81babc');
    if(h>3) {
      box(x,y,1.18,w+0.02,d+0.02,0.09,'#c18b59');
      for(let j=1;j<Math.max(w,d);j+=2)box(w>d?a[0]+j:x,w>d?y:a[1]+j,1.9,w>d?0.035:w+0.03,w>d?d+0.03:0.035,3.8,'#203139');
    }
  }
  for(let i=-8;i<17;i++)box(i,0,0.002,0.018,20,0.004,'#2d424b');
  for(let i=-9;i<10;i++)box(4,i,0.002,26,0.018,0.004,'#2d424b');
  for(let i=-7;i<14;i++)box(i,0,0.008,0.45,0.06,0.008,'#e5cb89');
  function resize(){renderer.setSize(innerWidth,innerHeight)}
  addEventListener('resize',resize);resize();
}
const html=emitThreeWorld({title:'Steel Serpents · Camera room',figures:{hero:rig},entities:[e],colliders:boxes,
  camera:manifest.camera,pilot:'hero',inline:true,walk:true,hud:false,spin:false,bg:'#162631',viewBox:{width:1280,height:720}});
const loop='function __mojLoop(fn) {';
if(!html.includes(loop))throw Error('Missing game loop');
const init=`(${lab.toString()})({THREE,scene,renderer,world:__world,turn:(x,y)=>{__lookDX+=x;__lookDY+=y}},${JSON.stringify(boxes)});`;
fs.writeFileSync(process.argv[2]||'camera.html', html.replace(loop,()=>loop+'\n'+init));
process.exit();
