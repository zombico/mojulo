import {apronSource} from '../rupa/apron.js';
import {withTray} from './tray-viewer.js';
import {worldDefinition,tickClock} from './world-clock.js';
import {beforeGraphics,observeWorld} from './world-attachment.js';
import {createWorld,bindPose,fits} from './participant-world.js';
import {mountMemoryRuntime,mountStride} from '../rupa/material-memory.js';
import {sceneryActors} from '../rupa/actors.js';

// Embedded only for the v1 participant profile. Keep the camera independent.
function controls(world,keys,button,stats,sync,castPlayer){
  castPlayer?.play(false);
  const person=button('',true),door=button('',false),lod=button('',false);
  const hint=document.createElement('span');
  hint.textContent='WASD · Walk';
  person.before(hint);
  const style=document.createElement('style');
  style.textContent='#bar{font:600 12px system-ui;color:#ffcf89;background:#0b1927eb;padding:9px 14px;border-radius:12px;max-width:94vw} #bar button{border:0;background:#23394b;color:#dce6ed;border-radius:6px;padding:7px 10px;font:inherit;margin:2px} #bar button.on,#bar button:hover{background:#ffbd65;color:#152636} #bar span{margin:0 8px} #bar [data-pack]{display:none}';
  document.head.append(style);
  let dirty=false;
  person.onclick=()=>world.switch();
  door.onclick=()=>world.toggle();
  lod.onclick=()=>{world.swap();dirty=true;};
  addEventListener('blur',()=>keys.clear());
  addEventListener('keydown',e=>{
    const action={KeyC:person,Space:door,KeyL:lod}[e.code];
    if(action){e.preventDefault();if(!e.repeat)action.click();}
  });
  return dt=>{
    const changed=world.step(Math.max(dt,0),+keys.has('d')-keys.has('a'),+keys.has('w')-keys.has('s'));
    sync(changed||dirty);
    dirty=false;
    const gate=world.gate;
    person.textContent='C · '+world.pilot;
    door.textContent='Space · '+(gate.blocked?'Occupied':gate.open?'Close':'Open');
    lod.textContent='L · '+(world.proxy?'Figures':'Blocks');
    stats.participants={pilot:world.pilot,gate,proxy:world.proxy,
      bodies:world.people.map(p=>({id:p.id,support:p.support,at:[...p.transform.pos]})),marks:world.marks.slice(-32)};
  };
}

const floor=`
  let extent=steps[0];
  let cursor=steps[1];
  let ground=abs(v.world.z)<0.003 && n.z>0.85;
  let wetFloor=ground && all(v.world.xy>extent.xz) && all(v.world.xy<extent.yw);
  // Use the same world-space frequencies at every scale of the construction.
  // A water contact and a generally damp finish are different conditions.
  var surfaceShift=0.;
  if(detail && (mat.finish.x == -1. || mat.finish.x == -2.)){
    let p=v.world;
    let scale=max(length(gx),length(gy));
    let grain=(fibreNoise(p*119.)-.5)*(1.-smoothstep(.01,.05,scale));
    let chip=fibreNoise(p*22.);
    let lot=fibreNoise(p*1.6);
    let trace=fibreNoise(p*vec3f(15.,15.,.74));
    if(mat.finish.x == -1.){
      let streak=(trace-.5)*(1.-abs(G.z));
      let pores=grain+.54*(chip-.5);
      let film=smoothstep(.34,.76,lot+.22*pores)*max(G.z,0.);
      a*=.67+.28*pores+.29*lot+.28*streak-.22*film;
      n=normalize(n+.068*vec3f(pores,chip-.5,grain));
      surfaceShift=.18*(chip-.5)+.14-.26*film;
    }else{
      let damage=smoothstep(.72,.83,.56*lot+.26*chip+.18*trace+.12*grain);
      a=mix(a*(.83+.26*grain+.25*chip),vec3f(.19,.044,.011),damage);
      surfaceShift=.39*damage;
    }
  }
  if (n.z>.85) {
    let xy=v.world.xy;
    if(wetFloor){
      let wave=sin(xy.x*23.+xy.y*31.+cursor.w*2.)+sin(xy.y*59.-cursor.w*3.);
      a=mix(a,vec3f(.018,.105,.13),.82)+.009*wave;
      n=normalize(n+vec3f(.036*wave,.07*wave,0));
    }
    for(var i=0u;i<u32(cursor.z);i++){
      if(abs(v.world.z-steps[35u+i].x)>.105){continue;}
      let mark=steps[2u+i];
      let d=xy-mark.xy;
      let f=vec2f(cos(mark.z),sin(mark.z));
      let v2=vec2f(dot(d,f),dot(d,vec2f(-f.y,f.x)));
      let toe=length((v2-vec2f(.045,0))/vec2f(.085,.057));
      let heel=length((v2+vec2f(.075,0))/vec2f(.048,.044));
      a*=1.-.86*(1.-smoothstep(.8,1.1,min(toe,heel)))*min(1.,abs(mark.w)*2.);
    }
    if(abs(v.world.z-steps[34].x)<.105){a=mix(a,vec3f(1.,.48,.073),1.-smoothstep(.015,.028,abs(length(xy-cursor.xy)-.48)));}
  }`;

export function withParticipants(viewer,hasTray=false,study=false,meterSource,retain=false){
  function patch(key,value){
    if(!viewer.includes(key))throw Error('Missing participant hook '+key);
    viewer=viewer.replace(key,()=>value);
  }
  function before(k,v){patch(k,v+'\n'+k);}
  function after(k,v){patch(k,k+'\n'+v);}
  const check="if (!navigator.gpu) { say('no WebGPU in this browser'); throw new Error('no WebGPU'); }";
  patch(check,'');
  before("const SBIN = await (await packAsset(BASE + 'scene.bin')).arrayBuffer();",`
const participantClock=(${tickClock})((${createWorld})((${worldDefinition})(SC),${mountMemoryRuntime},${mountStride},${sceneryActors},${fits}${hasTray?","+apronSource():""}),
  QS.has('auditWorld')?r=>window.onWorldTick?.(r):null);
const delayed=${hasTray&&!meterSource?"QS.has('headless')"+(study?" || !QS.has('live')":""):"false"};
if(delayed)await (${beforeGraphics})(participantClock,stats);
${check}`);
  before('const SAMPLES = 4, TARGET =',`
const walkers=(${observeWorld})(participantClock);
const projectPose=(${bindPose})(SC,ROWS);
const blockRows=new Set(SC.participants.flatMap(p=>p.proxyRows));
const figureRows=new Set(SC.participants.flatMap(p=>p.rows));
const traces=new Float32Array(67*4),traceB=buffer(traces,GPUBufferUsage.UNIFORM);
traces.set(SC.participantWorld.pool);
function syncBodies(){
  projectPose(walkers.revision);
  for(const d of DRAWS)if(blockRows.has(d.first)||figureRows.has(d.first))d.hidden=blockRows.has(d.first)!==walkers.proxy;
  device.queue.writeBuffer(instB,0,ROWS);
}
syncBodies();`);
  after('const meshL0 = device.createBindGroupLayout({ entries: [', '{binding:28,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},');
  after('const meshGroup = (uniform, reflection) => device.createBindGroup({ layout: meshL0, entries: [','{binding:28,resource:B(traceB)},');
  after('const finishOf = m => {',`
    if(SURFACES && m.surface?.finish==='aggregate')return -1;
    if(SURFACES && m.surface?.finish==='paintedMetal')return -2;`);
  before('@fragment fn meshF(', '@group(0) @binding(28) var<uniform> steps: array<vec4f,67>;');
  after('  let G = n;',floor);
  before('if (sand && u.fwd.w > 2.5)','rough=clamp(rough+surfaceShift,.045,1.); if(wetFloor){rough=.16;}');
  patch('if(!districtVisible(d))continue;', 'if(d.hidden||!districtVisible(d))continue;');
  after('const keys = new Set();',`
const advanceParticipants=(${controls})(walkers,keys,button,stats,changed=>{
  if(changed){syncBodies();refreshShadows();pointMap?.refresh?.();}
  const at=walkers.people.find(p=>p.id===walkers.pilot).transform.pos;
  const recent=walkers.marks.slice(-32);
  traces.set([at[0],at[1],recent.length,walkers.time],4);
  traces[136]=at[2];
  recent.forEach((m,i)=>{traces[140+i*4]=m.z;traces.set([m.x,m.y,m.heading,m.strength*(1-(walkers.time-m.born)/m.life)],8+i*4);});
  device.queue.writeBuffer(traceB,0,traces);
},castPlayer);`);
  patch('SC.avenue && name===camName','name===camName');
  patch('if(SC.avenue)document.querySelectorAll','document.querySelectorAll');
  before('const c0 = performance.now(), dt = Math.min(0.1, (now - last) / 1000);',
    'const worldSeconds=Math.max(0,(now-last)/1000);');
  patch('if (aisleWalk) {','if (SC.participantWorld) {advanceParticipants(worldSeconds);} else if (aisleWalk) {');
  return hasTray?withTray(viewer,meterSource,retain):viewer;
}
