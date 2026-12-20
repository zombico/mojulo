import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {brotliCompressSync as encode,brotliDecompressSync as decode,constants} from 'node:zlib';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {readPCB} from './pcb.mjs';
import {analyze,pack,router} from './paths06.mjs';
import {signals} from './signals06.mjs';
import {digest} from './trials.mjs';

const [pcb,log,out]=process.argv.slice(2);
const board=readPCB(readFileSync(pcb,'utf8'));
const {envs}=JSON.parse(readFileSync(log,'utf8'));
const reference=JSON.parse(readFileSync(new URL('study05.json',import.meta.url)));
const analysis=analyze(board);
const summary={revision:board.rev,graph:analysis.report,stored:{},signals:signals(envs,reference)};
if(out) mkdirSync(out,{recursive:true});
function store(name,object) {
  const bytes=Buffer.from(JSON.stringify(object));
  const archive=encode(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:6}});
  const restored=decode(archive);
  assert.ok(bytes.equals(restored));
  summary.stored[name]={json:bytes.length,brotli:archive.length};
  if(out) writeFileSync(join(out,name+'.br'),archive);
  return JSON.parse(restored);
}
const restored=store('source',board);
assert.equal(digest(restored),digest(board));
summary.graph.allEdgeRecords=restored.edges.length;
store('routing',{rev:board.rev,view:'routing',files:board.files,
  entries:board.cards.filter(c=>c[3]).map(([i,k])=>[k,i]),edges:analysis.edges});
for(const view of ['canonical','shortest','reach']) {
  const map=store(view,pack(board,analysis,view));
  const route=router(map);
  for(const [,start] of map.entries) {
    const goal=board.files.indexOf('control/lib/graph/worlds/world-scene.js');
    if(goal>=0) assert.ok(route(start,goal));
  }
}
console.log(JSON.stringify(summary,null,2));
