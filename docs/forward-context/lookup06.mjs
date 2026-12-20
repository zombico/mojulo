import {readFileSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import {router} from './paths06.mjs';
import {openPCB} from './pcb.mjs';

const [op='help',from,to]=process.argv.slice(2);
const load=name=>JSON.parse(brotliDecompressSync(readFileSync(new URL(name,import.meta.url))));
if(op==='route') {
  const map=load('canonical.br');
  const start=new Map(map.entries).get(from);
  const end=map.files.indexOf(to);
  if(start===undefined || end<0) throw Error('Use a card key and exact target path from this revision');
  const path=router(map)(start,end);
  console.log(JSON.stringify({rev:map.rev,kind:'canonical static route',path:path?.map(
    ([a,b,kind,line,source])=>[map.files[a],line,kind,map.files[b],source])??null}));
} else if(op==='links') {
  const b=load('source.br'),i=b.files.indexOf(from);
  if(i<0) throw Error('Use an exact file path');
  const offset=Number(to??0);
  if(!Number.isSafeInteger(offset)||offset<0) throw Error('Invalid offset');
  const all=b.edges.filter(([a,z])=>a===i||z===i);
  console.log(JSON.stringify({rev:b.rev,total:all.length,next:offset+8<all.length?offset+8:null,
    rows:all.slice(offset,offset+8).map(([a,z,k,l,s])=>[b.files[a],l,k,b.files[z],s])}));
} else if(op==='full') {
  const b=load('source.br');
  console.log(JSON.stringify(openPCB(b)(JSON.parse(from))));
} else {
  console.log('route <card key> <exact target path> | links <path> [offset] | full <Study 02 JSON query>');
}
