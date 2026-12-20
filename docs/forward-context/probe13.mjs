// Post-run retrieval diagnostics only. Keep each recorded query fixed.
import {readFileSync} from 'node:fs';
import {build,query} from './index13.mjs';
import {arms} from './host13.mjs';
const index=build(process.argv[2]),read=f=>readFileSync(f,'utf8');
const files=index.files;
const cmds=Object.keys(arms).flatMap(id=>read('logs13/'+id+'.jsonl').trim().split('\n').map(l=>JSON.parse(l).cmd).filter(c=>c[0]==='find'));
const unique=[...new Map(cmds.map(c=>[JSON.stringify(c),c])).values()];
const trials={};
for(const variant of ['names','code','text','full']) {
  const q=query({files:files.map(f=>({...f,
    lines:variant==='code'&&!/\.m?js$|\.py$/.test(f.path)?[]:f.lines,
    refs:variant==='full'?f.refs:[]}))},variant!=='names');
  trials[variant]=unique.map(([,scope,...words])=>q(words.join(' '))
    .filter(r=>scope==='all'||files[r.id].path.startsWith(scope+'/'))
    .slice(0,5).map(r=>[r.id,r.at]));
}
const summary={requests:cmds.length,unique:unique.length};
for(const [v,results] of Object.entries(trials)) {
  summary[v]={empty:results.filter(a=>!a.length).length,
    differsFromFull:results.filter((a,i)=>JSON.stringify(a)!==JSON.stringify(trials.full[i])).length};
}
console.log(JSON.stringify({summary,unique,trials},null,2));
