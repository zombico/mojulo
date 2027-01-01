// Pass a package path and two unedited phase 19 exported level recipe paths.
// Use an isolated home. A sibling NAME-hero.json can supply the saved figure for NAME-level.json.
import { pathToFileURL } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

const [, , pkg, ...files] = process.argv;
if (!files.length) throw new Error('Supply an exported level recipe.');
const root = pathToFileURL(resolve(pkg) + '/');
const load = name => import(new URL(name, root));
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const { jumpRoute, witnessJumps, JUMP_WALK } = await load('lib/graph/game/jump-witness.js');
const { withTraversalPage } = await load('lib/motion/world-frames.js');
const { resolveWorldScene } = await load('lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await load('lib/graph/scene/scene-three.js');
const { auditSteps, decide } = await load('lib/graph/gameworld/runner.js');
const { probeShowsCompletion } = await load('lib/graph/game/game-audit.js');

async function trial(name, source, edit = () => {}) {
  const m = structuredClone(source);
  edit(m);
  const route = jumpRoute(m);
  const { payload } = await resolveWorldScene({ ref:m.game.levelRef, manifest:m }, {});
  const html = emitThreeWorld({ ...payload, inline:true, capture:true, walk:false, decollide:true });
  const result = await withTraversalPage(html, async (page, bridge) => {
    // A diagnostic recorder wraps the capture hook. Forward inputs unchanged.
    await page.evaluate(b => {
      const cap = window[b.g], step = cap[b.step].bind(cap), trace = [];
      window.recordedInputs = trace;
      cap[b.step] = spec => {
        const value = step(spec);
        const w = window.__mojCtrl.world, p = w.byId[w.pilotId];
        const [, y, z] = p.transform.pos;
        trace.push([Math.round(y*1000), Math.round(z*1000), +!!spec.input.jump, +!!p.grounded]);
        return value;
      };
    }, bridge);
    const result = await page.evaluate(witnessJumps, route, bridge);
    const trace = await page.evaluate(() => window.recordedInputs);
    console.log(JSON.stringify({name, route, trace}));
    return result;
  });
  const { witness, probe } = result;
  console.log(JSON.stringify({ name, witness, game:probe.game }));
  if (name === 'original') {
    assert.equal(witness.holds, true);
    assert.equal(probeShowsCompletion(probe).completable, true);
    assert.deepEqual(witness.resets.map(r=>r.omitted), route.floors.slice(1).map((_,i)=>i+1));
    assert.equal(witness.landed, route.floors.length-1);
    assert.equal(probe.game.levelRef, m.game.levelRef);
  } else assert.equal(witness.holds, false);
  return result;
}

for (const file of files) {
  const m = JSON.parse(readFileSync(file,'utf8'));
  const heroFile = file.replace(/-level\.json$/, '-hero.json');
  if (heroFile !== file && existsSync(heroFile)) {
    const { heroRef, ...figure } = m.figures.hero;
    m.figures.hero = { ...figure, layered:JSON.parse(readFileSync(heroFile, 'utf8')) };
  }
  const order = {manifest:m};
  const steps = [{key:'level-test-0',ref:m.game.levelRef,order},{key:'game',ref:'test',ready:true}];
  const [audit] = auditSteps(steps,[{level:'test',index:0,section:'islands'}]);
  assert.equal(audit.order.walk, JUMP_WALK);
  const [ordinary] = auditSteps(steps,[{level:'test',index:0,section:'trail'}]);
  assert.equal(ordinary.order.walk,'climbs');
  assert.equal(decide(audit,{order:ordinary.print,stored:'same'},'same'),'remake');
  assert.equal(decide(audit,{order:audit.print,stored:'same'},'same'),'keep');
  assert.equal(decide(audit,{order:audit.print,stored:'same'},'changed'),'remake');
  assert.throws(()=>jumpRoute({...m,faces:[]}),/separate landings/);
  assert.throws(()=>jumpRoute({...m,game:{mechanics:[{...m.game.mechanics[0],at:m.entities[0].transform.pos}]}}),/final landing/);
  await trial('original',m);
  if (file !== files[0] || process.env.ORIGINAL_ONLY) continue;
  const bridge = await trial('walkable bridge',m,copy=>{
    const lo = copy.colliders[1].max[1], hi = copy.colliders[2].min[1];
    copy.faces.push({corners:[[-1,lo,0],[1,lo,0],[1,hi,0],[-1,hi,0]],fill:'#888888',doubleSided:true});
    copy.colliders.push({min:[-1,lo,-1],max:[1,hi,0]});
  });
  assert.match(bridge.witness.reason,/gap 2 without a jump/);
  const short = await trial('weak jump',m,copy=>{copy.entities[0].rule.jumpSpeed=1;});
  assert.match(short.witness.reason,/gap 1 failed/);
  const lost = await trial('no recovery',m,copy=>{copy.game.fall='none';});
  assert.match(lost.witness.reason,/without returning to spawn/);
  assert.equal(lost.witness.resets.length,0);
}
