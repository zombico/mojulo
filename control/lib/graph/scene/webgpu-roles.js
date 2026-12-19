import {depiction,ensemble,roles} from './depiction.js';
import {roleWGSL} from './depiction-wgsl.js';

// Bind once, before the viewer is written. Reject ambiguous ownership rather
// than letting a shared material silently change someone else's treatment.
export function roleBindings(scene,props){
  if(!Array.isArray(props)||!props.every(p=>typeof p==="string"))throw Error("Expected prop group names");
  const rows=new Set(scene.participants.flatMap(p=>p.rows.concat(p.proxyRows)));
  const pending=new Set(props);
  const slots=scene.materials.map(()=>null);
  for(const draw of scene.draws){
    const index=scene.meshes[draw.mesh].material;
    const name=scene.materials[index].name;
    const prop=props.includes(name);
    pending.delete(name);
    for(let i=0;i<draw.count;i++){
      const actor=rows.has(draw.first+i);
      const role=actor?'cast':prop?'props':'room';
      if((actor&&prop)||(slots[index]&&slots[index]!==role))throw Error('Mixed role for '+name);
      slots[index]=role;
    }
  }
  if(pending.size)throw Error('Missing props '+[...pending].join(', '));
  return slots.map(role=>roles.indexOf(role??'room'));
}

const options=['continuous','animation','pigment','sculpt'];
export function directions(initial=ensemble){
  const weights=depiction(initial);
  const choices=Object.fromEntries(options.map(id=>[id,depiction(id)]));
  const selected={};
  for(const r of roles){
    const id=typeof initial==='string'?initial:initial[r]??initial.all??'continuous';
    if(!options.includes(id))throw Error('Unsupported role treatment for '+r);
    selected[r]=id;
  }
  return {roles,choices,selected,weights};
}

function controls(config,apply,hud){
  const {roles,choices,selected}=config;
  const bar=document.createElement('section');
  bar.id='depiction';
  const style=document.createElement('style');
  style.textContent=`
  #depiction{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:5;background:#101e2bf5;color:#dae9ee;border:1px solid #ffffff29;border-radius:13px;padding:10px;display:flex;align-items:end;flex-wrap:wrap;justify-content:center;gap:7px;width:max-content;max-width:94vw;font:600 13px system-ui;box-shadow:0 4px 22px #0005}
  #depiction label{font:600 10px system-ui;letter-spacing:1.4px;text-transform:uppercase;color:#aed5db}
  #depiction select,#depiction button{display:block;background:#25394a;border:none;border-radius:6px;color:white;font:600 13px system-ui;padding:6px;height:33px;margin-top:3px;cursor:pointer}
  #depiction button:first-of-type{background:#ffbf71;color:#18232d}
  #depiction output{flex-basis:100%;text-align:center;color:#b9d1da;font:12px monospace}
  #tray{bottom:122px;z-index:4}#tray[hidden]{display:none!important}
  #bar{overflow:auto!important;white-space:nowrap;box-sizing:border-box;max-width:96vw!important}
  @media(max-width:760px){#tray{bottom:164px}#depiction{gap:4px;padding:6px}#depiction select,#depiction button,#bar button{font-size:11px!important;padding:3px!important}#depiction output{font-size:10px}}
  `;
  document.head.append(style);
  const inputs={};
  function update(){
    const plan=Object.fromEntries(roles.map(r=>[r,inputs[r].value]));
    apply(plan,roles.flatMap(r=>choices[plan[r]][r]));
  }
  for(const r of roles){
    const label=document.createElement('label');
    label.textContent=r;
    const input=inputs[r]=document.createElement('select');
    input.name=r;
    for(const id of Object.keys(choices))input.add(new Option(id==='continuous'?'Challenger':id[0].toUpperCase()+id.slice(1),id));
    input.onchange=update;
    input.onkeydown=e=>e.stopPropagation();
    label.append(input);bar.append(label);
  }
  function set(plan){
    for(const r of roles)inputs[r].value=plan?.[r]??'continuous';
    update();
  }
  function button(name,action){
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>{action(b);b.blur();};bar.append(b);
  }
  button('Ensemble',()=>set(selected));
  button('Reset',()=>set());
  const tray=document.getElementById('tray');
  tray.hidden=true;
  button('World ▴',b=>{tray.hidden=!tray.hidden;b.textContent=tray.hidden?'World ▴':'World ▾';});
  const status=document.createElement('output');
  bar.append(status);
  if(hud)document.body.append(bar);
  set(selected);
  return (tick,report,count,paused)=>{
    const s=(paused?'Held':'Live')+' · tick '+tick+' · '+(report.downstream*1000).toFixed(1)+' L across · '+count+' prints';
    if(status.textContent!==s)status.textContent=s;
  };
}

// The scene shader uses Z up. Preserve the shared treatment math and supply
// the local equivalents of its light inputs and plane uniforms.
const mesh=roleWGSL.replace('treatment.planes[role]','u.planes[role]')
  .replaceAll('u.source.xyz','u.sun.xyz').replaceAll('u.key.rgb','u.sunCol.rgb')
  .replaceAll('u.ambient.rgb','u.amb.rgb').replace('let up=.5+.5*n.y','let up=.5+.5*n.z');

export function roleViewer(scene,{props,initial}){
  const slots=roleBindings(scene,props);
  const config=directions(initial);
  return viewer=>{
    function patch(key,value){
      if(!viewer.includes(key))throw Error('Missing role hook '+key);
      viewer=viewer.replace(key,()=>value);
    }
    // Append four vec4s after optional fields, including in the mirror copy.
    patch('};\nstruct Inst {','  planes:array<vec4f,4>,\n};\nstruct Inst {');
    patch('(cycle?16:0)), Uf','(cycle?16:0)+64), Uf');
    patch('cuts: array<vec4f,16>', 'cuts: array<vec4f,16>, plane:vec4f');
    // Lamp dust must hold with the world even while the camera moves.
    patch("Uf[89] = inspection && QS.has('still') ? inspection.time : now / 1000;",'Uf[89] = stats.worldTick / 60;');
    patch('const MATS = await Promise.all(SC.materials.map(async (m) => {',
      'const roleSlots='+JSON.stringify(slots)+';\nconst MATS = await Promise.all(SC.materials.map(async (m,index) => {');
    patch('...cuts, ...(PLANKS','...cuts, roleSlots[index],0,0,0, ...(PLANKS');
    patch('const advanceParticipants=',`
const describeFrame=(${controls})(${JSON.stringify(config)},(plan,weights)=>{
  Uf.set(weights,Uf.length-16);
  stats.depiction={plan,weights};
},QS.get('hud')!=='0');
const advanceParticipants=`);
    patch('@fragment fn meshF(',mesh+'\n@fragment fn meshF(');
    patch('return vec4f(shown(hazed(u, litColour, v.world))',`
    let directed=depict(litColour,a,n,eyeDir,sh,rough,metal,mat.emission.rgb,v.restMark,G,footprint,i32(mat.plane.x));
    let outline=smoothstep(.68,.85,1.-abs(dot(n,eyeDir)));
    litColour=directed.rgb*(1.-.82*directed.a*outline);
    return vec4f(shown(hazed(u, litColour, v.world))`);
    // Only the visible background. skyAt is also sampled for lighting.
    patch('  return shown(c);',`
  let w=u.planes[3];
  let band=smoothstep(.08,.10,d.z);
  let poster=mix(vec3f(.88,.46,.20),vec3f(.09,.30,.58),band);
  let wash=mix(vec3f(.72,.34,.14),vec3f(.15,.29,.58),smoothstep(-.06,.34,d.z+.04*fibreNoise(d*16.)));
  let chalk=vec3f(.64,.63,.58)*(.9-.45*d.z);
  return shown(c*(1.-dot(w.xyz,vec3f(1)))+w.x*poster+w.y*wash+w.z*chalk);`);
    return viewer;
  };
}
