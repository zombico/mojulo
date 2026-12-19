// Study 00. Run with Node from a checkout. No renderer, package install or agent needed.
// Optional arguments are the author's and editor's JSON files, in that order.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readWeather, skyAt} from '../../control/lib/graph/weather/weather.js';
import {readEnvironment} from '../../control/lib/graph/era/environment.js';
import {makeSoil} from '../../control/scripts/webgpu-geocube/soil.mjs';

const files = process.argv.slice(2);
assert.ok(files.length === 0 || files.length === 2, 'supply both snapshots or neither');
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const [before, after] = files.length ? files.map(read) : read(new URL('./signal-point.json', import.meta.url));
assert.equal(before.length, 2);
const path = before[0].manifest, room = before[1].manifest;
assert.equal(path.show, 'path');
assert.equal(path.trail.ground.water.coast, true);
assert.equal(path.hour, 'dawn');
assert.equal(path.weather, 'rain');
assert.equal(room.show, 'room');
assert.equal(room.weather, undefined); // no explicit rain; does not prove visible shelter
assert.equal(room.cube.from, path.cube.from);
assert.equal(room.cube.era, path.cube.era);
const expected = structuredClone(before);
expected[0].manifest.hour = 'dusk';
assert.deepEqual(after, expected);
assert.throws(() => readEnvironment({deformation:true}), /local water simulation/);
assert.equal(readEnvironment({water:{simulation:'local'},deformation:true}).water.cohesion,true);

// Deliberately manual adapter. Separate samples, not a connected scene.
// Exercise the existing strength calculation using identical synthetic strides.
function sample(manifest, soft) {
  const soil = makeSoil();
  const sky = skyAt(readWeather(manifest.weather), manifest.seed, 0);
  assert.equal(sky.is, 'rain');
  soil.weather(sky.is);
  soil.tick(1);
  const ground = () => ({water:false, clay:1, soft});
  for (const x of [0, .3, .6]) soil.walk([x,0,0], .1, ground);
  const result = {wet:soil.wet, strengths:soil.marks.map(m=>m.strength)};
  soil.weather('clear');
  soil.tick(24);
  assert.equal(soil.wet, 0);
  assert.equal(soil.marks.length, 0);
  return result;
}
const baseline = sample(path,.5);
assert.deepEqual(baseline, sample(after[0].manifest,.5));
assert.deepEqual(baseline, {wet:.48,strengths:[.24]});
assert.deepEqual(sample(path,1).strengths,[.48]);
assert.deepEqual(sample(path,0).strengths,[]);

// Negative control: a climate state is not automatically a soil command.
const storm = skyAt(readWeather('downpour'), path.seed, 0);
assert.equal(storm.is,'downpour');
const direct = makeSoil();
direct.weather(storm.is);
direct.tick(1);
console.log(JSON.stringify({edit:'hour only', baseline, downpourDirectWet:direct.wet}));
