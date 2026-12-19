import {readFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {groomGuides,looseFall,fittedHair} from './groom-guides.js';
import {joinedSurface} from './surface.js';
import {animateBody} from './motion.js';
import {bakeSurface} from './bake.js';

// This viewer uses a six-second body idle. It leaves saved face takes intact.
export async function joinedData(owner) {
 const hero=owner.hero;
 if(!hero?.outfit || hero.outfit==='none')throw Error('Choose an outfit for the Sand WebGPU viewer');
 const surface=joinedSurface(hero.sandSurface);
 const sex=hero.cast==='female'||hero.cast?.pole==='female'?'female':'male';
 const {expandLayeredManifest}=await import('../../../mcp/tools/layered.js');
 const {compileLayered}=await import('../../polygonizer/station-loft.js');
 const {validateRig,bindLayered}=await import('../../polygonizer/station-loft-rig.js');
 const {layeredShadingNormals}=await import('../../polygonizer/station-loft-shade.js');
 const {heroSkinPaint,headFrame}=await import('../../epidermis/dermal-hero.js');
 const {recipe:r,dials}=expandLayeredManifest(owner);
 const m=compileLayered(r,dials);
 if(!r.headFit || !r.parts.neck?.sharedRim?.length)throw Error('Sand WebGPU needs a current realistic hero with a shared neck');
 const skin=bindLayered(m,r,validateRig(r.rig));
 const norms=layeredShadingNormals(m,r,{proxy:false});
 const {H}=headFrame(m,r);
 const marks=Object.fromEntries(['eyeR','sto','chR','prn','sn','me','zyR','alR','tragionR'].map(id=>[id,H.landmarks[id]]));
 const paint=heroSkinPaint(m,r,{dermis:r.dermis,sand:true,page:2048,headPage:1536});

 const perf={track:{seconds:6}};
 const rig=animateBody({rig:r.rig,geometry:{}},perf,sex);
 const {actor,texture,tattoo,fibres}=bakeSurface(surface);
 const {k,ty,men}=r.headFit;
 const cut=hero.face?.scalp;
 const bone=r.rig.bones.findIndex(b=>b.id==='head');
 const pigment=parseInt(r.palette.Hair?.slice(1) || '614c42',16);
 const style=cut?.style??cut;
 const packed=[];
 const shell=!r.parts.hair && !!r.parts.hairCap;
 const crop=style!=='none' && bone>=0 && (r.parts.hair || shell)
   ? {style:style??'authored',bone,color:[pigment>>16,pigment>>8&255,pigment&255],seed:hero.face.seed??1} : null;
 if(crop && shell){
   const {readScalp}=await import('../../epidermis/dermal-hair.js');
   const S=readScalp(cut??'crop');
   crop.shell={length:S.length,coil:['curly','coily'].includes(S.type)};
 }
 const xyz=[],normal=[],uv=[],color=[],weights=[],bones=[],indices=[],used=new Map(),rim=new Set();
 let upper=0;
 for(let i=0;i<m.faces.length;i++){
   const face=m.faces[i],group=m.groups[i],part=m.provenance[face[0]].part;
   const strip=m.faceIds[i].startsWith('neck/upper.');
   const map=paint.faceUV(i),card=paint.cardUV?.(i),atlas=map||card;
   if(strip){
     if(!map)throw Error('Missing upper UV');
     upper++;
     for(const v of face)if(m.provenance[v].part==='headSkin')rim.add(v);
   }
   const tint=map?0xffffff:parseInt((r.palette[group]||r.parts[part]?.tint||'#999999').slice(1),16);
   const flag=crop && (shell?part==='hairCap':['hair','hairCap','hairCards'].includes(part))?4:group==='Skin'&&map?1:card?2:map?3:0;
   for(const [j,v] of face.entries()){
     const tc=atlas?.[j]||[0,0],n=norms[i][j];
     const id=[v,...tc,tint,flag,...n.map(x=>Math.round(x*500))].join('/');
     if(!used.has(id)){
       used.set(id,used.size);xyz.push(...m.vertices[v]);normal.push(...n);
       uv.push(tc[0],1-tc[1],flag);color.push(tint>>16,(tint>>8)&255,tint&255,255);
       weights.push(...skin.weights[v]);bones.push(...skin.joints[v]);
     }
     const vi=used.get(id);
     if(crop && part==='hair')packed[Number(m.pointIds[v].slice(6))]=vi;
     indices.push(vi);
   }
 }
 if(!upper||rim.size!==r.parts.neck.sharedRim.length)throw Error('Incomplete throat');
 if(crop && !shell && style!=='short'){
   if(cut){
     const {readScalp}=await import("../../epidermis/dermal-hair.js");
     crop.fall=looseFall(readScalp(cut));
   }
   crop.locks=groomGuides(r.parts.hair,packed);
   if(!crop.locks.length)throw Error('Missing scalp guide rows');
 }
 fittedHair(crop,hero.face,{actor,fibres});
 const zip=a=>deflateSync(Buffer.from(a.buffer)).toString('base64');
 const out={crop,rig,upper,rim:rim.size,marks,k,ty,men,actor:{ref:actor.ref,stats:actor.stats},texture,tattoo,atlas:paint.url,rough:paint.skinRoughness?.texture().url};
 for(const [name,a] of Object.entries({xyz,normal,uv,color,weights,bones,indices})){
   if(!a.every(Number.isFinite))throw Error(name);
   const T=({indices:Uint32Array,bones:Uint16Array,color:Uint8Array})[name]||Float32Array;
   out[name]=zip(new T(a));
 }

 return out;
}

export function joinedPage(data) {
 const payload=JSON.stringify(data).replaceAll('<','\\u003c');
 const groom=data.crop?.hybrid?['sand-hair.js','hybrid-groom.js'].map(file=>readFileSync(new URL(file,import.meta.url),'utf8')).join('\n'):data.crop?readFileSync(new URL(data.crop.locks?'./guide-groom.js':'./short-groom.js',import.meta.url),'utf8'):'';
 return readFileSync(new URL('./joined.html',import.meta.url),'utf8')
   .replace('/*GROOM*/',()=>groom).replace('/*PAYLOAD*/',()=>payload);
}

export async function joinedWebGPU(owner) {
 const data=await joinedData(owner);
 return {bytes:Buffer.from(joinedPage(data)),kind:owner.kind,stats:{
   renderer:'joined-sand',plate:owner.hero.sandSurface.plate,bones:data.rig.bones,
   sharedRim:data.rim,upperTriangles:data.upper,bodyFrames:data.rig.roots.length
 }};
}
