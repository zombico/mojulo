// node scripts/webgpu-geocube/biology/build.mjs OUT [recipe.json]
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {nodes,links,routes,planBiology} from '../../../lib/graph/exhibit/rails/biology.js';
import {scaleReport} from '../../../lib/graph/exhibit/scales.js';
const [dir,file]=process.argv.slice(2);
if(!dir)throw Error('Supply an output directory');
const pack=file==='--pack';
const raw=file&&!pack?JSON.parse(readFileSync(file,'utf8')):null;
const custom=raw?planBiology(raw.design??raw):null;
const base=mkdtempSync(join(tmpdir(),'biology-'));
const local=name=>fileURLToPath(new URL(name,import.meta.url));
function run(script,...args){execFileSync(process.execPath,[local(script),...args],{stdio:'inherit'})}
try{
 mkdirSync(dir,{recursive:true});
 run('atlas/build.mjs',base);
 run('breath/build.mjs',base);
 run('../bloodstream/build.mjs',join(base,'blood.html'));
 run('../chirality-classroom.mjs',join(base,'mirror.html'));
 const template=readFileSync(local('studio.html'),'utf8');
 const assets={};
 for(const [id,node] of Object.entries(nodes)){
  let page=readFileSync(join(base,id+'.html'),'utf8');
  const css=node.atlas?'':['alveoli','exchange','transport'].includes(id)?'':node.recipe?'#wrap{height:min(100vh,69.64vw)}':
   id==='blood'?'#stage{height:100vh;min-height:415px}header small,#tools a,section,footer{display:none}h1{font-size:31px}#caption{font-size:14px}':
   'details,footer,main>p,h1,header small{display:none}main{padding:8px}canvas{height:40vh;min-height:175px}.row{padding:4px 0}';
  page=page.replace('</style>',()=>css+'</style>');
  // The companion studies expose measurements in their existing DOM.
  // The adapter reads displayed values, never an independent estimate.
  if(!node.illustration){
   const reading=node.atlas||['exchange','transport'].includes(id)?"el('reading').textContent":id==='blood'?
    "el('title').textContent+' · '+(el('speedLabel').hidden?el('deg').value:el('rate').value+' playback')+' · '+el('result').textContent":
    "el('sign').textContent+' turns · radius '+el('r').value+' · rotation '+el('deg').value+' · length '+el('length').textContent+' · RMS gap '+el('gap').textContent";
   page+=`<script>addEventListener('message',event=>{
    if(event.source!==parent||event.data!=='measure')return;
    const el=id=>document.getElementById(id);
    parent.postMessage({study:'${id}',reading:${reading}},'*');
   });</script>`;
  }
  assets[id]=gzipSync(page).toString('base64');
  node.scaleLabel=scaleReport([node.scale]).rungs[0].name;
 }
 function write(name,selection,studio){
  const ids=studio?Object.keys(nodes):selection.steps;
  const pick=obj=>Object.fromEntries(ids.map(k=>[k,obj[k]]));
  const data={studio,selection,nodes:pick(nodes),assets:pick(assets),routes:studio?routes:[],links:studio?links:{}};
  const json=JSON.stringify(data).replaceAll('<','\\u003c');
  writeFileSync(join(dir,name+'.html'),template.replace('/*PLAN*/',()=>planBiology.toString()).replace('DATA_HERE',()=>json));
 }
 write(pack?'biology-assets':'Biology-Studio',custom||planBiology(routes[0]),true);
 for(const route of pack?[]:custom?[custom]:routes){
  const plan=planBiology(route),name=route.title?.replaceAll(' ','-')||'Custom';
  write(name,plan,false);
  writeFileSync(join(dir,name+'.json'),JSON.stringify({question:plan.question,minutes:plan.minutes,steps:plan.steps},null,2)+'\n');
 }
}finally{rmSync(base,{recursive:true,force:true})}
