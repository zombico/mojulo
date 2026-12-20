import {readFileSync,readdirSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,posix} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {readPCB} from './pcb.mjs';
import {load} from './prepare15.mjs';
export const ref='c2640fc8aa6420ed9ff70972828e5f59714ad6ca';
export const assignment={oak:['plain','north'],rain:['index','north'],fern:['pcb','north'],tide:['plain','south'],bay:['index','south'],stone:['pcb','south']};
const read=p=>readFileSync(p,'utf8');
const list=dir=>readdirSync(dir,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>join(x.parentPath,x.name).slice(dir.length+1)).sort();
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function verify(src,tree){
 const map=new Map(tree);
 const paths=list(src);
 for(const p of paths) assert.equal(gitHash(readFileSync(join(src,p))),map.get(p),p);
 return paths;
}
export async function scenes(root,variant){
 const {create,replayPatch}=await load(root);
 const state=variant==='north'?'b17':'b15';
 const records={};
 for(const [rev,kg,radius,pa] of [['b12',85,.72,305000],['b15',103,.71,305000],['b17',103,.72,305000],['b20',85,.72,300000]]) {
   const scene=create([kg,pa,radius]);
   records[rev]={revision:rev,parent:({b15:'b12',b17:'b15',b20:'b12'})[rev]??null,...scene};
 }
 const old=variant==='north'?'b12':'b17';
 const prior=records[old],r=replayPatch(prior.patch);
 const report={site:prior.base.site,revision:old,travelerKg:prior.patch.kg,available:r.frames.at(-1).available,drop:r.frames.at(-1).gap};
 const project={title:'Riverbank crossing',activeRevision:state,snapshots:Object.fromEntries(Object.keys(records).map(k=>[k,'history/'+k+'.json'])),reports:['reviews/latest.json']};
 return {records,project,report};
}
export function mapIndex(dir,tree,paths,b){
 const files=tree.map(([path])=>({path,tags:[],refs:[],lines:[]}));
 const ids=new Map(files.map((f,i)=>[f.path,i]));
 for(const path of paths) {
   if(!ids.has(path)){ids.set(path,files.length);files.push({path,tags:[],refs:[],lines:[]});}
 }
 for(const [i,key,title,tool] of b.cards){
   const f=files[ids.get(b.files[i])];if(f)f.tags.push([1,[key,title,tool].join(' ')]);
 }
 for(const [i,j,k,n] of b.edges) {
   const from=ids.get(b.files[i]),to=ids.get(b.files[j]);
   if(from!==undefined&&to!==undefined&&['entry','import','dynamic','re-export'].includes(k))files[from].refs.push([n,to]);
 }
 for(const path of paths) {
   if(!/\.(?:js|ts|jsx|tsx|mjs|md|json|py|sh|css|cjs|txt)$/i.test(path))continue;
   const f=files[ids.get(path)];
   f.lines=read(join(dir,path)).split('\n');
   f.lines.forEach((line,i)=>{
     for(const m of line.matchAll(/\b(?:function|const|let|class|def|var)\s+([\w$]+)/g))f.tags.push([i+1,m[1]]);
     for(const m of line.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)){
       const id=ids.get(posix.join(posix.dirname(path),m[1]));
       if(id!==undefined&&!f.refs.some(([n,j])=>j===id&&n===i+1))f.refs.push([i+1,id]);
     }
   });
 }
 return {ref,pcbBase:b.rev,files};
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const [root,base,out]=process.argv.slice(2);
 const tree=JSON.parse(read(root+'/tree16.json')),verified=verify(base,tree);
 const b=readPCB(read(root+'/Mojulo-PCB.html'));
 assert.equal(tree.length,10763);
 const indexes={};
 for(const [id,[arm,variant]] of Object.entries(assignment)){
   const dir=join(out,id);
   assert.ok(!existsSync(dir));
   cpSync(base,dir,{recursive:true});
   for(const p of ['earth-03','sky-crossing','strata'])cpSync(join(root,'src/earth/crossKit/control/scripts',p),join(dir,'control/scripts',p),{recursive:true});
   const {project,records,report}=await scenes(root,variant);
   const save=(file,data)=>{const p=join(dir,file);mkdirSync(posix.dirname(p),{recursive:true});writeFileSync(p,JSON.stringify(data,null,2)+'\n');};
   save('projects/estuary/project.json',project);
   for(const [rev,scene] of Object.entries(records))save('projects/estuary/history/'+rev+'.json',scene);
   save('projects/estuary/reviews/latest.json',report);
   const paths=list(dir);
   writeFileSync(join(dir,'REPOSITORY.paths'),tree.map(r=>r[0]).join('\n')+'\n');
   if(arm!=='plain'){
     indexes[variant]??=mapIndex(dir,tree,paths,b);
     mkdirSync(dir+'/.navigation');
     writeFileSync(dir+'/.navigation/map.json',JSON.stringify(indexes[variant]));
     cpSync('index13.mjs',dir+'/.navigation/index13.mjs');
     cpSync('trials.mjs',dir+'/.navigation/trials.mjs');
     cpSync('drivers.mjs',dir+'/.navigation/drivers.mjs');
     cpSync('pcb.mjs',dir+'/.navigation/pcb.mjs');
     cpSync('navigate16.mjs',dir+'/.navigation/navigate.mjs');
     writeFileSync(dir+'/.navigation/mode',arm);
   }
   console.log(id,verified.length,paths.length);
 }
}
