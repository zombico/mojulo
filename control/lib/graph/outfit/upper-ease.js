import {envelope} from './fabric-ease.js';
import {wrapCm} from './hip-tape.js';

const smooth=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u)};
const round=x=>Math.round(x*10)/10;

// Only independent sleeves with a plain trunk. A separate fitting pass
// owns the tank, dress and jacket joins.
export function upperRoute({top,outer,waistcoat,dress}) {
  if(!top) return 'no top';
  if(outer || waistcoat) return 'layered';
  if(dress) return 'dress';
  if(!['long','short','threeQuarter'].includes(top.sleeve)) return 'special armhole';
  if(!['knit','woven'].includes(top.family) || top.fit==='loose' || top.cuff==='rolled') return 'special cut';
  return 'candidate';
}

export function upperTarget(top,fit,key,body) {
  const knit=top.family==='knit'||top.cloth==='jersey';
  const skin=top.fit==='skin';
  const base=skin?2.5:(knit?3:5)+(top.fit==='fitted'?-1:0);
  const cm=base+fit*(skin?2:7)+(key==='waist'&&!skin?2:0);
  return round(cm*Math.sqrt(body/100)*(key==='arm' ? .95 : 1));
}

function length(points) {
  let m=0,prev=points.at(-1);
  for(const p of points) {
    m+=Math.hypot(...p.map((x,k)=>x-prev[k]));
    prev=p;
  }
  return round(100*m);
}

// Measure the sleeve against the matching deltoid ring. Short hems
// turn back into the sleeve, so move that lip with the finished edge.
function fitArm(mesh,vertices,parts,join,ids,top,fit) {
  const arm='upperArm'+join.side, sleeve=join.name;
  const a=parts[arm],s=parts[sleeve],start=parts.torso.sockets[join.side].bottom;
  const short=sleeve.includes('_upperArm');
  const row=short?s.stations.length-2:a.stations.findIndex(r=>r.id==='st1')+2;
  if(!Number.isInteger(start) || row<=start || row>=a.stations.length || !s.stations[row] || s.slots.length!==a.slots.length) return;
  const ring=(name,r)=>parts[name].slots.map(slot=>ids.get(name+'/'+parts[name].stations[r].id+'.'+slot));
  const last=short?row:Math.min(a.stations.length-1,row+4,s.stations.length-1);
  const lip=short?ring(sleeve,row+1):null;
  if(lip?.some(i=>i==null)) return;
  for(let r=start+1;r<=last;r++) if([...ring(arm,r),...ring(sleeve,r)].some(i=>i==null)) return;
  const ref=ring(arm,row),edge=ring(sleeve,row);

  const body=length(ref.map(i=>vertices[i])), before=round(length(edge.map(i=>vertices[i]))-body);
  const target=upperTarget(top,fit,'arm',body);
  const amount=Math.max(-.006,Math.min(.005,(target-before)/(200*Math.PI)));
  for(let r=start+1;r<=last;r++) {
    const w=r<=row?smooth((r-start)/(row-start)):smooth((last-r)/(last-row));
    const cloth=ring(sleeve,r),skin=ring(arm,r);
    const center=[0,1,2].map(k=>skin.reduce((sum,i)=>sum+vertices[i][k],0)/skin.length);
    cloth.forEach((i,j)=>{
      const p=vertices[i],q=vertices[skin[j]],dir=q.map((x,k)=>x-center[k]);
      const len=Math.hypot(...dir);
      if(!len) return;
      const gap=dir.reduce((sum,x,k)=>sum+x*(p[k]-q[k]),0)/len;
      const shift=Math.max(amount,Math.min(0,.003-gap))*w;
      const move=v=>v.map((x,k)=>x+shift*dir[k]/len);
      vertices[i]=move(p);
      if(lip && r===row) vertices[lip[j]]=move(vertices[lip[j]]);
    });
  }
  return {body,before,target,ease:round(length(edge.map(i=>vertices[i]))-body)};
}

export function fitUpper(mesh,source,recipe,profile,tape) {
  if(!tape || mesh.upperEase || upperRoute(profile.language)!=='candidate' || !Number.isFinite(profile.value)) return mesh;
  const {parts,rig}=recipe,{top}=profile.language;
  const joins=mesh.sleeveJoins?.filter(j=>['top_body','top_torso','skinTop_torso'].includes(j.trunk));
  if(joins?.length!==2 || joins[0].trunk!==joins[1].trunk || joins[0].side===joins[1].side) return mesh;
  const trunk=joins[0].trunk, includes=part=>part===trunk;
  const neck=rig.joints.neckHub.at[2],chest=neck-tape.drop.bust/100, waist=neck-tape.drop.waist/100;
  const span=chest-waist;
  if(!(span>.025)) return mesh;
  const upperEase={};
  for(const [key,z] of [['bust',chest],['waist',waist]]) {
    const cloth=wrapCm(mesh,z,includes);
    if(cloth==null) continue;
    const body=tape.girth[key];
    upperEase[key]={body,before:round(cloth-body),target:upperTarget(top,profile.value,key,body)};
  }
  const amount=m=>m?Math.max(-.016,Math.min(.009,(m.target-m.before)/(200*Math.PI))):0;
  const low=amount(upperEase.waist),high=amount(upperEase.bust);
  const gap=envelope(source,waist-span*.75,span*2.5/24,/^(torso|pelvis|bust[RL]|pectoral[RL])$/);
  const shoulder=rig.joints.shoulderR.at[2];
  // Avoid pulling an untucked hem through a buckle or waistband.
  let belt=-Infinity;
  if(!profile.language.tuck) mesh.provenance.forEach(({part},i)=>{
    if(/^belt|^(skinBottom|bottom)_pelvis$/.test(part)) belt=Math.max(belt,mesh.vertices[i][2]);
  });
  const vertices=mesh.vertices.map((p,i)=>{
    if(!includes(mesh.provenance[i].part)) return p;
    const [x,y,z]=p,d=Math.hypot(x,y),u=(z-waist)/span;
    const w=smooth((u+.64)/.64)*smooth((shoulder-z)/Math.max(.025,shoulder-chest))
      *smooth((z-belt-.009)/.05);
    if(!d || !w || z>=shoulder) return p;
    const change=low+(high-low)*smooth(u);
    const placket=top.family==='woven' && y>0?smooth(Math.abs(x)/.055):1;
    const offset=Math.max(change,Math.min(0,.004-gap(p)))*w*placket;
    return [x+x*offset/d,y+y*offset/d,z];
  });
  const ids=new Map(mesh.pointIds.map((s,i)=>[s,i]));
  for(const join of joins) {
    const measure=fitArm(mesh,vertices,parts,join,ids,top,profile.value);
    if(measure) upperEase['arm'+join.side]=measure;
  }
  for(const [key,z] of [['bust',chest],['waist',waist]]) {
    const m=upperEase[key];
    if(m) m.ease=round(wrapCm({...mesh,vertices},z,includes)-m.body);
  }
  if(!upperEase.armL || !upperEase.armR || !upperEase.bust) return mesh;
  return {...mesh,vertices,upperEase};
}
