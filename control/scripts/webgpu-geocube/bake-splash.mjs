// Run node bake.mjs in the Wargod 3D source kit, then pass its root and an output HTML filename here.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {waterSteps,claySteps} from '../../lib/graph/rupa/footfall.js';
const kit=resolve(process.argv[2]||'.');
const {groundfall,knee}=await import(pathToFileURL(resolve(kit,'control/lib/graph/versus/groundfall.js')));
const data=JSON.parse(fs.readFileSync(resolve(kit,'data.json')))[2];
const styles=data.map(({w,frames})=>{
  const track=groundfall(frames,{travel:.30,stepTime:.26,clearance:.135});
  const events=waterSteps(track),clay=claySteps(track,knee);
  const delta=[];
  for(let i=0;i<clay.length;i++){
    const patch=[];
    clay[i].height.forEach((v,k)=>{if(v!==(clay[i-1]?.height[k]??120))patch.push(k,v-120);});
    delta.push(patch);
  }
  const pose=p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,v.map(x=>Math.round(10*x)/10000)]));
  console.log(w.style,events.map(e=>[e.time.toFixed(2),e.entry,e.drops.length]),Math.min(...clay.map(f=>f.p.toeL[2])));
  return {name:w.style,events,delta,water:track.map(f=>pose(f.target)),clay:clay.map(f=>pose(f.p))};
});
const html=fs.readFileSync(new URL('splash.html',import.meta.url),'utf8');
fs.writeFileSync(process.argv[3]||'Splash.html',html.replace('/*TRACKS*/null',()=>JSON.stringify(styles)));
