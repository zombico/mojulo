// Prime 02. All writes go to disposable game copies. Run each history in its own process.
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Session} from 'node:inspector';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const arm=process.argv[3];
if(!process.argv[2]||!['rain','unchanged'].includes(arm))throw Error('Give package directory and rain or unchanged.');
const hash=data=>createHash('sha256').update(data).digest('hex');
const fileHash=path=>hash(readFileSync(path));
const evidence={arm,visit:[],return:[]};
let meter=null;
const root=resolve(process.argv[2]);
const setup=process.argv[4];
const home=setup||mkdtempSync(resolve(tmpdir(),'discern-'));
const load=p=>import(pathToFileURL(resolve(root,p)));
if(!setup)process.on("exit",()=>rmSync(home,{recursive:true,force:true}));
const chromium=process.env.MOJULO_CHROMIUM;
for (const k of Object.keys(process.env)) if(k.startsWith('MOJULO_')) delete process.env[k];
Object.assign(process.env,{HOME:home,MOJULO_HOME:home,MOJULO_DATA_DIR:home,MOJULO_OUTCOMES_DIR:resolve(home,'art'),
  MOJULO_PACKS:'creative',MOJULO_TOOL_PACKS:'on',MOJULO_KEPT:'off',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1',SQLITE_PATH:resolve(home,'game.sqlite')});
if(chromium)process.env.MOJULO_CHROMIUM=chromium;
process.chdir(root);
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const design='design_game',vocab='get_game_vocab';
const seed={ref:'crossing',quick:{world:{id:'crossing',name:'Signal Run'},goal:'reach',gaps:{length:36,sky:'sunset',marker:'light'},hero:{mascot:true}},readout:'changed'};
const bookRef=seed.ref;
const ticket=resolve(home,'visit.json');
if(setup){
  const server=await load('lib/mcp/server.js');
  await server.ensureToolsRegistered();
  const {homePackForTool}=await load('lib/mcp/packs.js');
  let serial=0;
  async function call(tool,args,port='MCP'){
    const pack=homePackForTool(tool)?.id;
    const params=pack?{name:pack,arguments:{tool,args}}:{name:tool,arguments:args};
    const {result,error}=await server.dispatchMcpRequest({jsonrpc:'2.0',id:++serial,method:'tools/call',params},{mcpSessionId:'discern'});
    assert(!error,JSON.stringify(error));
    const text=result.content.filter(c=>c.type==='text').map(c=>c.text).join('\n').trim();
    assert(!result.isError,text.slice(0,800));
    if(meter)meter.push({port,tool,characters:text.length});
    try{return JSON.parse(text)}catch{return text}
  }
  const fixture=await call(design,seed);
  const map=(await call(vocab,fixture.workingEdits.map.get_game_vocab)).card;
  const patch=map.matter.example;
  patch.patch[0].value={floor:2,seed:24,history:arm==='rain'?['rain']:[]};
  assert((await call('update_sketch',patch)).ok);
  const levelRef=fixture.workingEdits.levelRef;
  meter=evidence.visit;
  const w=(await call(design,{ref:bookRef,readout:'changed'})).workingEdits;
  const card=(await call(vocab,w.map.get_game_vocab)).card;

  writeFileSync(ticket,JSON.stringify({levelRef,w,card,visit:evidence.visit}));
  process.exit(0);
}
// Release the full registry before opening Chromium on memory-limited hosts.
execFileSync(process.execPath,['--max-old-space-size=510',fileURLToPath(import.meta.url),root,arm,home],{stdio:['ignore','ignore','inherit']});
const {levelRef,w,card,visit}=JSON.parse(readFileSync(ticket));
evidence.visit=visit;
const {SketchRepository:repo}=await load('lib/db/repositories/sketches.js');
const {rehearse}=await load('lib/mcp/tools/rehearsal.js');
const game=ref=>repo.getByRef(ref).manifest;
async function call(tool,args){
  assert.equal(tool,design);
  global.gc?.();
  console.error('Rehearsing',args.rehearse.study);
  const reply=await rehearse(args,{game});
  meter.push({port:'rehearse',tool,study:args.rehearse.study,characters:JSON.stringify(reply,null,2).length});
  return reply;
}
// Independent witness. Replay ordinary inputs on a fresh capture page. The
// thirty-six extra ticks only begin once the original recording has ended.
function observe(bridge,recording){
  const cap=window[bridge.g],world=window.__mojCtrl.world;
  const pilot=world.byId[world.pilotId],earth=window.__mojEarth;
  const events=[];
  let index=0;
  const step=(forward,strafe,jump,jumpHeld)=>{
    cap[bridge.step]({dt:1/60,input:{forward,strafe,jump:!!jump,jumpHeld:!!jumpHeld},draw:false});
    const ground=earth.snapshot();
    events.push({tick:index++,state:[...pilot.transform.pos.map(v=>+v.toFixed(4)),+!!pilot.grounded],
      marks:ground.marks,depth:ground.last?.depthMM??null});
  };
  const field=earth.snapshot(),centre=earth.read(0,0);
  for(const [count,...controls] of recording.runs) for(let i=0;i<count;i++)step(...controls);
  const prefix=events.length;
  for(let i=0;i<36;i++)step(1,0,false,false);
  return {applied:field.applied,centre,prefix,events};
}
const monitor=new Session();
const profile=arm==='rain';
if(profile)monitor.connect();
const post=(method,params={})=>new Promise((yes,no)=>monitor.post(method,params,(error,r)=>error?no(error):yes(r)));
// These raw V8 counts can include async resumes. Interpret only presence per operation.
async function tally(){
  if(!profile)return;
  const {result}=await post('Profiler.takePreciseCoverage');
  const found={};
  for(const s of result){
    if(!s.url.includes('/lib/graph/'))continue;
    for(const f of s.functions) {
      if(!['compareDecision','withCoursePage','earthReport','placement','paintingEdition','paintPicture','compileSheet'].includes(f.functionName))continue;
      const n=f.ranges[0]?.count;
      if(n>0)found[f.functionName]=(found[f.functionName]??0)+n;
    }
  }
  meter.at(-1).calls=found;
}
const refs=[bookRef,...Object.values(repo.getByRef(bookRef).manifest.made).map(m=>m.ref)];
const snapshot=()=>refs.map(r=>hash(JSON.stringify(repo.getByRef(r).manifest)));
const before=snapshot();
assert.equal(before.length,4);
const row=repo.getByRef(levelRef);
const {earthMatter,...rest}=row.manifest;
evidence.levelWithoutMatter=hash(JSON.stringify(rest));
console.error('Fixture ready',arm);
if(profile){
  await post('Profiler.enable');
  await post('Profiler.startPreciseCoverage',{callCount:true,detailed:false});
}
meter=evidence.visit;
const {floor,...settings}=card.matter.current;
assert.deepEqual(card.matter.current,earthMatter);
const trial=await call(design,w.practice);
await tally();
assert(trial.report.withPress.landed&&!trial.report.withoutPress.landed);
const {decision}=trial.recipe.rehearse;
const recording=decision.recording;
const data=readFileSync(trial.path,'utf8').match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
const review=JSON.parse(data[1]).report;
const [trace,alternative]=review.traces;
const bounds=trial.report.floors[1];
// The target floor is a separate question from the grounded flag at takeoff.
const sample=trace.findIndex(([x,y,z,on])=>on&&x>=bounds[0][0]&&x<=bounds[1][0]&&
  y>=bounds[0][1]&&y<=bounds[1][1]&&Math.abs(z-bounds[0][2])<.025);
assert(sample>0);
const soil=await call(design,{rehearse:{study:'matter',matter:settings}});
await tally();
const picture=w.painting;
picture.rehearse.decision=decision;
Object.assign(picture.rehearse.painting,{sample,w:480,h:270});
const base=await call(design,picture);
await tally();
const g=base.report.guide;
assert.deepEqual(g.position,trace[sample].slice(0,3));
assert.equal(g.tick,recording.takeoff+sample);
assert.equal(g.revision,trial.report.source);
const [x,y]=g.feet;
// A researcher-chosen mark. No attempt to invent a footprint from a rain report.
const edit=JSON.parse(readFileSync(base.files['recipe.json'],'utf8'));
edit.rehearse.painting.layers=[{id:'pointer',marks:[
  {tool:'ink',color:'#31234c',width:4,points:[[x,y-35],[x,y-9]]},
  {tool:'fill',color:'#31234c',points:[[x-6,y-15],[x+6,y-15],[x,y-6]]}
]}];
const marked=await call(design,edit);
await tally();
assert(fileHash(marked.path)!==fileHash(base.path));
assert.deepEqual(marked.report.guide,g);
assert.deepEqual(snapshot(),before);
meter=evidence.return;
// A separately metered revision from the retained recipe and game store.
const retained=JSON.parse(readFileSync(marked.files['recipe.json'],'utf8'));
retained.rehearse.painting.layers[0].opacity=0;
let opacity;
if(profile){
  const hidden=await call(design,retained);
  await tally();
  await post('Profiler.stopPreciseCoverage');
  monitor.disconnect();
  opacity={hidden:fileHash(hidden.path),sheet:fileHash(hidden.files['parts.png']),visible:hidden.report.parts[0].visible};
}else{
  const {repaint}=await import('./repaint.mjs');
  opacity=await repaint(load,retained,marked.report.guide,hash);
}
meter=null;
assert.equal(opacity.hidden,fileHash(base.path));
assert.equal(opacity.sheet,fileHash(marked.files['parts.png']));
assert.equal(opacity.visible,0);
assert(marked.report.parts[0].visible>0);
assert.deepEqual(snapshot(),before);
console.error('Visit and edit complete',arm);
global.gc?.();
const {earthOnLevel}=await load('lib/graph/materials/earth.js');
const {origin,conditions}=earthOnLevel(row.manifest);
assert.deepEqual(conditions,soil.report.conditions);
const {withCoursePage}=await load('lib/graph/game/auto-audit-runner.js');
const witness=await withCoursePage(row,(page,bridge)=>page.evaluate(observe,bridge,recording));
const {events,prefix,centre,applied}=witness;
assert.deepEqual(applied,settings.history);
assert.deepEqual(events.slice(recording.takeoff,prefix).map(e=>e.state),trace);
const at=events[g.tick],first=events.find(e=>e.marks>0);
assert.equal(at.marks,0);
assert(first&&first.tick>=prefix);
const edge=origin[1]-soil.report.fieldWidthM/2;
const contact=origin[1]-2.09;
assert(at.state[1]<edge && first.state[1]>=contact);
assert.deepEqual(snapshot(),before);
Object.assign(evidence,{
  settings,floor,bookListsTerrain:Object.hasOwn(w.map.level,'earthMatter'),levelRevision:g.revision,
  recording:{takeoff:recording.takeoff,controls:hash(JSON.stringify(recording.runs)),sample,tick:g.tick,
    trace:hash(JSON.stringify(review.traces)),bothEnds:[trial.report.withPress,trial.report.withoutPress],
    target:bounds,pose:at.state,omitted:alternative[sample],feet:g.feet,
    reviewContainsTrace:!!review.traces,replyContainsTrace:!!trial.report.traces},
  soil:{origin,edge,contact,centre,applied,changed:soil.report.againstEmptyHistory,
    reportKeys:Object.keys(soil.report),independentContacts:soil.report.independentTestWalk.length},
  play:{marksAtLanding:at.marks,recordingTicks:prefix,marksAtEnd:events[prefix-1].marks,
    firstContact:first,continuedTicks:events.length-prefix,marksAfterContinuing:events.at(-1).marks},
  painting:{guideKeys:Object.keys(g),plain:fileHash(base.path),marked:fileHash(marked.path),
    hidden:opacity.hidden,sheet:fileHash(marked.files['parts.png']),visible:marked.report.parts[0].visible},
  unchangedRecords:before.length
});
// The history control compares outcomes only. The agent-facing measurements
// come from the complete, profiled visit.
if(!profile){
  for(const key of ['visit','return','unchangedRecords','bookListsTerrain'])delete evidence[key];
  delete evidence.recording.replyContainsTrace;
}
console.log(JSON.stringify(evidence,null,2));
process.exit(0);
