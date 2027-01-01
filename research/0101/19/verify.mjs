// Run from the repository, or pass the absolute path to the installed Mojulo package.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const root = process.argv[2] ? pathToFileURL(process.argv[2] + '/') : new URL('../../../control/', import.meta.url);
await (await import(new URL('scripts/register-loader.mjs', root))).registerMojuloLoader();
const game = file => import(new URL('lib/graph/gameworld/' + file + '.js', root));
const { quickWorld, readQuick } = await game('quick');
const { cubeOfWorld } = await game('intent');
const { gameStages } = await game('levels');
const { islandOrder } = await game('island-course');
const world = options => quickWorld({ id: 'archipelago', quick: { goal: 'reach', ...options } });

test('Default trail and climb keep their ground', () => {
  for (const options of [{}, {climb:true}]) {
    const stages = gameStages(world(options));
    assert.ok(stages.length && stages.every(s => s.section !== 'islands'));
  }
});
test('Reject ambiguous or unsupported settings', () => {
  for (const q of [{goal:'collect'}, {climb:true}, {hero:false}, {gaps: true}, {gaps:{sky:'dawn'}},
    {gaps:{marker:'tree'}}, {gaps:{length:27}}, {gaps:{length:57}}, {gaps:{depth:1}}])
    assert.throws(() => readQuick({goal:'reach', gaps:{}, ...q}));
});
for (const length of [28,34,36,40,56]) test('Floor, collider and exit agree at ' + length + ' m', () => {
  const w = world({gaps:{length, ...((length % 4) ? {} : {marker:'light',sky:'sunset'})}});
  const {cube} = cubeOfWorld(w);
  assert.equal(cube.space.levelForm,'course');
  assert.ok(cube.power.rules.includes('platform'));
  const stages = gameStages(w);
  assert.equal(stages.length,1);
  assert.equal(stages[0].section,'islands');
  const {args:{manifest:m},laws} = islandOrder(stages[0], {ref:'arc',heroRef:'hero'});
  assert.ok(laws.length && laws.every(l=>l.holds));
  const floors = m.faces.filter(f=>f.group==='floor');
  assert.ok(floors.length>=3);
  assert.equal(floors.length,m.colliders.length);
  for (const [i,f] of floors.entries()) {
    const box = m.colliders[i];
    assert.deepEqual(box.min.slice(0,2),f.corners[0].slice(0,2));
    assert.deepEqual(box.max,f.corners[2]);
    if (i) assert.ok(box.min[1]>m.colliders[i-1].max[1]);
  }
  const goal = m.game.mechanics[0], last=m.colliders.at(-1);
  assert.equal(goal.kind,'reach-exit');
  assert.equal(goal.marker,!!(length%4));
  assert.equal(goal.planar,false);
  assert.ok(goal.at[1]-goal.radius>last.min[1] && goal.at[1]+goal.radius<last.max[1]);
  if (!goal.marker) assert.deepEqual(m.sfx[0].at,goal.at);
  assert.equal(m.game.fall.mode,'respawn');
});
