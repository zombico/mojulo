import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {mkdtemp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modelWork} from './model-work.mjs';
import {editionWork} from './edition-work.mjs';
import {paintingEdition} from '../graph/visual-development/edition.js';
import {journeyEdition} from '../world/journey/edition.mjs';

let home;
beforeEach(async()=>{
  home=await mkdtemp(join(tmpdir(),'consent-'));
  vi.stubEnv('MOJULO_HOME',home);
  vi.stubEnv('MOJULO_OUTCOMES_DIR',join(home,'art'));
});
afterEach(async()=>{vi.unstubAllEnvs();await rm(home,{recursive:true,force:true});});
const files=async()=>(await readdir(home,{recursive:true})).sort();
const model=work=>modelWork({work});
const edition=(work,run=paintingEdition)=>editionWork({work},{},run);
const keep=['shipped','paperCost'];
const once={name:'paperCost',before:120,after:180};
const edit={set:{paper:3},once};
const check=from=>({from,ask:{need:'check'}});
async function dispatch(){
  const a=await model({start:{model:{initial:{load:5,fee:3,paper:2,packed:0,shipped:0,revenue:0,paperCost:0},
    next:{packed:'load',shipped:['+','shipped','packed'],revenue:['*','shipped','fee'],paperCost:['*','shipped','paper']},
    steps:14,every:7}},observe:['packed','shipped','paperCost','revenue']});
  const b=await model({from:a.from,set:{fee:4},watch:{keep}});
  return {base:a.from,from:b.from};
}

it('records exactly the measured transition, preserves the raw verdict and leaves siblings alone',async()=>{
  const {base,from}=await dispatch();
  const before=await files();
  expect((await model({from:base})).watchHelp).toContain('watch:{keep:');
  expect((await model({from})).consent).toContain('once:{name,before,after}');
  const preview=await model({from,preview:edit});
  expect(preview.saved).toBe(false);
  expect(preview.preview.watch.spent).toBeUndefined();
  expect(await files()).toEqual(before);
  const c=await model({from,...edit});
  const spent=[{edit:2,...once,firstStep:3}];
  expect(c.savedWatch).toEqual({base,edits:2,keep,spent});
  expect(c.watchCheck).toMatchObject({base,edits:2,verdict:'changed',spent,inherit:['shipped'],
    changed:{paperCost:{edit:2,step:3}}});
  expect(await model(check(c.from))).toEqual(c.watchCheck);
  const opened=await model({from:c.from});
  expect(opened.savedWatch).toEqual(c.savedWatch);
  expect(opened.consent).toMatch(/ask the person.*undo/i);
  expect((await model({from:c.from,ask:{need:'check',base,keep:['shipped']}})).spent).toBeUndefined();
  expect((await model({from,...edit})).from).toBe(c.from);
  const sibling=await model({from,set:edit.set});
  expect(sibling.from).not.toBe(c.from);
  expect(sibling.watchCheck.spent).toBeUndefined();
  expect((await model({from})).savedWatch.spent).toBeUndefined();
});

it('rejects broader, stale and collateral exceptions before saving anything',async()=>{
  const {base,from}=await dispatch();
  const before=await files();
  await expect(model({from:base,...edit})).rejects.toThrow();
  for(const invalid of [null,true,[],{},[once],{...once,name:'revenue'},{...once,before:121},
    {...once,after:181},{...once,after:120},{...once,repeat:true},{...once,after:'180'}]){
    await expect(model({from,set:edit.set,once:invalid})).rejects.toThrow();
  }
  for(const watch of [false,{keep:['paperCost']},{keep,restart:true}]){
    await expect(model({from,...edit,watch})).rejects.toThrow();
  }
  await expect(model({from,set:{load:6},once:{name:'shipped',before:65,after:78}})).rejects.toThrow(/paperCost/);
  expect(await files()).toEqual(before);
});

it('rejects a transient disturbance to another protection even when its final value recovers',async()=>{
  const a=await model({start:{model:{initial:{rate:1,waiting:4,price:0},
    next:{price:'rate',waiting:['max',0,['-','waiting','rate']]},steps:8,every:8}},
    observe:['waiting','price']});
  const b=await model({from:a.from,set:{rate:2},watch:{keep:['waiting','price']}});
  await expect(model({from:b.from,set:{rate:3},once:{name:'price',before:2,after:3}})).rejects.toThrow(/waiting/);
});

it('keeps both facts protected on later searches, edits and undos and accepts a new specific exception',async()=>{
  const {from}=await dispatch();
  const c=await model({from,...edit});
  const before=await files();
  for(const [target,eq] of [['shipped',78],['paperCost',240]]){
    const q=await model({from:c.from,seek:{target,eq,keep:[]}});
    expect(q).toMatchObject({status:'decision needed',savedWatch:c.savedWatch,decision:{owner:'human'}});
    expect(q.proposal).toBeUndefined();
  }
  for(const change of [{set:{paper:4}},{set:{load:6}},{set:{paper:2}},{set:{paper:4},once},
    {set:{paper:4},watch:false},{set:{fee:5},watch:{keep:['shipped']}},{set:{fee:5},watch:{keep,restart:true}}]){
    await expect(model({from:c.from,...change})).rejects.toThrow();
  }
  expect(await files()).toEqual(before);
  const d=await model({from:c.from,set:{fee:5}});
  expect(d.savedWatch.spent).toEqual(c.savedWatch.spent);
  const e=await model({from:d.from,set:{paper:2},once:{name:'paperCost',before:180,after:120}});
  expect(e.savedWatch.spent.map(s=>s.edit)).toEqual([2,4]);
  expect(e.watchCheck.changed.paperCost.edit).toBe(2);
});

it('shows all conflicts or a compatible result against the current state without spending another exception',async()=>{
  const b=await dispatch();
  const c=await model({from:b.from,...edit});
  const from=c.from,before=await files();
  expect((await model({from})).couldAffectProtected).toEqual({fee:[],load:keep,paper:['paperCost']});
  const conflicts=[{name:'shipped',before:65,after:78,firstStep:2},
    {name:'paperCost',before:180,after:216,firstStep:3}];
  const blocked={set:{load:6}};
  const review=await model({from,preview:blocked});
  expect(review).toMatchObject({saved:false,from,savedWatch:c.savedWatch,
    thisEdit:{status:'decision needed',decision:{owner:'human',conflicts}},
    evidence:{checkedSteps:15,effects:{revenue:{before:240,after:288}}}});
  await expect(model({from,...blocked})).rejects.toThrow(/shipped.*paperCost.*Nothing saved/);
  const compatible={set:{fee:5}};
  const estimate=await model({from,preview:compatible});
  expect(estimate).toMatchObject({saved:false,from,
    thisEdit:{status:'compatible',changed:[],preserved:{shipped:65,paperCost:180}},
    evidence:{checkedSteps:15,effects:{revenue:{before:240,after:300}}}});
  expect(await files()).toEqual(before);
  const d=await model({from,...compatible});
  expect(d).toMatchObject({saved:true,thisEdit:estimate.thisEdit,watchCheck:{verdict:'changed'},
    savedWatch:{...c.savedWatch,edits:3}});
  expect(d.evidence.effects).toEqual(estimate.evidence.effects);
});

it('renews a full span without resetting its protections on a conflicting edit',async()=>{
  const {from}=await dispatch();
  let c=await model({from,...edit});
  for(let fee=5;fee<=10;fee++)c=await model({from:c.from,set:{fee}});
  const watch={keep,restart:true};
  expect(c.watchEdits).toBe(8);
  await expect(model({from:c.from,set:{paper:4},watch})).rejects.toThrow();
  const d=await model({from:c.from,set:{fee:11},watch});
  expect(d.watchEdits).toBe(1);
  expect((await model({from:d.from})).savedWatch.keep).toEqual(keep);
  await expect(model({from:d.from,set:{paper:4}})).rejects.toThrow();
  expect((await model(check(c.from))).spent).toHaveLength(1);
});

it('checks painting counts before export, even on a return to the original image',async()=>{
  const layer=(id,x,color)=>({id,marks:[{tool:'fill',color,points:[[x,18],[x+22,18],[x+22,40],[x,40]]}]});
  const painting={w:160,h:96,finish:0,layers:[layer('beacon',40,'#ffaa00'),layer('tower',40,'#273c54'),layer('boat',116,'#038889')]};
  const a=await edition({start:{rehearse:{study:'painting',painting}}});
  const keep=['visible.tower','visible.boat'];
  const b=await edition({from:a.from,move:{layer:'beacon',by:[22,0]},watch:{keep}});
  const once={name:'visible.tower',before:484,after:0};
  const change={from:b.from,move:{layer:'tower',by:[76,0]}};
  const render=vi.fn();
  const before=await files();
  await expect(edition({...change,once:{...once,after:1}},render)).rejects.toThrow();
  expect(render).not.toHaveBeenCalled();
  expect(await files()).toEqual(before);
  const c=await edition({...change,once,watch:{keep}});
  expect(c.savedWatch.spent).toEqual([{edit:2,...once}]);
  expect(c.watchCheck.sameThisRun).toEqual(['visible.boat']);
  expect((await edition({from:c.from})).layerBoundsXYWH).toEqual({
    beacon:[62,18,22,22],tower:[116,18,22,22],boat:[116,18,22,22]});
  const prior=await files();
  const trial=layer=>edition({from:c.from,preview:{move:{layer,by:[-22,0]}}},render);
  expect(await trial('boat')).toMatchObject({saved:false,from:c.from,
    thisEdit:{status:'decision needed',preserved:{'visible.boat':484},
      changed:[{name:'visible.tower',before:0,after:484}]}});
  const estimate=await trial('beacon');
  expect(estimate).toMatchObject({saved:false,thisEdit:{status:'compatible'},
    evidence:{before:[62,18],after:[40,18],changedPixels:968,outsideCrops:0}});
  expect(await files()).toEqual(prior);
  await expect(edition({from:c.from,move:{layer:'tower',by:[-76,0]}},render)).rejects.toThrow(/visible.tower/);
  expect(render).not.toHaveBeenCalled();
  const d=await edition({from:c.from,move:{layer:'beacon',by:[-22,0]}});
  expect(d.thisEdit).toEqual(estimate.thisEdit);
  expect(d.watchCheck).toEqual(await edition(check(d.from)));
  expect(d.savedWatch.spent).toEqual(c.savedWatch.spent);
});

it('supports measurable checkpoint outcomes while declining unmeasured appearance',async()=>{
  const a=await edition({start:{journey:{}}},journeyEdition);
  const start=keep=>edition({from:a.from,season:'winter',watch:{keep}},journeyEdition);
  const b=await start(['forward','hp']);
  const change={play:['W20'],once:{name:'forward',before:0,after:1}};
  const c=await edition({from:b.from,...change},journeyEdition);
  expect(c.savedWatch.spent).toEqual([{edit:2,...change.once}]);
  const d=await start(['forward','appearance']);
  const render=vi.fn();
  await expect(edition({from:d.from,...change},render)).rejects.toThrow(/measurable/);
  expect(render).not.toHaveBeenCalled();
},90000);
