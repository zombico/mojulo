import fs from 'node:fs';
import {open,state,inspect,advance,depth} from './driver.mjs';
import {choose} from '../start/skill.mjs';
const tree={},data={tree};
function visit(s,key){
 const m=open('columns'),r=inspect(m,s);
 if(s.take){
  const t=s.take;
  tree[key]={hits:t.hits,trace:t.trace,calls:t.calls,revision:t.revision,bytes:t.readBytes};
 }else{
  tree[key]={packet:r.packet,auto:choose(r.packet),calls:s.calls};
  for(const v of ['F','S'])visit(advance(open('columns'),s,v),key+v);
 }
}
visit(state(open('columns')),'');
for(const p of ['columns','readonly']){
 const m=open(p);data[p]={plans:m.plans,depth:depth(m)};
}
fs.writeFileSync('preview.json',JSON.stringify(data));
console.log(Object.keys(tree).length,Object.values(tree).filter(x=>x.trace).length);
fs.writeFileSync('Forward-Context-4.html',fs.readFileSync('preview.template','utf8').replace('__DATA__',JSON.stringify(data)));
