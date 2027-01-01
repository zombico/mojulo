// Run with the installed control package and a decision recipe on a copy of its save.
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [, ,pkg,file,expectation] = process.argv;
const load = p=>import(resolve(pkg,p));
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const {getGameVocabHandler}=await load('lib/mcp/tools/create-game.js');
const {designGameHandler:design}=await load('lib/mcp/tools/design-game.js');
const {SketchRepository}=await load('lib/db/repositories/sketches.js');
const {decisionPlan}=await load('lib/graph/game/course-decision.js');
const {ensureToolsRegistered,listTools}=await load('lib/mcp/server.js');
await ensureToolsRegistered();
process.env.MOJULO_TOOL_PACKS='off';
const bytes=JSON.stringify(listTools()).length;
console.log('Flat tool list length',bytes);
assert.ok(bytes<187396);
const card=(await getGameVocabHandler({id:'game-decision'})).card;
assert.match(card.body,/creator/);
assert.match(card.body,/old inputs first/);
const {quickGoalCardById}=await load('lib/graph/gameworld/gameworld-cards.js');
assert.ok(Buffer.byteLength(quickGoalCardById('gameworld-quick-reach').body)<4096);
const recipe=JSON.parse(readFileSync(file));
const {ref,rehearse:{decision:d}}=recipe;
const before=SketchRepository.getByRef(ref).manifest;
const {workingEdits:e}=await design({ref,readout:'changed'});
const m=SketchRepository.getByRef(e.levelRef).manifest;
assert.deepEqual(e.practice.rehearse.decision,{route:[1,2],omit:'jump'});
const {recording}=decisionPlan(m,d);
for (const bad of [{route:[1,1]},{route:[1,99]},{route:[2,1]},{omit:'other'},{secondAt:185},
                   {recording:{...recording,runs:[[9001,0,0,1,0]]}},{recording:{...recording,fork:201}},
                   {recording:{...recording,source:'other'}},{unexpected:true}])
  assert.throws(()=>decisionPlan(m,{...d,...bad}));
await assert.rejects(design({...recipe,run:true}));
await assert.rejects(design({ref,rehearse:{...recipe.rehearse,compare:true}}));
const result=await design(recipe);
assert.equal(result.saved,false);
assert.deepEqual(result.recipe,recipe);
assert.equal(result.report.replayed,true);
assert.equal(result.report.levelChanged,expectation==='edited');
assert.equal(result.report.withoutPress.landed,false);
console.log('Same recording',JSON.stringify(result.report));
if (expectation==='edited') {
  assert.match(m.events.hud[0].text,/strafe.*again in air.*glide/);
  assert.equal(result.report.withPress.landed,true);
  assert.equal(result.report.opening.position[2],.5567);
} else {
  assert.equal(result.report.withPress.landed,true);
  const first=await design(e.practice);
  console.log('First gap',JSON.stringify(first.report));
  assert.equal(first.report.withPress.landed,true);
  assert.equal(first.report.withoutPress.landed,false);
}
assert.deepEqual(SketchRepository.getByRef(ref).manifest,before);
assert.deepEqual(SketchRepository.getByRef(e.levelRef).manifest,m);
console.log('PASS · guidance, recording limits, exclusions, replay and unchanged book and level');
