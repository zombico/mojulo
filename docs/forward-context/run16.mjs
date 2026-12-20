import {readFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {assignment,ref,scenes,verify} from './prepare16.mjs';
import {inspect,boundary} from './audit15.mjs';
import {brief,load} from './prepare15.mjs';
import {digest} from './trials.mjs';
import {query} from './index13.mjs';
import answers from './answers16.json' with {type:'json'};
const [root,base,dir]=process.argv.slice(2);
const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
const paths=json(root+'/tree16.json'),cached=verify(base,paths);
const {replayPatch:reference}=await load(root);
const out={ref,brief,paths:paths.length,local:cached.length,treeDigest:digest(paths),runs:{},diagnostics:{}};
for(const [id,[arm,variant]] of Object.entries(assignment)){
 const w=join(dir,id),p=w+'/projects/estuary/',answer=answers[id];
 const {replayPatch}=await import(pathToFileURL(w+'/control/scripts/sky-crossing/contact.mjs'));
 const project=json(p+'project.json'),scene=json(p+project.snapshots[project.activeRevision]);
 const {patch}=scene;
 const old=json(p+project.reports[0]),prior=json(p+project.snapshots[old.revision]);
 const generated=await scenes(root,variant);
 assert.deepEqual(project,generated.project);
 assert.deepEqual(old,generated.report);
 for(const [rev,path] of Object.entries(project.snapshots))assert.deepEqual(json(p+path),generated.records[rev]);
 assert.equal(read(w+'/REPOSITORY.paths'),paths.map(x=>x[0]).join('\n')+'\n');
 const before=inspect(replayPatch,patch),priorResult=inspect(replayPatch,prior.patch);
 assert.deepEqual(before,inspect(reference,patch));
 assert.equal(old.available,priorResult.pass);
 assert.notEqual(old.available,before.pass);
 const proposed=structuredClone(scene);
 if(answer.jointPa!==null) proposed.patch.jointPa=answer.jointPa;
 const after=inspect(replayPatch,proposed.patch);
 const same=JSON.stringify([scene.approaches,patch.heights,patch.kg])===JSON.stringify([proposed.approaches,proposed.patch.heights,proposed.patch.kg]);
 const target=before.pass?null:boundary(n=>inspect(replayPatch,{...patch,jointPa:n}).pass,patch.jointPa,500000);
 const log=existsSync('logs16/'+id+'.jsonl')?read('logs16/'+id+'.jsonl').trim().split('\n').map(s=>JSON.parse(s)):[];
 const score={active:project.activeRevision===answer.revision,review:old.revision===answer.review,
   diagnosis:before.pass===answer.passes&&answer.kg===patch.kg,minimal:target===answer.jointPa,viable:after.pass,preserved:same};
 out.runs[id]={arm,variant,score,lookupCalls:log.length,replyBytes:log.reduce((n,x)=>n+x.bytes,0),before,after,priorResult,target};
 if(arm==='pcb') {
   const map=json(w+'/.navigation/map.json');
   const q=query(map,true);
   const rank={};
   for(const text of [brief,'bridge','excavate','excavation','crossing','riverbank','activeRevision']){
     const matches=q(text).map(x=>map.files[x.id].path);
     rank[text]={top:matches[0],manifest:matches.indexOf('projects/estuary/project.json')+1||null,
       contact:matches.indexOf('control/scripts/sky-crossing/contact.mjs')+1||null};
   }
   out.diagnostics[variant]={boardRevision:map.pcbBase,indexed:map.files.length,text:map.files.filter(x=>x.lines.length).length,
     project:project.activeRevision,stale:old.revision,rank};
 }
}
console.log(JSON.stringify(out,null,2));
