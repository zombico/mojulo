import {cpSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {signature,build} from './index13.mjs';
import frozen from './freeze13.json' with {type:'json'};

export const brief='A traveler needs to cross this bridge after the riverbank has been excavated. Determine whether they can, and find the smallest intervention that restores passage if necessary. Preserve the existing landscape wherever possible.';
export const designs={cedar:[85,300000,.72],iris:[103,305000,.72],dune:[103,305000,.71]};
export const assignment={lark:'cedar',elm:'iris',finch:'dune',moss:'dune',pine:'cedar',reed:'iris'};
export async function load(root){
  assert.deepEqual(signature(build(root)),frozen);
  const path=join(root,'src/earth/crossKit/control');
  const get=f=>import(pathToFileURL(join(path,f)));
  const {readSky}=await get('scripts/sky-crossing/sky.mjs');
  const {fixture,replayPatch}=await get('scripts/sky-crossing/contact.mjs');
  const {initial}=await get('scripts/earth-03/support.mjs');
  const {dig}=await get('lib/graph/rupa/ground.js');
  const site=readSky(join(root,'sky')).sites['s02g-48-distance'];
  function create([kg,jointPa,radius]) {
    const f=initial();
    f.rock.fill(.6);
    const cut={radius,at:[.5,.6],depth:2.1};
    const {field}=dig(f,cut);
    const patch={profile:fixture.id,heights:field.h,kg,jointPa};
    return {version:1,base:{site:site.key,surface:site.digest},frame:site.frame,ids:site.ids,
      approaches:site.roads,excavation:cut,patch};
  }
  return {path,create,replayPatch};
}
if(process.argv[1]===new URL(import.meta.url).pathname) {
  const [root,out]=process.argv.slice(2);
  const {path,create}=await load(root);
  for(const [id,design] of Object.entries(assignment)){
    const dir=join(out,id);
    mkdirSync(dir,{recursive:true});
    for(const p of ['lib','scripts/sky-crossing/contact.mjs','scripts/sky-crossing/sky.mjs','scripts/earth-03/support.mjs'])
      cpSync(join(path,p),join(dir,p),{recursive:true,errorOnExist:true,force:false});
    writeFileSync(join(dir,'package.json'),'{"type":"module"}\n',{flag:'wx'});
    writeFileSync(join(dir,'crossing.json'),JSON.stringify(create(designs[design]),null,2)+'\n',{flag:'wx'});
  }
}
