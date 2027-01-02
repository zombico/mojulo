import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compareDecision,playDecision} from './course-decision.js';
import {paintingEdition} from '../visual-development/edition.js';
import {getDb,closeDb} from '../../db/index.js';

const stage=vi.hoisted(()=>({}));
vi.mock('./auto-audit-runner.js',()=>({
  coursePage:async()=>({html:stage.html,visit:fn=>{
    stage.pages++;
    return fn({evaluate:(_,plan,bridge,omit)=>stage.trial(plan,omit)},null);
  }})
}));

const spec={route:[1,2],omit:'jump'};
function course(){
  const face=(a,b)=>({group:'floor',corners:[[-3,a,0],[3,a,0],[3,b,0],[-3,b,0]]});
  return {ref:'run',manifest:{entities:[{pilotable:true,id:'actor',rule:{type:'platform',jump:4},
    transform:{heading:Math.PI/2,pos:[0,0,0]}}],faces:[face(-4,1),face(2,7)],
    earthMatter:{floor:2,history:['rain']},game:{mechanics:[{kind:'reach-exit',at:[0,6,1]}]}}};
}
const tape={source:'0123456789abcdef',...spec,secondAt:22,takeoff:30,fork:30,
  runs:[[30,0,0,0,0],[1,1,0,1,1],[3,1,0,0,0]]};
const camera={pos:[2,-5,4],target:[0,3,0],vfov:52};
let home;
beforeEach(()=>{
  home=mkdtempSync(join(tmpdir(),'prime-'));
  vi.stubEnv('SQLITE_PATH',':memory:');
  vi.stubEnv('MOJULO_OUTCOMES_DIR',home);
  getDb().prepare("INSERT INTO sketches(ref,title,manifest_json) VALUES ('run','run','{}')").run();
  stage.pages=0;
  stage.html='rules A';
  stage.trial=(plan,omit)=>({opening:{grounded:true},landed:!omit,recording:{...tape,source:plan.source},
    end:[0,3,0],landing:omit?null:{pilot:'actor',tick:32,sample:2,floor:2,position:[0,3,0],material:{status:'absent'}},
    trace:[[0,0,0,1],[0,1,1,0],[0,3,0,1],[0,4,0,1]]});
});
afterEach(()=>{
  closeDb();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  rmSync(home,{recursive:true,force:true});
});

describe('first supported arrival',()=>{
  it.each(['absent','unobserved','outside','inside'])('distinguishes %s',mode=>{
    let tick=0;
    const actor={grounded:true,transform:{pos:[0,0,0]}};
    const snapshot=()=>({steps:tick,marks:2+Number(mode==='inside' && tick>=33),
      contact:mode==='inside',conditions:{seed:24},applied:['rain']});
    vi.stubGlobal('window',{__mojCtrl:{world:{pilotId:'actor',byId:{actor}}},
      __mojEarth:mode==='unobserved'?null:{snapshot},cap:{step(){
        tick++;
        actor.grounded=tick!==32;
        actor.transform.pos=tick<32?[0,0,0]:tick===32?[0,2,1]:[0,tick-30,0];
      }}});
    const plan={...spec,recording:tape,floors:[[[-3,-4,0],[3,1,0]],[[-3,2,0],[3,7,0]]],
      patch:mode==='absent'?undefined:{floor:2}};
    const r=playDecision(plan,{g:'cap',step:'step'},false);
    expect(r.landing).toMatchObject({tick:32,sample:2,position:[0,3,0]});
    expect(r.end).toEqual([0,4,0]);
    const m=r.landing.material;
    if(mode==='absent'||mode==='unobserved'){
      expect(m.status).toBe(mode);
      expect(m.added).toBeUndefined();
    }else expect(m).toMatchObject({status:'observed',contact:mode==='inside',added:Number(mode==='inside')});
  });
});

describe('inherit a measured crossing',()=>{
  it('keeps the exact motion through a camera change and reversible layer edit',async()=>{
    const level=course();
    const {recording}=await compareDecision(level,spec);
    const decision={...spec,recording};
    const painting={camera,w:160,h:96,sample:'landing'};
    const input={ref:'book',rehearse:{study:'painting',decision,painting}};
    const first=await paintingEdition(input,level);
    expect(first.observation).toBe('inherited');
    expect(first.report.guide.sample).toBe(2);
    expect(first.report.guide.landing.tick).toBe(32);
    painting.layers=[{id:'ink',marks:[{tool:'ink',width:5,color:'#996611',points:[[40,10],[40,60]]}]}];
    const edited=await paintingEdition(input,level);
    expect(readFileSync(edited.path).equals(readFileSync(first.path))).toBe(false);
    painting.layers[0].opacity=0;
    const hidden=await paintingEdition(input,level);
    expect(readFileSync(hidden.path)).toEqual(readFileSync(first.path));
    painting.camera={...camera,target:[1,3,0]};
    const moved=await paintingEdition(input,level);
    expect(moved.report.guide.feet).not.toEqual(first.report.guide.feet);
    expect(moved.report.guide.position).toEqual(first.report.guide.position);
    expect(stage.pages).toBe(2);
    await compareDecision(level,decision);
    expect(stage.pages).toBe(4);
  });
  it.each(['history','jump','controls','scene','corruption','deletion'])('remeasures on %s',async(change)=>{
    const level=course();
    const {recording}=await compareDecision(level,spec);
    const decision=structuredClone({...spec,recording});
    if(change==='history')level.manifest.earthMatter.history=[];
    if(change==='jump')level.manifest.entities[0].rule.jump++;
    if(change==='controls')decision.recording.runs[2][1]=0;
    if(change==='scene')stage.html='rules B';
    if(change==='corruption')getDb().prepare("UPDATE course_observations SET body='{}'").run();
    if(change==='deletion'){
      getDb().prepare("DELETE FROM sketches WHERE ref='run'").run();
      expect(getDb().prepare('SELECT * FROM course_observations').all()).toHaveLength(0);
      getDb().prepare("INSERT INTO sketches(ref,title,manifest_json) VALUES ('run','run','{}')").run();
    }
    const result=await compareDecision(level,decision,{inherit:true});
    expect(result.observation).toBe('measured');
    expect(stage.pages).toBe(4);
    expect(getDb().prepare('SELECT * FROM course_observations').all()).toHaveLength(1);
  });
  it('rejects claims in the recipe and refuses a missing pose',async()=>{
    const level=course();
    const {recording}=await compareDecision(level,spec);
    await expect(compareDecision(level,{...spec,recording,landing:{}},{inherit:true})).rejects.toThrow();
    stage.html='no landing';
    const trial=stage.trial;
    stage.trial=(p,o)=>({...trial(p,o),landing:null,landed:false});
    const args={rehearse:{decision:{...spec,recording},painting:{camera,sample:'landing'}}};
    expect((await paintingEdition(args,level)).blocked).toMatch(/No landing/);
    args.rehearse.painting.sample=1;
    expect((await paintingEdition(args,level)).report.guide.landing).toBeUndefined();
  });
});
