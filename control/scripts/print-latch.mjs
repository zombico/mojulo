import {latchPlan,componentGraph} from '../lib/graph/fabricator/print-job.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {loadManifold} from '../lib/graph/scene/manifold-union.js';
import {readMaster,toolingStl} from '../lib/graph/tooling/mould-io.js';
import {quarterTurn,checkLatch} from '../lib/graph/tooling/latch.js';

const args=process.argv.slice(2);
if(args.length!==2||args.includes('--help')){
  console.log('mojulo script print-latch REQUEST.json NEW_DIR — mm. See lib/graph/tooling/print-latch.md');
  process.exit(args.includes('--help')?0:2);
}
try{
  const [file,out]=args.map(s=>resolve(process.env.MOJULO_INVOKE_CWD||process.cwd(),s));
  const {plan,job}=latchPlan(JSON.parse(readFileSync(file,'utf8')));
  const {request}=job;
  const wasm=await loadManifold();
  if(!wasm)throw Error('Install manifold-3d');
  const kit=quarterTurn(wasm.Manifold,request);
  const design={...componentGraph(plan,job),mechanism:{
    axis:[0,0,1],positiveZ:'toward feet',knobFromPrintX:-90,lockZ:90,
    order:['receiver','cover','knob','turn','pin']}};
  const files=new Map();
  for(const part of design.parts){
    const {id,source}=part;
    const bytes=toolingStl(kit.bodies.get(id));
    kit.bodies.set(id,readMaster(wasm,bytes));
    part.sha256=createHash('sha256').update(bytes).digest('hex');
    files.set(source,bytes);
  }
  const report={...checkLatch(wasm.Manifold,kit,request),fabrication:design.fabrication};
  const gauges={version:1,units:'mm',parts:design.parts.filter(p=>['knob','pin'].includes(p.id)),
    instances:['knob','pin'].map(id=>({id,part:id}))};
  for(const [i,clearance] of [.2,.3,.4].entries()){
    const id='fit-'+(i+1),source=id+'.stl';
    const bytes=toolingStl(quarterTurn(wasm.Manifold,{...request,clearance}).gauge(i+1));
    readMaster(wasm,bytes).delete();
    gauges.parts.push({id,source,clearance,sha256:createHash('sha256').update(bytes).digest('hex')});
    gauges.instances.push({id,part:id});
    files.set(source,bytes);
  }
  const bed={units:'mm',design:'design.json',bed:request.bed??[200,200,200],gap:4,margin:5};
  const trial={...bed,design:'gauges.json'};
  mkdirSync(out);
  for(const [name,data] of files)writeFileSync(resolve(out,name),data);
  for(const [key,value] of Object.entries({request,plan,design,report,bed,gauges,trial}))
    writeFileSync(resolve(out,key+'.json'),JSON.stringify(value,null,2)+'\n');
  console.log(JSON.stringify({out,flags:report.solidModel.flags,notice:report.notice}));
}catch(e){console.error('print-latch: '+e.message);process.exitCode=1;}
