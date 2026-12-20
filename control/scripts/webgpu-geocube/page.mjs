import {earthMeter} from '../../lib/graph/scene/earth-study.js';
import {roleViewer} from '../../lib/graph/scene/webgpu-roles.js';
import {withDepiction} from '../../lib/graph/scene/webgpu-depiction.js';
import {moveInAisle} from '../../lib/graph/scene/inspection/aisle.js';
import {withParticipants} from '../../lib/graph/scene/participant-viewer.js';
import { withLocalShadows } from '../../lib/graph/scene/webgpu-local-shadows.js';
import { actorViewer } from '../../lib/graph/scene/webgpu-cast.js';
import {waterRuntime} from '../../lib/graph/rupa/water-field.js';
import {kitSource} from './soil.mjs';
// Bundle selected baked packs with the shared viewer, using the same asset keys.
import { readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

export function writePage(root,selection,output,taiji = {},seasons=false,environment,localShadows,inspection=false,walk=false,transformViewer){
const names = [...new Set((selection || "").split(","))];
if (!output || names.some(name => !/^[\w-]+$/.test(name))) throw Error('usage: node standalone.mjs <root> <pack-name[,other]> <output.html>');
const files = { 'packs/index.json': Buffer.from(JSON.stringify(names)).toString('base64') };
function include(dir) {
  if (!lstatSync(join(root, dir)).isDirectory()) throw Error('Expected pack directory');
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const key = dir + '/' + entry.name;
    if (entry.isDirectory()) include(key);
    if (entry.isFile() && /\.(bin|png|jpe?g|json)$/i.test(key)) {
      files[key] = readFileSync(join(root, key)).toString('base64');
    }
  }
}
for (const name of names) {
  include('packs/' + name);
  for (const ext of ['json', 'bin']) {
    if (!Object.hasOwn(files, 'packs/' + name + '/scene.' + ext)) throw Error('Incomplete pack ' + name);
  }
}
let viewer = actorViewer(readFileSync(new URL('./geocube.html', import.meta.url), 'utf8'));
if (transformViewer) viewer = transformViewer(viewer);
viewer = withLocalShadows(viewer, localShadows);
const memory=walk?.earthStudy==='retention'?'retention':walk?.earthStudy==='memory';
if(memory==='retention'&&!walk.apron?.retention)throw Error('Missing retention bed');
const earth=memory||walk?.earthStudy===true;
if(earth&&(!walk.depictionStudy||walk.roleDepiction?.axes!==true||walk.roleDepiction.adaptive||walk.roleDepiction.initial!==undefined))
  throw Error('Earth study requires fixed Challenger, fine form and full light');
if(walk)viewer=withParticipants(viewer,!!walk.apron,walk.independentStudy===true,earth?earthMeter(memory):undefined,!!walk.apron?.retention);
if(walk?.roleDepiction && walk.depictionStudy!==true)throw Error('Role direction requires the depiction study');
if(walk?.depictionStudy===true){
  if(!walk.apron||!walk.independentStudy||!localShadows)throw Error("Depiction study requires an independent tray and local lighting");
  let direction;
  if(walk.roleDepiction){
    const scene=JSON.parse(Buffer.from(files['packs/'+names[0]+'/scene.json'],'base64'));
    direction=roleViewer(scene,walk.roleDepiction);
  }
  const study=earth?null:walk.roleDepiction?.adaptive?'02K':walk.roleDepiction?.axes?'02J':undefined;
  viewer=withDepiction(viewer,direction,study);
}
if(inspection){
  if(!localShadows) throw Error('Inspection requires local lighting');
  viewer=viewer.replace('// @inspection-motion',()=>moveInAisle.toString());
  for(const slot of ['surface','finish']){
    const key='// @inspection-'+slot;
    if(!viewer.includes(key))throw Error('Missing inspection hook '+slot);
    const shader=readFileSync(new URL('../../lib/graph/scene/inspection/inspection-'+slot+'.wgsl',import.meta.url),'utf8');
    viewer=viewer.replace(key,()=>shader);
  }
}
if(environment){
  const {patch}=environment;
  viewer=viewer.replace('const terrainOptions=null;',()=> 'const terrainOptions='+JSON.stringify(environment)+';');
  if(patch){
    const file=name=>readFileSync(new URL(name,import.meta.url),'utf8');
    const slot=(name,text)=>{
      const key='// @reach-'+name+'\n';
      if(!viewer.includes(key))throw Error('Missing water viewer hook '+key);
      viewer=viewer.replace(key,()=>text+'\n');
    };
    const num=x=>x.toFixed(6);
    const {at,north,south,east,source}=patch;
    const margin=Math.min(2,patch.cell*4,(north-south)*.18);
    const edge=`min(${num(north)}-p.y,p.y-(${num(south)}))`;
    slot('shader',file('whitecap.wgsl').replace('REACH_SOURCE',`vec2f(${num(source[0])},${num(source[1])})`).replace('REACH_FOAM',patch.fall?'1.':'0.')
      .replace('REACH_BLEND',`smoothstep(0.,${num(margin)},${edge})`));
    slot('opacity',`if(v.world.x>=${num(at)} && v.world.x<=${num(east)}){
      let incoming=smoothstep(0.,${num(margin)},${edge.replaceAll('p.y','v.world.y')});
      opacity*=(1.-incoming)/(1.-.82*incoming);
    }`);
    slot('clip',`if(v.world.x>=${num(at)} && v.world.x<=${num(east)} && v.world.y>=${num(south+margin)} && v.world.y<=${num(north-margin)}){discard;}`);
    slot('init',`{const hydro=${waterRuntime(patch.cell)};\n${file('whitecap-view.js')}\n}`);
  }
}
if(seasons)viewer=viewer.replace('const seasonDefault=false;', 'const seasonDefault=true;');
viewer=viewer.replace('const groundKit=null;',()=> 'const groundKit='+kitSource()+';');
for (const slot of ['init','compute','draw']) {
  const hook = '// @taiji-'+slot+'\n';
  if (!viewer.includes(hook)) throw Error('Missing viewer hook '+slot);
  viewer = viewer.replace(hook, () => taiji[slot] ? taiji[slot]+'\n' : '');
}
const marker = 'const embeddedPack = null;';
if (!viewer.includes(marker)) throw Error('Missing pack marker');
// Deduplicate shared textures while retaining the exported asset names.
const ids=new Map(),keys=Object.entries(files).map(([key,data])=>{
  if(!ids.has(data))ids.set(data,ids.size);
  return [key,ids.get(data)];
});
const payload=JSON.stringify([[...ids.keys()],keys]).replaceAll('<','\\u003c');
const expression='((values,keys)=>Object.fromEntries(keys.map(([k,i])=>[k,values[i]])))(...'+payload+')';
writeFileSync(output,viewer.replace(marker,()=> 'const embeddedPack = '+expression+';'));
}
