import {earthField} from './earth-field.js';

const controls={seed:24,moisture:.32,softness:1.1,warmth:.36,slope:.04,cover:.48,stones:.67};
const causes=['fall','rain','wind','retreat','dry','colonize'];

export function readEarth(spec={}) {
  if (!spec || typeof spec!=='object' || Array.isArray(spec)) throw Error('Give matter as an object.');
  for (const k of Object.keys(spec)) if(!Object.hasOwn(controls,k)&&k!=='history')throw Error('Unknown matter setting '+k);
  const cfg={...controls,history:[],...spec};
  for(const k of Object.keys(controls)){
    const [lo,hi]=k==='seed'?[0,2147483647]:k==='softness'?[0,1.6]:k==='slope'?[-.12,.12]:[0,1];
    const v=cfg[k];
    if(!Number.isFinite(v)||v<lo||v>hi||(k==='seed'&&!Number.isInteger(v)))throw Error(k+' must be '+lo+' to '+hi);
  }
  if(!Array.isArray(cfg.history)||cfg.history.length>6||new Set(cfg.history).size!==cfg.history.length||
      cfg.history.some(k=>!causes.includes(k)))throw Error('Use each history once at most from '+causes.join(', '));
  return cfg;
}

export function earthOnLevel(manifest){
  const {earthMatter:m}=manifest;
  if(!m||!Number.isInteger(m.floor)||m.floor<1)throw Error('Choose a floor number from game-map.');
  const {floor,...spec}=m;
  const pilot=manifest.entities?.find(e=>e.pilotable);
  const face=manifest.faces?.filter(f=>f.group==='floor')[floor-1];
  if(!face||face.corners.length!==4||pilot?.rule?.type!=='platform')throw Error('Use a rectangular platform floor and a pilotable runner.');
  const cs=face.corners, axis=i=>[...new Set(cs.map(v=>v[i]))].sort((a,b)=>a-b);
  const xs=axis(0),ys=axis(1),zs=axis(2);
  if(xs.length!==2||ys.length!==2||zs.length!==1||new Set(cs.map(v=>v.join(','))).size!==4||
      cs.some((v,i)=>v[0]!==cs[(i+1)%4][0]&&v[1]!==cs[(i+1)%4][1])||
      Math.min(xs[1]-xs[0],ys[1]-ys[0])<4.2)throw Error('The patch needs a flat 4.2 m square inside the floor.');
  return {conditions:readEarth(spec),pilot:pilot.id,origin:[(xs[0]+xs[1])/2,(ys[0]+ys[1])/2,zs[0]],floor};
}

export function earthCard(){
  return {id:'earth',read:'Generate a 4.2 m local field in metres. Earth holds height and moisture. Digital Sand takes a load. Shrine draws the resulting surface. Change one condition and inspect the same patch.',
    settings:{defaults:controls,seed:'integer 0–2147483647',slope:'rise/run −0.12 to 0.12',softness:'0 hard to 1.6 soft',other:'0 to 1',history:causes,order:'Apply in the order given, once each. Empty history starts untouched.'},
    exercise:{tool:'design_game',args:{rehearse:{study:'matter',matter:{seed:24,history:['fall','colonize']}}}},
    attach:'get_game_vocab with id game-map and a level ref shows how to set /earthMatter on one built platform floor. Re-export the game. Never replace an existing history accidentally.',
    limits:'Illustrative contact heights. No change to course collision, traction or jump rules. Keep conditions with the level. Runtime marks last for the page. No named terrain recipe or external map.'};
}

export function earthReport(cfg){
  const field=earthField(cfg), original=cfg.history.length?earthField({...cfg,history:[]}):field;
  let relief=0,wetter=0,paint=0;
  for(let i=0;i<field.height.length;i++){
    if(Math.abs(field.height[i]-original.height[i])>.001)relief++;
    if(field.wet[i]-original.wet[i]>.01)wetter++;
    if(field.red[i]!==original.red[i]||field.green[i]!==original.green[i]||field.blue[i]!==original.blue[i])paint++;
  }
  const area=n=>+(field.ds*field.ds*n).toFixed(5);
  const before=field.balance();
  const contacts=[-.63,0,.63].map((y,i)=>field.press(i===1?.09:-.09,y,0,1,i===1?1:-1));
  return {conditions:cfg,fieldWidthM:4.2,grid:field.N,pitchMM:field.ds*1000,
    againstEmptyHistory:{changedOver1mmM2:area(relief),wetterOverPoint01M2:area(wetter),colourChangedM2:area(paint)},
    waterUnits:{before,after:field.balance()},independentTestWalk:contacts,units:'Model response in mm and cm². Test contacts are excluded from the opening view.'};
}
