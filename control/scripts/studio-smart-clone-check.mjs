// Run with Node on an isolated fixture. No engine checkout or renderer required.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recover } from './studio-smart-clone-study.mjs';

const dir = mkdtempSync(join(tmpdir(), 'mojulo-adopt-'));
const recipe = join(dir, 'recipe');
const save = (ref, data) => writeFileSync(join(recipe, ref + '.json'), JSON.stringify(data));
const campaign = (...refs) => save('game', {kind:'game', levels:refs.map(ref => ({ref}))});
try {
  mkdirSync(recipe);
  campaign('survey');
  assert.throws(() => recover(dir), /ENOENT/);
  const world = {
    camera: {scanTimes:[null,10]},
    game: {levelRef:'survey', mechanics:[{kind:'objectives', tasks:[
      {kind:'reach'}, {id:'t2', kind:'scan', seconds:6},
    ]}]},
  };
  save('survey', world);
  const before = recover(dir);
  assert.equal(before.levels[0].scans[0].agrees, false);
  assert.equal(before.levels[0].scans[0].rulePath, '/game/mechanics/0/tasks/1/seconds');
  world.camera.scanTimes[1] = 6;
  save('survey', world);
  const after = recover(dir);
  assert.equal(after.levels[0].scans[0].agrees, true);
  assert.deepEqual(before.sources[0], after.sources[0]);
  assert.notEqual(before.sources[1].sha256, after.sources[1].sha256);
  delete world.camera;
  save('survey', world);
  assert.equal(recover(dir).levels[0].scans[0].agrees, null);
  world.game.levelRef = 'other';
  save('survey', world);
  assert.throws(() => recover(dir), /contract mismatch/);
  campaign('../survey');
  assert.throws(() => recover(dir), /Invalid/);
  campaign('linked');
  symlinkSync('survey.json', join(recipe, 'linked.json'));
  assert.throws(() => recover(dir), /regular recipes/);
  console.log('Smart Clone recipe checks passed');
} finally {
  rmSync(dir, { recursive:true, force:true });
}
