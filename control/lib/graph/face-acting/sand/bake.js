import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fitHead } from './fit-head.js';
import { measureOrbit } from '../../polygonizer/orbital-support.js';
import { surfaceRecipe, grooms, plates, isRegistered } from './surface.js';
import { loadPlate } from './registration.js';
import { pack } from './pack.js';
import { bakeActor } from './tattoo.js';
import { bakeFibres } from './fibre.js';

const asset=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const catalog=JSON.parse(asset('plates.json'));
const zip=a=>deflateSync(a).toString('base64');
const hash=s=>createHash('sha256').update(s).digest('hex');
const recent=new Map();
let fibres;

// Cache by resolved rest geometry. A new take, tint or groom reuses the
// same tattoo. The cache lives only as long as this compiler process.
export function bakeSurface(input) {
  const s=surfaceRecipe(input);
  const local=isRegistered(s.plate)?loadPlate(s.plate):null;
  const profile=local?.profile??s.plate;
  const {hair,ref,tone,tint,spec:defaults,stats}={...catalog[profile],...local};
  const spec={...defaults,seed:s.seed??defaults.seed,age:s.age??defaults.age};
  const key=hash(JSON.stringify([s.version,s.plate,spec,s.quality,s.grain]));
  let baked=recent.get(key);
  if(!baked){
    const head=fitHead(spec,s.quality==='preview'?{columns:112,rows:80}:{});
    const packed=pack(head);
    const orbitData=measureOrbit(head.verts,head.marks.eyeR[0]);
    const tattoo=zip(s.grain?bakeActor(packed,plates.indexOf(profile)):new Uint8Array(1024*768).fill(128));
    baked={packed,orbitData,tattoo};
    if(recent.size>=8)recent.delete(recent.keys().next().value);
    recent.set(key,baked);
  }
  const groom={...spec,hairPeak:s.hairPeak,hairRecession:s.hairRecession};
  const actor={...baked.packed,spec:groom,name:s.plate,ref,tone,stats,grain:s.grain,
    tint:s.tint?s.tint.slice(1).match(/../g).map(x=>parseInt(x,16)):tint,
    hair:s.hair?grooms.indexOf(s.hair):hair};
  return {actor,texture:local?.texture??asset(profile+'.txt'),fibres:fibres??=zip(bakeFibres()),
    tattoo:baked.tattoo,orbitData:baked.orbitData,key};
}

export function fittedPage(surface,performance,rig=null) {
  const {track,cues,take,source}=performance;
  const {key,...baked}=bakeSurface(surface);
  const payload={...baked,track,cues,rig,title:take.replaceAll('_',' ')};
  const json=JSON.stringify(payload).replaceAll('<','\\u003c');
  const html=asset('fitted.html')
    .replace('/*SAND_HAIR*/',()=>asset('sand-hair.js').replace('export function','function'))
    .replace('/*FITTED_GPU*/',()=>rig?asset('fitted-gpu.js').replace('export async function','async function'):'')
    .replace('/*SAND_PAYLOAD*/',()=>json);
  return {html,sand:{portrait:'fitted',take,source,seconds:track.seconds,fps:track.fps,
    frames:track.frames,captions:cues.length,silent:true,plate:surface.plate,
    restKey:key,tattooBytes:Buffer.byteLength(baked.tattoo,'base64'),body:!!rig}};
}
