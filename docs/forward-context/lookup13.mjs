// Portable read-only search. No task set or examiner is needed.
import {build,query} from './index13.mjs';
import {writeFileSync} from 'node:fs';
const [root,op,...args]=process.argv.slice(2);
const index=build(root);
if(op==='export') writeFileSync(args[0],JSON.stringify(index)+'\n',{flag:'wx'});
else if(op==='read') {
  const [id,n]=args.map(Number),file=index.files[id];
  console.log(JSON.stringify({path:file.path,lines:file.lines.slice(n-1,n+11),
    links:file.refs.map(([line,to])=>[line,to,index.files[to].path])},null,2));
} else {
  const results=query(index,true)(args.join(' ')).filter(x=>op==='all'||index.files[x.id].path.startsWith(op+'/'));
  console.log(JSON.stringify(results.slice(0,5).map(({id,at})=>{
    const f=index.files[id];
    return {id,path:f.path,at,excerpt:f.lines[at-1]?.slice(0,170),sourceAvailable:!!f.lines.length};
  }),null,2));
}
