import {readFileSync,readdirSync} from 'node:fs';
import {posix} from 'node:path';
import {readPCB} from './pcb.mjs';
import {digest} from './trials.mjs';
const read=p=>readFileSync(p,'utf8');
const terms=s=>[...new Set(s.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().match(/[a-z][a-z0-9]+/g)??[])];
export function build(root) {
  const b=readPCB(read(root+'/Mojulo-PCB.html'));
  const files=b.files.map(path=>({path,tags:[],refs:[],lines:[]}));
  for(const [i,key,title,tool] of b.cards) files[i].tags.push([1,[key,title,tool].join(' ')]);
  const ids=new Map(files.map((f,i)=>[f.path,i]));
  for(const [name,path] of b.declarations) if(ids.has(path)) files[ids.get(path)].tags.push([1,name]);
  for(const [i,j,k,l] of b.edges) if(['entry','import','dynamic','re-export'].includes(k)) files[i].refs.push([l,j]);
  const paths=readdirSync(root+'/src',{recursive:true}).filter(p=>/\.(m?js|md|py|json)$/.test(p)).sort();
  for(const path of paths) {
    const raw=read(root+'/src/'+path);
    const lines=(path.endsWith('.json')?JSON.stringify(JSON.parse(raw),null,2):raw).split('\n');
    ids.set(path,files.length);
    files.push({path,lines,tags:[],refs:[]});
  }
  for(const path of paths) {
    const f=files[ids.get(path)];
    f.lines.forEach((line,i)=>{
      for(const m of line.matchAll(/\b(?:function|const|let|class|def|var)\s+([\w$]+)/g)) f.tags.push([i+1,m[1]]);
      for(const m of line.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)) {
        const id=ids.get(posix.join(posix.dirname(path),m[1]));
        if(id!==undefined) f.refs.push([i+1,id]);
      }
    });
  }
  return {rev:b.rev,files};
}
export function query(index,full) {
  const {files}=index;
  const docs=[],df=new Map();
  for(const [id,f] of files.entries()) {
    const keys=new Map();
    const add=(line,s,weight)=>{
      for(const term of terms(s)) if((keys.get(term)?.weight??0)<weight) keys.set(term,{line,weight});
    };
    add(1,f.path,2);
    for(const [n,s] of f.tags) add(n,s,2.5);
    if(full) {
      f.lines.forEach((s,i)=>add(i+1,s,1));
      for(const [n,j] of f.refs) add(n,posix.basename(files[j].path),.35);
    }
    for(const k of keys.keys()) df.set(k,1+(df.get(k)??0));
    docs.push({id,keys});
  }
  return function search(q) {
    const words=terms(q);
    const results=[];
    for(const {id,keys} of docs) {
      let best=0,at=1,score=0;
      for(const w of words) {
        const hit=keys.get(w);
        if(!hit) continue;
        const v=hit.weight*Math.log((files.length+1)/df.get(w));
        score+=v;
        if(v>best){best=v;at=hit.line;}
      }
      if(score>0)results.push({id,at,score});
    }
    return results.sort((a,b)=>b.score-a.score||a.id-b.id);
  };
}
export function signature(index) {
  const src=index.files.filter(f=>f.lines.length);
  return {revision:index.rev,digest:digest(index),files:index.files.length,source:src.length,
    localRefs:src.reduce((n,f)=>n+f.refs.length,0),symbols:src.reduce((n,f)=>n+f.tags.length,0)};
}
