import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {moduleDir} from '../../module-dir.js';

const here=moduleDir(import.meta.url,'lib/outcomes/resolvers');
const asset='biology-assets.html';
async function loadStudio(){
 try{return await readFile(join(here,'../template',asset),'utf8')}
 catch(e){if(e.code!=='ENOENT')throw e}
 // Source checkout only. The published npm package carries the offline studio.
 const dir=await mkdtemp(join(tmpdir(),'biology-assets-'));
 try{
  await promisify(execFile)(process.execPath,[join(here,'../../../scripts/webgpu-geocube/biology/build.mjs'),dir,'--pack']);
  return await readFile(join(dir,asset),'utf8');
 }finally{await rm(dir,{recursive:true,force:true})}
}
let pending;
export function studioSource(){
 if(!pending)pending=loadStudio().catch(e=>{pending=undefined;throw e});
 return pending;
}
export async function writeBiology(dir,input){
 const {biologyDesign}=await import('../../graph/exhibit/rails/biology-design.js');
 const {planBiology}=await import('../../graph/exhibit/rails/biology.js');
 const {recipe}=biologyDesign(input);
 if(!recipe)throw Error('Expected a concrete lesson.');
 const selection=planBiology(recipe);
 if(recipe.lesson)selection.lesson=recipe.lesson;
 const template=await studioSource();
 const pattern=/(<script id="data" type="application\/json">)([\s\S]*?)(<\/script>)/;
 const raw=template.match(pattern);
 if(!raw)throw Error('Missing Biology Studio inventory');
 const full=JSON.parse(raw[2]);
 for(const id of selection.steps)if(!full.nodes[id]||!full.assets[id])throw Error('Missing study '+id);
 const pick=obj=>Object.fromEntries(selection.steps.map(k=>[k,obj[k]]));
 const page=data=>template.replace(pattern,(_,a,b,c)=>a+JSON.stringify(data).replaceAll('<','\\u003c')+c);
 const files={
  'student.html':page({studio:false,selection,nodes:pick(full.nodes),assets:pick(full.assets),routes:[],links:{}}),
  'studio.html':page({...full,selection}),
  'recipe.json':JSON.stringify({design:recipe},null,2)+'\n',
 };
 for(const [name,body] of Object.entries(files))await writeFile(join(dir,name),body,'utf8');
 return Object.keys(files);
}
