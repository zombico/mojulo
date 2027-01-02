import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {journeyEdition} from '../world/journey/edition.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'intention-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const model=work=>modelWork({work});
const edition=work=>editionWork({work},{},q=>q.journey?journeyEdition(q):paintingEdition(q));
const check=from=>({from,ask:{need:'check'}});
const start={model:{initial:{fee:3,load:5,shipped:0,revenue:0,paperCost:0},
  next:{shipped:['+','shipped','load'],revenue:['*','shipped','fee'],paperCost:['*','shipped',2]},
  steps:13,every:13}};
const observe=['revenue','shipped','paperCost'];
const keep=['shipped','paperCost'];

it('proposes only, carries the same measurements on acceptance and never rebases a watch silently',async()=>{
  const a=await model({start,observe});
  const paths=await readdir(home,{recursive:true});
  const p=await model({from:a.from,seek:{target:'revenue',eq:240,keep}});
  expect(p.proposal.work).toEqual({from:a.from,set:{fee:4},watch:{keep}});
  expect(await readdir(home,{recursive:true})).toEqual(paths);
  const b=await model(p.proposal.work);
  const q=await model({from:b.from,seek:{target:'revenue',eq:300}});
  expect(b.watchCheck).toBeUndefined();
  expect((await model({from:b.from})).savedWatch).toEqual(q.savedWatch);
  expect(q.keep).toEqual(keep);
  expect(q.proposal.work.watch).toBeUndefined();
  expect(q.savedWatch.base).toBe(a.from);
  const c=await model(q.proposal.work);
  expect(c.watchCheck).toEqual(await model(check(c.from)));
  expect(await model(check(c.from))).toMatchObject({base:a.from,edits:2,verdict:'unchanged',inherit:keep});
  expect((await model({from:c.from,seek:{}})).values.revenue).toBe(300);
  for(const extra of [{},{keep:[]}]){
    const conflict=await model({from:c.from,seek:{target:'shipped',eq:130,...extra}});
    expect(conflict).toMatchObject({status:'decision needed',tried:0,saved:false,
      decision:{owner:'human',reason:'protected target',name:'shipped',current:65,requested:{eq:130}}});
    expect(conflict.proposal).toBeUndefined();
  }
  // A separately authorized edit still records the consequence.
  const d=await model({from:c.from,set:{load:10}});
  expect((await model(check(d.from))).changed.shipped.edit).toBe(3);
});

const layer=(id,x,color)=>({id,marks:[{tool:'fill',color,points:[[x,18],[x+22,18],[x+22,40],[x,40]]}]});
const painting={w:160,h:96,finish:0,layers:[layer('beacon',40,'#ffaa00'),layer('tower',40,'#273c54'),layer('boat',116,'#038889')]};
const paint=()=>edition({start:{rehearse:{study:'painting',painting}}});
const move=x=>({layer:'beacon',by:[x,0]});

it('measures composited layer counts on the actual revision, including a later undo',async()=>{
  const {from}=await paint();
  const keep=['visible.tower','visible.boat'];
  const proposal=await edition({from,seek:{target:'visible.beacon',atLeast:400,keep}});
  const b=await edition(proposal.proposal.work);
  const reopened=await edition({from:b.from});
  expect(reopened.savedWatch).toEqual({base:from,keep,edits:1});
  expect((await edition({from:b.from,seek:{}})).savedWatch).toEqual(reopened.savedWatch);
  expect(b.values).toEqual({'visible.beacon':484,'visible.tower':484,'visible.boat':484});
  const c=await edition({from:b.from,move:move(-b.evidence.by[0])});
  expect(c.watchCheck).toEqual(await edition(check(c.from)));
  expect(c.values['visible.beacon']).toBe(0);
  expect(await edition(check(c.from))).toMatchObject({edits:2,base:from,verdict:'unchanged',
    sameThisRun:keep,values:{'visible.tower':484,'visible.boat':484}});
  expect((await edition({from:c.from,ask:{need:'check',base:from,keep:['visible.beacon']}})).changed)
    .toEqual({'visible.beacon':{edit:1,before:0,after:484}});
});

it('can keep a count while replacing the pixels in a protected region',async()=>{
  const {from}=await paint();
  const b=await edition({from,move:move(22)});
  const c=await edition({from:b.from,move:move(8),watch:{keep:['visible.beacon','box'],box:[63,20,3,3]}});
  expect(await edition(check(c.from))).toMatchObject({verdict:'changed',sameThisRun:['visible.beacon'],
    changed:{box:{edit:1,pixel:[63,20]}},values:{'visible.beacon':484}});
  await expect(edition({from,move:move(10),watch:{keep:['visible.missing']}})).rejects.toThrow(/visible/);
});

it('preserves journey measurement types and distinguishes a direction from the whole position',async()=>{
  const {from}=await edition({start:{journey:{world:{side:'left'}}}});
  const seek={target:'discovered',eq:true,keep:['hp','cleared']};
  const trial=await edition({from,seek});
  const b=await edition(trial.proposal.work);
  const c=await edition({from:b.from,season:'winter'});
  expect(c.watchCheck).toEqual(await edition(check(c.from)));
  expect(await edition(check(c.from))).toMatchObject({base:from,edits:2,verdict:'unchanged',
    values:{hp:b.state.hp,cleared:0}});
  const d=await edition({from,play:['W20'],watch:{keep:['right','forward','discovered','state.position']}});
  const answer=await edition(check(d.from));
  expect(answer.changed.forward).toMatchObject({before:0,after:1});
  expect(answer.changed['state.position'].edit).toBe(1);
  expect(answer.sameThisRun).toEqual(['right','discovered']);
},90000);

it('does not erase a change when an operator repeats the same protection on undo',async()=>{
  const a=await paint();
  const keep=['visible.beacon','visible.tower'];
  const b=await edition({from:a.from,move:move(22),watch:{keep}});
  const undo={from:b.from,move:move(-22)};
  const c=await edition({...undo,watch:{keep:[...keep].reverse()}});
  expect(c.from).toBe((await edition(undo)).from);
  expect(c.watchCheck).toEqual(await edition(check(c.from)));
  expect(await edition(check(c.from))).toMatchObject({edits:2,base:a.from,verdict:'changed',
    changed:{'visible.beacon':{edit:1,before:0,after:484}}});
  const reset=await edition({...undo,watch:{keep,restart:true}});
  expect(reset.watchCheck).toBeUndefined();
  expect(await edition(check(reset.from))).toMatchObject({edits:1,base:b.from,
    changed:{'visible.beacon':{edit:1,before:484,after:0}}});
  await expect(edition({...undo,watch:{keep,restart:'yes'}})).rejects.toThrow();
});

it('distinguishes identical boxes from a new region',async()=>{
  const a=await paint();
  const box=[63,20,3,3];
  const b=await edition({from:a.from,move:move(22),watch:{box}});
  const undo={from:b.from,move:move(-22)};
  const c=await edition({...undo,watch:{box:[...box]}});
  expect(c.watchCheck).toEqual(await edition(check(c.from)));
  expect(await edition(check(c.from))).toMatchObject({base:a.from,edits:2,changed:{box:{edit:1}}});
  const other=await edition({...undo,watch:{box:[40,20,3,3]}});
  expect(await edition(check(other.from))).toMatchObject({base:b.from,edits:1,verdict:'unchanged'});
});

it('measures collateral effects on a copy and still finds a compatible change when allowed',async()=>{
  const a=await model({start,observe});
  const {from}=await model({from:a.from,set:{fee:4},watch:{keep}});
  const files=await readdir(home,{recursive:true});
  const goal={target:'revenue',eq:288};
  for(const extra of [{},{keep:[]}]){
    const r=await model({from,seek:{...goal,using:['load'],...extra}});
    expect(r).toMatchObject({status:'decision needed',saved:false,savedWatch:{base:a.from,edits:1,keep},
      decision:{owner:'human',reason:'observed side effect',trial:{input:'model.initial.load',value:6,targetAfter:288,
        effects:{shipped:{before:65,after:78,firstStep:1},paperCost:{before:120,after:144,firstStep:2}}}}});
    expect(r.proposal).toBeUndefined();
  }
  const allowed=await model({from,seek:goal});
  expect(allowed.proposal.work.set).toEqual({fee:4.8});
  expect(allowed.decision).toBeUndefined();
  expect(await readdir(home,{recursive:true})).toEqual(files);
  expect((await model(check(from))).edits).toBe(1);
});

it('distinguishes a protected goal from a satisfied threshold before trying placements',async()=>{
  const a=await paint();
  const {from}=await edition({from:a.from,move:move(22),watch:{keep:['visible.tower','visible.boat']}});
  const files=await readdir(home,{recursive:true});
  const target='visible.tower';
  const q=await edition({from,seek:{target,eq:0}});
  expect(q).toMatchObject({saved:false,tried:0,decision:{owner:'human',current:484,requested:{eq:0}}});
  expect(q.proposal).toBeUndefined();
  const repeated=await edition({from,seek:{target,eq:0,keep:['visible.tower','visible.boat']}});
  expect(repeated.decision).toEqual(q.decision);
  await expect(edition({from:a.from,seek:{target,eq:0,keep:[target]}})).rejects.toThrow();
  const ok=await edition({from,seek:{target,atLeast:400}});
  expect(ok.status).toBe('already met');
  expect(ok.decision).toBeUndefined();
  await expect(edition({from,seek:{target,eq:'0'}})).rejects.toThrow();
  expect(await readdir(home,{recursive:true})).toEqual(files);
});
