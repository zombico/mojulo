// Study 34. Trace suggestion, hypothetical locked pitch and actual composition separately.
import assert from 'node:assert/strict';
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
const { producerSteps } = await import('../lib/graph/gameworld/goalposts.js');
const { railSheet, nearestRails } = await import('../lib/graph/gameworld/rails.js');
const { readGenre, cubeOfWorld } = await import('../lib/graph/gameworld/intent.js');
const { pitchStart } = await import('../lib/graph/gameworld/pitch-start.js');
const { composeGameworld } = await import('../lib/graph/gameworld/compose.js');
for (const clause of [
  'one courier delivers alone',
  'two couriers share a screen',
  'two couriers share a screen and either courier can deliver from the shared bag',
  'two couriers help each other',
  'two couriers share a screen but only the lead can deliver',
]) {
  const brief = 'A top-down adventure in a village where ' + clause;
  const near = producerSteps({ brief }).find(s => s.step === 'rail').nearest ?? [];
  assert.deepEqual(near, nearestRails(brief));
  const rail = near[0]?.id;
  const sheet = rail && railSheet(rail);
  const pitch = { brief, rail: { from: rail, size: 'designed' } };
  if (rail) {
    assert.equal(pitchStart(pitch), null);
    assert.ok(producerSteps(pitch).some(s => s.step === 'lock'));
  }
  const laid = rail && pitchStart({ id: 'post', name: 'Post', brief, rail: { ...pitch.rail, locked: true } });
  const book = composeGameworld({ prompt: brief, levels: 1, seed: 306 });
  const { from, cube } = cubeOfWorld(book);
  assert.deepEqual([rail, sheet?.from, sheet?.starts, laid?.laid?.by],
    ['fable-of-artesia', 'action-rpg', 'action-rpg', 'compose']);
  assert.equal(readGenre(brief)?.id, 'top-down-adventure');
  assert.equal(from, 'top-down-adventure');
  assert.equal(cube.soul?.seats, undefined);
  assert.equal(cube.soul?.contest, undefined);
  console.log({ clause, rail, preferred: sheet?.from, starter: sheet?.starts, laid: laid?.laid?.by,
    genre: readGenre(brief)?.id, from, soul: cube.soul });
}
