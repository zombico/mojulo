// Keep the source crop out of the hero record. Only bytes explicitly registered
// by the local operator can be addressed, never a path supplied by a sketch.
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {plates,isRegistered} from './surface.js';
import {skinRecipe} from './skin-recipe.js';

const root=()=>join(process.env.MOJULO_HOME||join(homedir(),'.mojulo'),'sand','plates');
const key=data=>'local-'+createHash('sha256').update(data).digest('hex');

export function loadPlate(id){
  if(!isRegistered(id))throw Error('Invalid local Sand plate');
  let raw;
  try{raw=readFileSync(join(root(),id+'.json'),'utf8');}
  catch(e){if(e.code==='ENOENT')throw Error('Missing Sand plate '+id+'. Register the original crop on this machine.');throw e;}
  if(key(raw)!==id)throw Error('Damaged Sand plate '+id);
  return JSON.parse(raw);
}

export function validateLandmarks(ref){
  if(!Array.isArray(ref)||ref.length!==9||!ref.every(Number.isFinite))throw Error('Expected nine calibration values');
  const [x,y,r,n,m,l,w,c,a]=ref;
  if(!(r>=15 && r<=150 && x>=r*1.08+22 && x<=489-r*1.08 && y>=22 && y+.58*(n-y)<=491 && y<n && n<l && l<c && c<=511 &&
       w>=6 && w<150 && m>=w && m<=511-w && a>=3 && a<r))
    throw Error('Check eye, nose, mouth and chin coordinates on the 512 square crop');
}

export async function registerPlate({profile,ref},pixels){
  if(!plates.includes(profile))throw Error('Choose a built-in head profile');
  validateLandmarks(ref);
  if(pixels.width!==pixels.height)throw Error('Choose a square crop to preserve proportions');
  const sharp=(await import('sharp')).default;
  const image=sharp(pixels.data,{raw:{width:pixels.width,height:pixels.height,channels:4}})
    .resize(512,512).removeAlpha();
  const rgb=await image.clone().raw().toBuffer();
  const texture=(await image.jpeg({quality:96,chromaSubsampling:'4:4:4'}).toBuffer()).toString('base64');
  const stats=skinRecipe(rgb,512,ref);
  const tone=stats.tone.map(v=>Math.round(v*255));
  const raw=JSON.stringify({profile,ref,stats,tone,texture}),plate=key(raw);
  mkdirSync(root(),{recursive:true,mode:0o700});
  const path=join(root(),plate+'.json');
  try{writeFileSync(path,raw,{flag:'wx',mode:0o600});}
  catch(e){if(e.code!=='EEXIST')throw e;loadPlate(plate);}
  return {plate,path};
}
