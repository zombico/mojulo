// Turn a stationary flow into capped, independently editable source recipes.
// Only the generated sweeps go to the polygonizer. Never store the sampled paths.
import { makeWorldTaiji, readWorldTaiji } from '../effects/world-taiji.js';
import { taijiRate } from '../effects/taiji-field.js';
import { brushGrid, resolveFormBrush } from './form-brush.js';

const profiles = {
  coil:    { ribs:3, thickness:.077, preset:'braided-cord', radial:t=>.74 },
  lantern: { ribs:9, thickness:.048, preset:'fluted-glass', radial:t=>.22+.70*Math.sin(Math.PI*t)**.78 },
  bloom:   { ribs:5, thickness:.052, preset:'silk-lock', radial:t=>.10+.82*Math.sin(Math.PI*t*.77)**2 },
};
const options = new Set(['id','form','field','ribs','thickness','brush','tint','variation','phase','pitch']);
const tau = 2*Math.PI;

export function expandRBrush(manifest) {
  if (manifest?.rbrush === undefined) return manifest;
  const {rbrush, ...rest}=manifest;
  if (!Array.isArray(rbrush) || rbrush.length>8) throw Error('rbrush requires up to 8 generators');
  if (rest.sweeps!==undefined && !Array.isArray(rest.sweeps)) throw Error('sweeps must be an array');
  const currents=readWorldTaiji(rest.taijiFields);
  const sweeps=[...(rest.sweeps||[])];
  const used=new Set(Object.values(rest).filter(Array.isArray).flatMap(rows=>rows.map(x=>x?.id)));
  let count=0, faces=0;
  for (const [index,g] of rbrush.entries()) {
    const fail=msg=>{throw Error('rbrush['+index+'].'+msg)};
    if (!g || typeof g!=='object' || Array.isArray(g)) fail('expected a generator');
    for(const key of Object.keys(g)) if(!options.has(key)) fail('unknown option '+key);
    if (typeof g.id!=='string' || !g.id.trim() || g.id.length>64 || used.has(g.id)) fail('id must be unique');
    used.add(g.id);
    if (typeof g.form!=='string' || !Object.hasOwn(profiles,g.form)) fail('form must be coil, lantern or bloom');
    const profile=profiles[g.form];
    // A physical pitch is axial travel per revolution, in recipe units.
    // Override angular speed and shear on this generator only, leaving the current intact.
    const {pitch}=g;
    if (pitch!==undefined && (!Number.isFinite(pitch)||pitch<=0)) fail('pitch must be positive');
    const {ribs=profile.ribs,variation=.12,phase=0,tint='#d4a464'}=g;
    if (!Number.isInteger(ribs)||ribs<1||ribs>16) fail('ribs must be 1–16');
    if (!Number.isFinite(variation)||variation<0||variation>1) fail('variation must be 0–1');
    if (!Number.isFinite(phase)||Math.abs(phase)>1) fail('phase must be -1 to 1 turns');
    if (typeof tint!=='string'||!/^#[a-f\d]{6}$/i.test(tint)) fail('tint must be #rrggbb');
    let src;
    if (typeof g.field==='string') src=currents.find(f=>f.id===g.field);
    else if (g.field && typeof g.field==='object' && !Array.isArray(g.field))
      [src]=readWorldTaiji([{id:g.id,...g.field}],'rbrush['+index+'].field');
    if (!src) fail('field must name a taijiFields entry or supply a fixed field');
    if (!src.at || src.lift<=0) fail('field needs a fixed at and positive lift');
    const thickness=g.thickness===undefined ? profile.thickness*src.radius : g.thickness;
    if (!Number.isFinite(thickness)||thickness<=0||thickness>src.radius) fail('thickness must be positive and no larger than the field radius');
    const brush=typeof g.brush==='string'?{preset:g.brush}:g.brush;
    if (g.brush!==undefined && (!brush || typeof brush!=='object'||Array.isArray(brush))) fail('invalid brush');
    const {segments}=makeWorldTaiji({...src,dust:0,leaves:0});
    count+=segments.length*ribs;
    if(count>32) fail('more than 32 generated sweeps in this recipe');
    // Each level keeps the parent's end positions and phase, even if its
    // local frame flips. Blend the frame over the first quarter of a child.
    const tips=new Map();
    segments.forEach(({node,base,u,v,w,parent,turns},s)=>{
      const hand=node.chirality==='left'?-1:1;
      const steps=Math.max(28,Math.ceil(pitch===undefined
        ? 20*node.turns*(1+node.shear)*node.height/node.lift
        : 20*node.height/pitch));
      if (steps>224) fail(pitch===undefined?'too many turns for the segment length; lower turns or increase lift':'increase pitch for this segment length');
      const ends=[];
      for (let i=0;i<ribs;i++) {
        const id=g.id+'-'+s+'-'+i;
        if(used.has(id)) fail('generated id collision '+id);
        used.add(id);
        const seed=(src.seed+Math.imul(i+1,0x9e3779b1))>>>0;
        const jitter=((Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1;
        const previous=tips.get(parent)?.[i];
        let angle=previous?.angle ?? hand*tau*(i/ribs+phase);
        const path=[];
        for (let j=0;j<=steps;j++) {
          const t=j/steps;
          const radial=q=>profile.radial(q)*(1+.08*variation*jitter*Math.sin(Math.PI*q));
          if (j) angle+=pitch===undefined
            ? taijiRate(turns,radial(t-.5/steps),node.shear,node.band,node.width)*node.height/(node.lift*steps)
            : hand*tau*node.height/(pitch*steps);
          const r=node.radius*radial(t), x=r*Math.cos(angle), y=r*Math.sin(angle);
          const p=base.map((b,k)=>src.at[k]+b+t*node.height*w[k]+x*u[k]+y*v[k]);
          if (previous && t<.25) {
            const a=4*t, blend=a*a*(3-2*a);
            for(let k=0;k<3;k++) {
              const inlet=previous.p[k]+t*node.height*w[k];
              p[k]=inlet+(p[k]-inlet)*blend;
            }
          }
          path.push(p);
        }
        ends.push({p:path.at(-1),angle});
        const spec={id,group:g.id,path,radius:thickness*node.radius/src.radius,tint,
          brush:{seed,hand,variation,...(brush??{preset:profile.preset})}};
        const relief=resolveFormBrush(spec.brush);
        const grid=relief && brushGrid(spec,'sweep',relief);
        faces+=grid ? (grid.path.length+1)*grid.sides : (path.length+1)*16;
        if (faces>110000) fail('generated face budget exceeded; reduce ribs or brush detail');
        sweeps.push(spec);
      }
      tips.set(segments[s],ends);
    });
  }
  return {...rest,sweeps};
}
