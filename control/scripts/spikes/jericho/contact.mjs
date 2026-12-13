// node scripts/spikes/jericho/contact.mjs [contact.html]
import fs from 'node:fs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
process.env.SQLITE_PATH ??= ':memory:';
const { infiltrationRoom } = await import('../../../lib/graph/gameworld/infiltration-room.js');
const { heroFigure } = await import('../../../lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await import('../../../lib/graph/scene/scene-three.js');
const { hero, garrison } = JSON.parse(fs.readFileSync(new URL('cast.json', import.meta.url)));
const { manifest } = infiltrationRoom({ name:'Steel Serpents', feel:'steel-serpents' }, { refs:{ hero:'coral' }, ...hero.moves });
const e = manifest.entities.find(x=>x.id==='hero');
const { cast, outfit, palette, hair, clips } = hero.mint.spec;
const g=manifest.entities.find(x=>x.rule.type==='ai');
const moves=Object.values(e.rule.moveset.moves);
const figures={};
for(const [actor,spec] of [[e,{cast,outfit,palette,hair,clips,motion:{sprint:true}}],[g,{cast:'male',...garrison.sentry.mint.spec}]]) {
  const name=actor.body.figure;
  const {library,clips:states}=manifest.figures[name];
  const rig=await heroFigure(name,{hero:spec,library,clips:Object.fromEntries(Object.entries(states).filter(([k])=>['idle','forward','walk','turn','strafe','crouch_idle','crouch_walk'].includes(k)))},
    {grade:'play',...(actor===e?{pilot:true,swings:{body:true,moves,readies:[{clip:e.rule.moveset.ready||'mv_ready',strike:'jab'}]}}:{})});
  for(const [k,v] of Object.entries(states)) if(rig.clips[v])rig.clips[k]=rig.clips[v];
  figures[name]=rig;
}
for(const k of ['gunplay','carry','knife','loadout','aimView','freeRun','ledge']) delete e.rule[k];
delete e.weapon;
e.rule.strikeFx={scale:0.065};
e.rule.strike='melee';
delete g.weapon;
g.rule={type:'ai',speed:0,eye:0,turnRate:0};
g.body.hpBar=null;
e.transform={pos:[0,0,0],heading:0};
g.transform={pos:[0.97,0,0],heading:Math.PI};
function studio({THREE,scene,camera,renderer,world,step}) {
  const panel=document.createElement('aside');
  panel.innerHTML=`<style>
  #wrap{width:100vw;height:100dvh}.hint,.moj-readout,.moj-c-ehp,.moj-c-hp{display:none!important}
  aside{position:fixed;inset:0;color:#e3f7f4;pointer-events:none;font:600 13px monospace}
  header,footer{position:absolute;left:0;right:0;display:flex;align-items:center;gap:7px;flex-wrap:wrap;background:#09181def;padding:13px 2%;pointer-events:auto}
  header{top:0}footer{bottom:0}strong{letter-spacing:2px;margin-right:auto}
  button{font:inherit;color:inherit;cursor:pointer;border:1px solid #44646a;background:#132a32;padding:9px}
  button:hover{border-color:white}button.on{background:#ffbf71;color:#081925}
  output{color:#98e4de;margin-left:auto}
  @media(max-width:780px){aside{font-size:11px}button{padding:6px}strong{width:100%}}
  </style><header><strong>STEEL SERPENTS　/　CONTACT</strong><button>Original</button><button>Revised</button><button>Side view</button><button>½ speed</button><button>Pause</button></header>
  <footer><button>One–two–hook</button><button>Takedown</button><button>Manual</button><button>Replay</button><output></output></footer>`;
  document.body.append(panel);
  const [old,fresh,view,slow,pause,fists,pair,manual,replay]=panel.querySelectorAll('button');
  const label=panel.querySelector('output'),p=world.byId.hero,g=world.entities.find(b=>b.rule.type==='ai');
  g.held=true; // Keep the rehearsal partner on his mark between inputs.
  const base=[p,g].map(b=>structuredClone(b));
  let after=true, rear=false, live=false, follow=false, half=false, stop=false, frame=0, carry=0;
  const pending=new Set();
  function reset(){
    for(const [i,b] of [p,g].entries()){
      for(const k of Object.keys(b))delete b[k];
      Object.assign(b,structuredClone(base[i]));
    }
    if(!after){p.rule.takedown={clip:'mv_fist_hook_still'};p.rule.fistActing=false;}
    g.transform={pos:[rear?1.15:0.97,0,0],heading:rear?0:Math.PI};
    frame=0;pending.clear();stop=false;
    for(const [el,on] of [[old,!after],[fresh,after],[fists,!rear],[pair,rear],[manual,live]])el.classList.toggle('on',on);
    pause.textContent='Pause';
  }
  old.onclick=()=>{after=false;reset()};fresh.onclick=()=>{after=true;reset()};
  fists.onclick=()=>{rear=false;reset()};pair.onclick=()=>{rear=true;reset()};
  manual.onclick=()=>{live=!live;reset()};replay.onclick=reset;
  slow.onclick=()=>{half=!half;slow.classList.toggle('on',half)};
  pause.onclick=()=>{stop=!stop;pause.textContent=stop?'Resume':'Pause'};
  view.onclick=()=>{follow=!follow;view.textContent=follow?'Follow view':'Side view'};
  addEventListener('keydown',ev=>{
    if(ev.repeat)return;
    if(ev.code==='KeyR')reset();
    if(ev.code==='KeyB')(after?old:fresh).click();
    if(live)pending.add(ev.code);
  });
  function slab(x,y,z,w,d,h,color){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),new THREE.MeshBasicMaterial({color}));
    m.position.set(x,y,z);scene.add(m);
  }
  slab(0,0,-.055,24,24,.1,0x344953);
  slab(0,3,2,24,.2,4,0x203540);
  for(let i=-10;i<=10;i++){
    slab(i,0,-.002,.012,24,.002,0x49636a);slab(0,i,-.002,24,.012,.002,0x49636a);
    slab(i,2.89,2,.023,.025,4,0x122a36);
    slab(i,2.87,1.2,.97,.02,.035,0x8f6c48);
  }
  for(let i=-6;i<8;i++)slab(i*.38,-.55,0,.22,.04,.002,0xeab16b);
  const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};
  addEventListener('resize',resize);resize();reset();
  return dt=>{
    if(!stop)carry+=Math.min(dt,.1)*(half ? 0.5 : 1);
    while(carry>=1/60){
      carry-=1/60;
      if(!live && frame>=165)reset();
      step(1/60,live?{fire:pending.has('KeyJ'),heavy:pending.has('KeyK'),act:pending.has('KeyE')}:
        {fire:!rear&&[20,35,53].includes(frame),act:rear&&frame===20});
      pending.clear();frame++;
    }
    if(!follow){
      const dist=Math.max(4.25,5.1/camera.aspect);
      camera.position.set(.6-dist*.31,-dist,1.32);
      camera.lookAt(.62,0,.94);
    }
    label.textContent=live?'J punch · K heavy · E takedown · R reset':
      g.ko?'KNOCKOUT':p.td?'TAKEDOWN':p.mvMove?.toUpperCase()||'READY';
  };
}
for(const f of Object.values(figures)) if(f.parts.some(p=>p?.wgt && p.jnt)) f.skinParts=true;
const html=emitThreeWorld({title:'Steel Serpents · Contact',figures,entities:[e,g],camera:{...manifest.camera,mouseLook:false},
  pilot:'hero',inline:true,walk:true,hud:false,spin:false,bg:'#162631',viewBox:{width:1280,height:720}});
const loop='function __mojLoop(fn) {';
if(!html.includes(loop))throw Error('Missing game loop');
const init=`__KO.hint.remove();stepControllable=(${studio.toString()})({THREE,scene,camera,renderer,world:__world,step:stepControllable});`;
fs.writeFileSync(process.argv[2]||'contact.html', html.replace(loop,()=>loop+'\n'+init));
process.exit();
