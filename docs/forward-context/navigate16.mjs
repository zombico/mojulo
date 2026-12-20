import {readFileSync,appendFileSync} from 'node:fs';
import {query} from './index13.mjs';
import {posix} from 'node:path';
const here=p=>new URL(p,import.meta.url);
const read=p=>readFileSync(here(p),'utf8');
const arm=read('mode'),map=JSON.parse(read('map.json')),files=map.files;
const [op,...args]=process.argv.slice(2);
function navigate(){
 if(op==='find')return query(map,true)(args.join(' ')).slice(0,12).map(({id,at})=>[id,files[id].path,at,files[id].lines[at-1]?.slice(0,160)]);
 if(arm==='pcb'&&op==='links'){
   const i=+args[0],f=files[i];
   return {path:f.path,out:f.refs.slice(0,24).map(([line,j])=>[line,j,files[j].path]),incoming:files.flatMap((g,k)=>g.refs.filter(([n,j])=>j===i).map(([n])=>[n,k,g.path])).slice(0,24)};
 }
 if(arm==='pcb'&&op==='state'){
   const result=[];
   for(const f of files.filter(f=>f.path.endsWith('/project.json')&&f.lines.length)){
     let p;try{p=JSON.parse(f.lines.join('\n'));}catch{continue;}
     if(!p.snapshots?.[p.activeRevision])continue;
     const locate=k=>posix.join(posix.dirname(f.path),k);
     const get=k=>JSON.parse(files.find(g=>g.path===locate(k)).lines.join('\n'));
     const rev=p.activeRevision;
     result.push({project:f.path,active:rev,path:locate(p.snapshots[rev]),parent:get(p.snapshots[rev]).parent,
       reports:(p.reports??[]).map(k=>({path:locate(k),revision:get(k).revision,sameRevision:get(k).revision===rev}))});
   }
   return result;
 }
 return 'Unknown command';
}
const output=JSON.stringify(navigate());
appendFileSync(here('calls.jsonl'),JSON.stringify({op,args,bytes:Buffer.byteLength(output)})+'\n');
console.log(output);
