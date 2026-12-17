import {fitWardrobe,wardrobeOf} from './wardrobe.js';
import {fabricFrame} from './fabric.js';
import {bakeLower} from './vajra-lower.js';
import {bakeUpper} from './vajra-upper.js';
import {shoulderRhythm} from '../polygonizer/shoulder-rhythm.js';
import {fitEquipment} from './equipment.js';
import {createPerformance} from './performance.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {metalRgb} from '../materials/metal-surface.js';
import {hull,materials,silhouette} from './field.js';

const id=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,48}$/i.test(x)&&!(x in Object.prototype);
const xyz=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=5000);
const hash=(...data)=>data.reduce((h,v)=>h.update(v),createHash('sha256')).digest('hex');
// v1 named the Warden parts directly. Translate only at the compatibility boundary.
const legacyRoles={"belt": "pelvis", "cloth": "drape", "chest": "torso", "skull": "head", "jaw": "jaw", "shoulder": "shoulder", "arm": "upperArm", "bracer": "forearm", "hand": "hand", "thigh": "thigh", "knee": "knee", "shin": "shin", "boot": "foot"};
const roles=new Set(Object.values(legacyRoles));
export function motionRig(plan){
  if(plan.motion==='warden')return {motion:'biped',origin:[0,974,0],rig:plan.rig.map(n=>({
    ...n,role:legacyRoles[n.part],...(n.part==='boot'?{sole:79}:{})
  }))};
  return {motion:plan.motion??'still',origin:plan.origin??[0,0,0],rig:plan.rig};
}

export function validateAssembly(plan){
  const {parts,rig}=plan;
  if(plan.version!==1||!parts||!Array.isArray(rig)||!rig.length||rig.length>156||rig.filter(n=>!n.digit).length>96||rig.filter(n=>n.digit).length>60)throw Error('Use 1–96 mounts plus up to 60 finger segments');
  const seen=new Set();
  for(const node of rig){
    if(!id(node.id)||seen.has(node.id)||!id(node.part)||!Object.hasOwn(parts,node.part))throw Error('Invalid or duplicate mount '+node.id);
    if(node.parentId!=null&&!seen.has(node.parentId))throw Error('Place parents before children');
    if(![node.at,node.offset,node.apart,node.rotate??[0,0,0]].every(xyz)||![-1,0,1].includes(node.s))throw Error('Invalid transform on '+node.id);
    if(node.role!==undefined&&!roles.has(node.role))throw Error('Unknown biped role on '+node.id);
    if(node.layer!==undefined&&![0,1,2].includes(node.layer))throw Error("Unknown armor layer");
    if(node.coveredAt!==undefined&&(![1,2].includes(node.coveredAt)||node.coveredAt<=(node.layer??0)))throw Error("Invalid coverage layer");
    if(node.digit!==undefined){
      const d=node.digit;
      if(!d||![0,1,2,3,4].includes(d.index)||![0,1,2].includes(d.link)||!(d.weight>0&&d.weight<=2)||!Number.isFinite(d.weight))throw Error('Invalid finger joint');
    }
    if(node.plant!==undefined&&typeof node.plant!=='boolean')throw Error('Invalid sole alignment');
    if(node.sole!==undefined&&(!Number.isFinite(node.sole)||node.sole<0||node.sole>1950))throw Error('Invalid sole offset');
    if(node.contactSpheres!==undefined&&(!Array.isArray(node.contactSpheres)||node.contactSpheres.length>16||
       !node.contactSpheres.every(s=>Array.isArray(s)&&s.length===2&&s.every(Number.isFinite)&&s[1]>0)))
      throw Error('Invalid contact spheres on '+node.id);
    seen.add(node.id);
  }
  const weapons=rig.filter(n=>n.drag!==undefined);
  if(weapons.length){
    const haft=weapons[0],d=haft.drag;
    if(weapons.length!==1||!d||!xyz(d.eye)||!Number.isInteger(d.links)||d.links<2||d.links>64||
       !Number.isInteger(d.sparks)||d.sparks<0||d.sparks>32||!Number.isFinite(d.radius)||d.radius<=0||d.radius>500||
       !Number.isFinite(d.slack)||d.slack<1||d.slack>2)throw Error('Invalid dragged weapon');
    const start=rig.indexOf(haft)+1;
    for(let i=0;i<=d.links+d.sparks;i++)if(rig[start+i]?.parentId!==haft.id)throw Error('Mount links, weight and sparks directly after the haft');
  }
  if(plan.motion!==undefined&&!['still','warden','biped'].includes(plan.motion))throw Error('Unknown motion');
  if(plan.origin!==undefined&&!xyz(plan.origin))throw Error('Invalid rig origin');
  if(plan.motion==='biped'&&!rig.some(n=>n.role))throw Error('Assign biped roles to moving mounts');
  if(plan.center&&!xyz(plan.center))throw Error('Invalid center');
  if(plan.height!==undefined&&(!Number.isFinite(plan.height)||plan.height<10||plan.height>4500))throw Error('Invalid framing height');
}

// The caller owns the source files and cache. Inputs are RGBA crops or a
// previously approved 16-byte block. Cache keys cover only this block.
export async function assemble(plan,{image,block,cache=new Map()}){
  validateAssembly(plan);
  const assets={},report={};
  let grains=0;
  for(const {part} of plan.rig){
    if(!assets[part]){
      const {stages,...p}=plan.parts[part];
      let bytes,scores,key,hit=false;
      if(p.block){
        bytes=await block(p.block);
        key=hash(bytes);
        if(!bytes.length||bytes.length%16)throw Error('Invalid packed block '+part);
        for(let i=0;i<bytes.length;i+=16)if(bytes[i+10]>=materials.length||!bytes[i+9])throw Error('Invalid packed material or radius');
      }else{
        const step=p.spacing??plan.spacing??5;
        // Hash the actual pixels and the parameters used to turn them into grains.
        // A prompt edit or repacking the same cells must not invalidate every part.
        const views={},inputs=['hull-v6',JSON.stringify([p.size,step,p.material,!!p.gilded,p.rearTone,p.roundLobes,p.ember])];
        for(const name of ['front','side','back']){
          if(!p[name])continue;
          const raw=await image(p[name]);
          inputs.push(JSON.stringify([name,raw.width,raw.height,p[name].key??p.key??"alpha",!!p[name].flip]),raw.data);
          views[name]=raw;
        }
        if(!views.front)throw Error('Missing front view of '+part);
        key=hash(...inputs);
        let result=await cache.get(key);
        hit=!!result;
        if(!result){
          for(const name in views)views[name]=silhouette(views[name],p[name].key??p.key,p[name].flip);
          result=hull(p,views,step);
          await cache.set(key,result);
        }
        ({bytes,scores}=result);
        // Optional emissive ellipses on the front surface, in normalized image space.
        if(p.lights?.length){
          bytes=Buffer.from(bytes);
          for(let i=0;i<bytes.length;i+=16){
            if(bytes.readInt8(i+14)<=0||bytes.readInt16LE(i+4)<=0)continue;
            const u=.5+bytes.readInt16LE(i)/(32*p.size[0]),v=.5-bytes.readInt16LE(i+2)/(32*p.size[1]);
            if(p.lights.some(([x,y,w,h])=>((u-x)/w)**2+((v-y)/h)**2<=1)){
              bytes.set([255,160,37],i+6);
              bytes[i+11]=151;
              bytes[i+15]=255;
            }
          }
        }
      }
      const labels={};
      // Grade a private copy after fitting so a shared cached hull stays reusable.
      if(plan.finish==='ebon')bytes=blacken(bytes);
      for(let i=10;i<bytes.length;i+=16){
        const label=materials[bytes[i]];
        labels[label]=(labels[label]??0)+1;
      }
      report[part]={key,hit,grains:bytes.length/16,labels,scores};
      assets[part]=bytes.toString('base64');
    }
    grains+=report[part].grains;
    if(grains>1500000)throw Error('Use wider spacing for this assembly');
  }
  const {payload,bindings}=bindPacked(plan,assets,grains);
  const html=renderAssembly(payload);
  const stored=Object.values(payload.assets).reduce((n,b)=>n+Buffer.from(b,'base64').length/16,0);
  return {html,payload,report:{...(bindings?{equipment:bindings}:{}),grains,stored,mounts:payload.rig.length,parts:report}};
}

// Rebind an already packed mint without decoding sheets or emitting HTML.
export function bindAssembly(plan,assets){
  validateAssembly(plan);
  const packed={},sizes=new Map();
  const grains=plan.rig.reduce((n,node)=>{
    if(sizes.has(node.part))return n+sizes.get(node.part);
    const block=assets[node.part];
    const bytes=Buffer.from(block??'','base64');
    if(!bytes.length||bytes.length%16)throw Error('Invalid packed block '+node.part);
    for(let i=0;i<bytes.length;i+=16)if(bytes[i+10]>=materials.length||!bytes[i+9])throw Error('Invalid packed material or radius');
    packed[node.part]=bytes.toString('base64');
    sizes.set(node.part,bytes.length/16);
    return n+bytes.length/16;
  },0);
  if(grains>1500000)throw Error('Use wider spacing for this assembly');
  return bindPacked(plan,packed,grains);
}

function bindPacked(plan,assets,grains){
  const {center=[0,0,0],height=2000}=plan;
  const {rig,motion,origin}=motionRig(plan);
  const actor={...plan,rig,motion,origin,center};
  const upperBinding=plan.bindUpper?bakeUpper(actor,assets):undefined;
  const lowerBinding=plan.bindLower?bakeLower(actor,plan.bindLower):undefined;
  const fit=plan.equipment?.length?fitEquipment(rig,assets,plan.equipment,{...actor,upperBinding,lowerBinding}):null;
  const optics=materials.map(name=>['steel','gold','mail'].includes(name)?metalRgb(name==='mail'?'steel':name):[.04,.04,.04]);
  const wardrobe=wardrobeOf(plan);
  const payload={performanceRig:plan.performanceRig,armory:plan.finish==='armory'||plan.finish==='ebon',optics,origin,title:String(plan.title||'Jigsaw Sand'),rig,assets,center,height,motion,grains};
  if(fit){
    payload.rig=fit.rig;
    payload.originalRig=rig;
  }
  if(upperBinding||lowerBinding){
    payload.lowerBinding=lowerBinding;
    payload.upperBinding=upperBinding;
    if(!wardrobe)payload.originalRig=fit?fitEquipment(rig,assets,plan.equipment,lowerBinding?{...actor,upperBinding}:actor).rig:rig;
  }
  return {payload:wardrobe?fitWardrobe(payload,wardrobe):payload,bindings:fit?.bindings};
}

export function renderAssembly(payload){
  const json=JSON.stringify(payload).replaceAll('<','\\u003c');
  return readFileSync(new URL('viewer.html',import.meta.url),'utf8').replace('/*FABRIC*/',()=>fabricFrame.toString()).replace('/*PERFORMANCE*/',()=>'(actor)=>('+createPerformance.toString()+')(actor,'+shoulderRhythm.toString()+')').replace('/*ASSEMBLY*/',()=>json);
}

// Preserve polished edges, bone, and the emission mask. Works for packed and fitted parts.
export function blacken(source){
  const b=Buffer.from(source);
  for(let i=0;i<b.length;i+=16){
    const tag=materials[b[i+10]];
    if(b[i+15]||tag==='bone')continue;
    const j=i+6,y=.25*b[j]+.65*b[j+1]+.1*b[j+2];
    if(tag==='gold'){
      b[j]*=.86;b[j+1]*=.83;b[j+2]*=.79;
    }else{
      const tone=y*(tag==='steel'?.36+.64*(y/255)**2.5:tag==='velvet'?.76:.68);
      b[j]=tone*.92;b[j+1]=tone*.96;b[j+2]=tone;
    }
    b[i+11]=(b[j]+b[j+1]+b[j+2])/3;
  }
  return b;
}
