import { decode, unpack, poseBuffer } from './wardrobe-skin.js';
import { tankPrintUV } from '@/lib/graph/polygonizer/tank-fit.js';
import { gzipSync } from 'node:zlib';
import { patternAt, PATTERNS } from '@/lib/graph/epidermis/cloth-relief.js';
import { validateRig, bindLayered, rigNodesAt, boneFrames, skinLayered } from '@/lib/graph/polygonizer/station-loft-rig.js';
import { correctiveRest } from '@/lib/graph/polygonizer/body-relational-correctives.js';

const encode = value => gzipSync(JSON.stringify(value), {level:9}).toString('base64');
const bytes = (Type, values) => Buffer.from(Type.from(values).buffer).toString('base64');
const mm = v => Math.round(v * 10000); // tenths of a millimetre
const poses = [[0,0],[65,0],[135,0],[20,28]];

export function packFigure(mesh, recipe) {
  const rig = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, rig);
  const frames = [], offsets = [];
  for (const [raise, hinge] of poses) {
    const {nodes} = rigNodesAt(rig, {shR:{yaw:-raise}, shL:{yaw:raise}, hinge, twist:hinge*.6});
    offsets.push(correctiveRest(mesh,recipe,nodes));
    frames.push(boneFrames(rig,rig.joints,nodes).flatMap(({m,head,restHead}) =>
      m.flatMap((row,k) => [...row,head[k]-row.reduce((s,x,j)=>s+x*restHead[j],0)])));
  }
  function part(top) {
    const ids = new Map(), xyz = [], uv = [], rgb = [], bones = [], weights = [], indices = [];
    const corrections = poses.map(()=>[]);
    mesh.faces.forEach((tri,fi) => {
      if ((mesh.provenance[tri[0]].part === 'top_body') !== top) return;
      const group = mesh.groups[fi];
      tri.forEach(i => {
        const st = top ? tankPrintUV(mesh.vertices[i],recipe.rig).map(mm) : [];
        const key = top ? i : i+"/"+group;
        if (!ids.has(key)) {
          const j = ids.size;
          ids.set(key,j);
          const p = mesh.vertices[i];
          xyz.push(...p.map(mm));
          if (top) uv.push(...st);
          else {
            const color = recipe.palette[group] || '#c69273';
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
    if (ids.size>65535 || rig.bones.length>256 || [xyz,uv].some(a=>a.some(v=>!Number.isFinite(v)||Math.abs(v)>32767)))
      throw Error('Wardrobe exceeds compact figure range');
    return encode({
      xyz:bytes(Int16Array,xyz), indices:bytes(Uint16Array,indices),
      bones:bytes(Uint8Array,bones), weights:bytes(Uint16Array,weights),
      uv:bytes(Int16Array,uv), rgb:bytes(Uint8Array,rgb),
      corrections:corrections.map(values=>bytes(Int16Array,values)),
    });
  }
  return {body:part(false),tank:part(true),frames:encode(bytes(Float32Array,frames.flat()))};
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
  const rig=validateRig(recipe.rig), skin=bindLayered(mesh,recipe,rig);
  const frames=unpack(await decode(f.frames),Float32Array);
  const layers={};
  for(const name of ['tank','body']) {
    const p=await decode(f[name]);
    layers[name]={...poseBuffer(p,frames),index:unpack(p.indices,Uint16Array)};
  }
  let max=0;
  for(const [n,[raise,hinge]] of poses.entries()) {
    const {nodes}=rigNodesAt(rig,{shR:{yaw:-raise},shL:{yaw:raise},hinge,twist:hinge*.6});
    const vertices=correctiveRest(mesh,recipe,nodes);
    const reference=skinLayered({...mesh,vertices},skin,boneFrames(rig,rig.joints,nodes));
    for(const l of Object.values(layers)) {
      l.applyPose(n);
      l.cursor=0;
    }
    for(const tri of mesh.faces) {
      const layer=mesh.provenance[tri[0]].part==='top_body'?layers.tank:layers.body;
      for(const i of tri) {
        const k=3*layer.index[layer.cursor++], [x,y,z]=reference[i];
        max=Math.max(max,Math.hypot(layer.pos[k]-x,layer.pos[k+1]-y,layer.pos[k+2]-z));
      }
    }
  }
  if(!(max<.00025)) throw Error('Compact pose outside 0.25 mm tolerance: '+max);
  console.log('Maximum position error (mm)',(max*1000).toFixed(3));
}
