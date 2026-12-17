import {ringSlots} from '../polygonizer/body-relational-resample.js';

// Sections measured in the planted frame, from counter to toe. Units are
// millimetres at the reference size. Each style shares a continuous sole.
const cuts={
  pumps:{extension:19,point:1,heel:4},
  blockHeels:{extension:4,point:0,heel:21},
  platforms:{extension:7,point:.24,heel:24},
  wedges:{extension:10,point:.52,heel:0},
};
const pow=(v,n)=>Math.sign(v)*Math.abs(v)**n;
const ring=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*2*Math.PI/n));
const center=row=>[0,1,2].map(k=>row.reduce((s,p)=>s+p[k],0)/row.length);
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};

function shoe(recipe,id,side,style) {
  const foot='foot'+side,toes='toes'+side,parts=recipe.parts;
  const {pitch,toe}=recipe.rig.stance;
  const tb=recipe.rig.joints['toeBase'+side].at;
  const sole=parts[id+'Sole_'+toes],upper=parts[id+'_'+foot];
  const angle=pitch*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const floor=Math.min(...Object.values(sole.stations[0].points).map(p=>p[2]))+toe;
  const bare=parts[toes].stations.flatMap(st=>Object.values(st.points));
  const scale=(recipe.rig.joints['toeTip'+side].at[1]-tb[1])/75.2;
  const width=(Math.max(...bare.map(p=>p[0]))-Math.min(...bare.map(p=>p[0])))/85;
  const sign=side==='R'?1:-1;
  // Invert the rig's planted foot rotation once. All shoe components
  // share the rigid shank of the shoe, including during swing.
  function bind([x,y,z]) {
    const a=y*scale,b=floor+z*scale-tb[2]-toe;
    return [tb[0]+x*width,tb[1]+c*a-s*b,tb[2]+s*a+c*b].map(v=>Math.round(v*1e6)/1e6);
  }
  const out={};
  function loft(suffix,group,rows) {
    const slots=ringSlots(rows[0].length);
    const stations=rows.map((r,i)=>({id:'stHeel'+i,u:i/(rows.length-1),points:Object.fromEntries(slots.map((k,j)=>[k,bind(r[j])]))}));
    out[id+suffix+'_'+foot]={group,layer:1,closure:'closed',slots,stations,
      caps:{back:bind(center(rows[0])),tip:bind(center(rows.at(-1)))},bind:{bone:foot,blend:{}}};
  }
  const base=toe/scale,run=128*c+39*s,seat=base+128*s;
  const {point,extension,heel}=style;
  // Distance, half breadth, upper height and medial offset.
  const rows=[
    [-run-4,6,38],[-run-1,18,53],[-run+6,27,61],[-run+15,33,60],
    [-run+26,36,55],[-run+37,37,43],[-run+48,38,32],
    [-60,38,24],[-48,39,23],[-36,41,23],[-24,44,24],[-12,46,28],
    [0,47,36],[10,47,45],[20,46,46],[30,45,44],[42,44,40,2],
    [55,42-point*2,36,4],[68,38-point*4,32,6],[78+extension*.3,32-point*6,28,8],
    [85+extension*.6,24-point*7,23,9],[89+extension*.87,14-point*5,18,10],
    [91+extension,4,13,10]
  ].map(([y,w,h,x=0])=>{
    const arch=smooth((-y-4)/(run-38)),spring=6*smooth((y-52)/(40+extension));
    // Ease the waist away from the plantar surface at high pitches.
    const z=base+(seat-base)*arch+spring-9*smooth((pitch-26)/11)*Math.sin(Math.PI*arch);
    return {y,w,h,x:-sign*x,z,low:heel?Math.max(spring,z-5-(base-5)*(1-arch)**3):spring};
  });
  const band=(r,lo,hi,extra)=>ring(20,a=>[
    r.x+(r.w+extra)*pow(Math.sin(a),.24),r.y,lo+(hi-lo)*(.5+.5*pow(Math.cos(a),.36))]);
  loft('Sole',sole.group,rows.map(r=>band(r,r.low,r.z+1,1.3)));
  loft('',upper.group,rows.map(r=>ring(32,a=>{
    const q=Math.cos(a);
    return [r.x+r.w*pow(Math.sin(a),.68)*(1-.07*Math.max(q,0)),r.y,
      r.z-1+r.h*(.28+(q>0?.72:.28)*pow(q,q>0?.88:.44))];
  })));
  // A separate wear layer under the foam platform and wedge.
  if(id==='platforms'||id==='wedges') {
    const tread=heel?rows.filter(r=>r.y>=-24):rows;
    loft('Tread',upper.group,tread.map(r=>band(r,r.low-.05,r.low+3,1.7)));
  }
  if(heel) {
    const axis=-run+27;
    const sections=heel<10?[[0,heel,5],[4,heel,5],[seat*.55,5,6],[seat*.78,9,9],[seat-7,19,17],[seat-3,30,24]]:
      [[0,heel,19],[4,heel,19],[seat-8,heel+4,22],[seat-3,30,24]];
    const heelRing=([z,w,d])=>ring(24,a=>[
      w*pow(Math.cos(a),heel<10?1:.42),axis+d*pow(Math.sin(a),heel<10?1:.42),z]);
    loft('Heel',parts[id+'Heel_'+foot].group,sections.map(heelRing));
    if(heel>10) {
      loft('Toplift',sole.group,[[0,heel+.25,19.25],[4,heel+.55,19.55]].map(heelRing));
      if(id==='blockHeels') loft('Trim','Brass',[[4,heel+.6,19.6],[6,heel+.8,19.8]].map(heelRing));
    }
  }
  // A closed toe box holds the toes at the shoe's pitch even when the
  // airborne rig points its toe bone. Preserve their topology and ids.
  const map=points=>Object.fromEntries(Object.entries(points).map(([k,[x,y,z]])=>{
    const u=(y-tb[1])/scale;
    return [k,bind([.83*(x-tb[0])/width,.92*u,base+18+.74*((z-floor)/scale-18)])];
  }));
  out[toes]={...parts[toes],stations:parts[toes].stations.map(st=>({...st,points:map(st.points)})),
    caps:map(parts[toes].caps),bind:{bone:foot,blend:{}}};
  return out;
}

export function fitHighHeels(recipe,id) {
  if(!Object.hasOwn(cuts,id)||!recipe.rig?.stance) return recipe;
  const style=cuts[id];
  for(const side of ['R','L']) {
    if(!recipe.parts[id+'Sole_toes'+side]||!recipe.parts[id+'_foot'+side]||
       (style.heel&&!recipe.parts[id+'Heel_foot'+side])) return recipe;
  }
  const parts={...recipe.parts},dials={...recipe.dials};
  for(const name of Object.keys(parts)) if(name.startsWith(id)&&/_(foot|toes)[RL]$/.test(name)) delete parts[name];
  for(const side of ['R','L']) {
    Object.assign(parts,shoe(recipe,id,side,style));
    parts['foot'+side]={...parts['foot'+side],group:'Skin'};
  }
  for(const [key,dial] of Object.entries(dials)) {
    if(!dial.parts?.includes(id+'_footR')) continue;
    const blend={...dial.blend};
    const names=dial.parts.filter(n=>parts[n]);
    for(const [name,part] of Object.entries(parts)) if(name.startsWith(id)&&/_foot[RL]$/.test(name)) {
      if(!names.includes(name)) names.push(name);
      for(const st of part.stations) blend[st.id]=1;
    }
    dials[key]={...dial,blend,parts:names};
  }
  const palette=id==='blockHeels'?{Brass:'#c69858',...recipe.palette}:recipe.palette;
  return {...recipe,parts,dials,palette};
}
