import { fabricOffset } from './fabric-tension.js';
import { wardrobeLayer, differences } from './wardrobe-layers.js';
import { decode, unpack, poseBuffer, decodeLayer } from './wardrobe-skin.js';
import { gzipSync } from 'node:zlib';
import { patternAt, PATTERNS } from '@/lib/graph/epidermis/cloth-relief.js';
import { validateRig, bindLayered, rigNodesAt, boneFrames, skinLayered } from '@/lib/graph/polygonizer/station-loft-rig.js';
import { correctiveRest } from '@/lib/graph/polygonizer/body-relational-correctives.js';

const encode = value => gzipSync(JSON.stringify(value), {level:9}).toString('base64');
const bytes = (Type, values) => Buffer.from(Type.from(values).buffer).toString('base64');
const mm = v => Math.round(v * 10000); // tenths of a millimetre
const sportsColors={Shoes:'#e5e9ed',Sole:'#9099a6',Strap:'#b5c3cd',Brass:'#526276'};
const standardPoses = [[0,0],[65,0],[135,0],[20,28]];
const seatPoses = [[0,0],[30,0,45],[40,0,80],[20,28]];
const poseOptions=([raise,hinge,lift])=>({shR:{yaw:-raise},shL:{yaw:raise},hinge,twist:hinge*.6,
  ...(lift?{support:'L',hipR:{pitch:lift},kneeR:lift+10}:{})});

// Stream lengths let the browser slice a single decompressed buffer.
// Keep the base64 transport outside gzip so repeated bytes stay adjacent.
function encodeLayer(arrays) {
  const streams=arrays.map(a=>Buffer.from(a.buffer));
  const sizes=Uint32Array.from(streams,s=>s.byteLength);
  return gzipSync(Buffer.concat([Buffer.from(sizes.buffer),...streams]),{level:9}).toString('base64');
}

export function packFigure(mesh, recipe, style=null,seatStudy=false) {
  const poses=seatStudy?seatPoses:standardPoses;
  const [span,,shoulder]=recipe.rig.joints.shoulderR.at;
  const waist=recipe.rig.joints.navel?.at[2];
  const folds=style ? {style,span,waist,height:shoulder-waist,poses,layer:style==='suit'?'outer':'top'} : null;
  const rig = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, rig);
  const frames = [], offsets = [];
  for (const pose of poses) {
    const {nodes} = rigNodesAt(rig,poseOptions(pose));
    offsets.push(correctiveRest(mesh,recipe,nodes));
    frames.push(boneFrames(rig,rig.joints,nodes).flatMap(({m,head,restHead}) =>
      m.flatMap((row,k) => [...row,head[k]-row.reduce((s,x,j)=>s+x*restHead[j],0)])));
  }
  const buckets = new Map();
  mesh.faces.forEach((_,fi)=>{
    const name=wardrobeLayer(mesh,recipe,fi);
    if(!buckets.has(name)) buckets.set(name,[]);
    buckets.get(name).push(fi);
  });
  // Pin shared trim and sleeve boundaries even if the exporter splits
  // their vertices into different material buffers.
  const fixed=new Set();
  if(folds) for(const [name,faces] of buckets) for(const fi of faces) {
    const tri=mesh.faces[fi];
    if(name!==folds.layer && name!=='body') continue;
    if(name==='body' && !recipe.parts[mesh.provenance[tri[0]].part]?.garment) continue;
    if(name==='body' || mesh.groups[fi]==='Lapel' || tri.some(i=>/arm|sleeve/i.test(mesh.provenance[i].part)))
      for(const i of tri) fixed.add(i);
  }
  let trim;
  const seams={};
  function part(name,faces) {
    const print=name!=='body';
    const ids = new Map(), xyz = [], panels = [], rgb = [], bones = [], weights = [], indices = [];
    const corrections = poses.map(()=>[]);
    faces.forEach(fi => {
      const tri=mesh.faces[fi];
      const group = mesh.groups[fi];
      tri.forEach(i => {
        const key = print ? i : i+"/"+group;
        if (!ids.has(key)) {
          const j = ids.size;
          ids.set(key,j);
          const p = mesh.vertices[i];
          xyz.push(...p.map(mm));
          if (print) {
            const id=mesh.provenance[i].part;
            panels.push(group==='Lapel'?3:/arm|sleeve/i.test(id)?1:/leg|thigh|shank/i.test(id)?2:name===folds?.layer && fixed.has(i)?4:0);
          }
          else {
            const color = (mesh.sportsBand && sportsColors[group]) || recipe.palette[group] || '#c69273';
            rgb.push(...[1,3,5].map(x=>parseInt(color.slice(x,x+2),16)));
          }
          bones.push(...skin.joints[i]);
          weights.push(...skin.weights[i].map(w=>Math.round(w*65535)));
          offsets.forEach((rest,n) => {
            const delta = rest[i].map((v,k)=>mm(v-p[k]));
            if (delta.some(Boolean)) corrections[n].push(j,...delta);
          });
        }
        indices.push(ids.get(key));
      });
    });
    if (ids.size>65535 || rig.bones.length>256 || xyz.some(v=>!Number.isFinite(v)||Math.abs(v)>32767) ||
        corrections.some(row=>row.some((v,k)=>k%4 && Math.abs(v)>32767)))
      throw Error('Wardrobe exceeds compact figure range');
    if(style==='casual' && name==='top') {
      const neck=[],inside=[],sleeves=[[],[]];
      for(const [i,j] of ids) {
        const id=mesh.pointIds[i], part=mesh.provenance[i].part;
        if(id.startsWith('top_body/neckline.')) {
          (mesh.provenance[i].mix.length===2 ? neck : inside).push(j);
        }
        if(/^top_upperArm[LR]$/.test(part)) {
          const stations=recipe.parts[part].stations;
          const hem=stations.at(-2);
          if(id===part+'/tip' || id.startsWith(part+'/'+stations.at(-1).id+'.')) inside.push(j);
          if(id.startsWith(part+'/'+hem.id+'.')) sleeves[part.endsWith('R')?1:0].push(j);
        }
      }
      if(neck.length && sleeves.every(s=>s.length)) trim={neck,inside,sleeves};
    }
    if(trim && name==='top' && !mesh.athletic) {
      const hem=recipe.parts.top_body.stations[0].id;
      const row=[...ids].filter(([i])=>mesh.pointIds[i].startsWith('top_body/'+hem+'.'));
      seams.top={hem:Math.round(row.reduce((sum,[i])=>sum+mesh.vertices[i][2],0)*1000/row.length)};
    }
    if((style==='casual'||style==='suit') && name==='bottom' && recipe.parts.bottom_legR && recipe.parts.bottom_legL && recipe.parts.bottom_pelvis) {
      // Sample the outer column of each trouser loft, through the knee.
      // Save a small height profile instead of coordinates per vertex.
      const lookup=new Map(mesh.pointIds.map((id,i)=>[id,i]));
      const paths=['L','R'].map(side=>{
        const path=[];
        for(const part of ['bottom_leg'+side,'bottom_pelvis']) {
          const q=recipe.parts[part];
          const slot=q.slots[q.slots.length*(side==='R'?1:3)/4];
          const rows=part==='bottom_pelvis'?q.stations:q.stations.slice(0,-1).reverse();
          for(const row of rows) {
            const i=lookup.get(part+'/'+row.id+'.'+slot);
            if(i==null) continue;
            const [,y,z]=mesh.vertices[i].map(mm);
            if(path.length && z<path.at(-2)+260) continue;
            path.push(z,y);
          }
        }
        return path;
      });
      if(paths.every(path=>path.length>=4)) seams.bottom={paths,tailoring:mesh.tailoring};
    }
    return encodeLayer([
      Int16Array.from(differences(xyz,3)), Uint16Array.from(differences(indices,1)),
      Uint8Array.from(bones), Uint16Array.from(weights),
      Uint8Array.from(panels), Uint8Array.from(rgb),
      ...corrections.map(values=>Int16Array.from(differences(values,4))),
    ]);
  }
  const layers=Object.fromEntries(Array.from(buckets,([name,faces])=>[name,part(name,faces)]));
  const {hipR,shoulderR}=recipe.rig.joints;
  const legs=mesh.seatJoin && seams.bottom ? {knee:recipe.rig.joints.kneeR.at,ankle:recipe.rig.joints.ankleR.at} : undefined;
  if(mesh.sportsBand) seams.bottom.band=mesh.sportsBand;
  return {layers,folds,trim,seams,legs,...(seatStudy && !folds?{seatStudy:true}:{}),athletic:mesh.athletic,anchors:[hipR.at,shoulderR.at],frames:encode(bytes(Float32Array,frames.flat()))};
}

// One repeat per weave, sampled from the same fields as the cloth atlas.
export function swatches() {
  const p = PATTERNS;
  return [
    ['plain',1,1,'#fff8e8','#fff8e8'],
    ['plaid',p.plaid.sett.reduce((a,b)=>a+b),1.55,'#fff0cc','#a02729'],
    ['gingham',2*p.gingham.check,1.55,'#ecfbff','#185478'],
    ['houndstooth',2*p.houndstooth.check,1.35,'#fff1d6','#22202a'],
    ['pinstripe',p.pinstripe.every,1.6,'#e0decb','#203d50'],
    ['herringbone',2*p.herringbone.band,1.6,'#9fbaa0','#345b50'],
  ].map(([kind,period,scale,light,dark])=>{
    const size = kind==='plain'?1:128, pixels=[];
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const u=(x+.5)*period/size, v=(y+.5)*period/size;
      const sample=kind==='plain'?1:patternAt({kind,scale:1,contrast:1},u,v,0,period/size).a;
      const depth=p[kind]?.dark ?? p[kind]?.ground ?? p[kind]?.shade ?? 1;
      pixels.push(Math.round(255*Math.min(1,Math.max(0,(1-sample)/depth))));
    }
    return encode({kind,size,repeat:1/(period*scale),light,dark,pixels:bytes(Uint8Array,pixels)});
  });
}

// Decode the actual bytes through the viewer and compare every rendered
// corner with the unquantized compiler output, including corrected rims.
export async function verifyPack(mesh,recipe,f) {
  const poses=f.folds?.poses??(f.seatStudy?seatPoses:standardPoses);
  const rig=validateRig(recipe.rig), skin=bindLayered(mesh,recipe,rig);
  const frames=unpack(await decode(f.frames),Float32Array);
  const layers={};
  for(const [name,data] of Object.entries(f.layers)) {
    const p=await decodeLayer(data,poses.length);
    layers[name]={...poseBuffer(p,frames,name===f.folds?.layer?f.folds:null),index:p.indices,panels:p.panels};
  }
  let max=0;
  for(const [n,pose] of poses.entries()) {
    const [raise,hinge]=pose;
    const {nodes}=rigNodesAt(rig,poseOptions(pose));
    const vertices=correctiveRest(mesh,recipe,nodes).slice();
    if(f.folds) {
      const target=layers[f.folds.layer], seen=new Set();
      let cursor=0;
      mesh.faces.forEach((tri,fi)=>{
        if(wardrobeLayer(mesh,recipe,fi)!==f.folds.layer) return;
        for(const i of tri) {
          if(target.panels[target.index[cursor++]] || seen.has(i)) continue;
          seen.add(i);
          const [x,y,z]=mesh.vertices[i];
          const scale=fabricOffset(x,y,z,f.folds,[raise,hinge])/(Math.hypot(x,y)||1);
          const [a,b,c]=vertices[i];
          vertices[i]=[a+x*scale,b+y*scale,c];
        }
      });
    }
    const reference=skinLayered({...mesh,vertices},skin,boneFrames(rig,rig.joints,nodes));
    for(const l of Object.values(layers)) {
      l.applyPose(n);
      l.cursor=0;
    }
    for(const [fi,tri] of mesh.faces.entries()) {
      const layer=layers[wardrobeLayer(mesh,recipe,fi)];
      for(const i of tri) {
        const k=3*layer.index[layer.cursor++], [x,y,z]=reference[i];
        max=Math.max(max,Math.hypot(layer.pos[k]-x,layer.pos[k+1]-y,layer.pos[k+2]-z));
      }
    }
    for(const l of Object.values(layers)) if(l.cursor!==l.index.length) throw Error('Unused garment triangles');
  }
  if(!(max<.00025)) throw Error('Compact pose outside 0.25 mm tolerance: '+max);
  console.log('Maximum position error (mm)',(max*1000).toFixed(3));
}
