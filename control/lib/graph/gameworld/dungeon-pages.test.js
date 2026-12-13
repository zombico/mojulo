import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { compileDungeonPages } from './dungeon-pages.js';
import { readGameworld } from './world.js';
import { sceneCues, sceneProgram } from '../playscape/ui/scenes.js';
import { buildSceneRunner } from '../playscape/ui/scene-runner.js';

const recipe = name => JSON.parse(readFileSync(new URL('../../../scripts/spikes/jericho/' + name + '.json', import.meta.url)));
const raw = recipe('world'), plan = recipe('prologue');
const world = compileDungeonPages(raw, plan), game = readGameworld(world);

it('streams a single fortress and preserves the undisclosed core and the return stair', () => {
  expect(game.wcd.laws.filter(l => !l.holds)).toEqual([]);
  expect(game.wcd.spaces['walker-bay']).toMatchObject({ logicalLevel: 'fortress', level: 'aftermath' });
  expect(game.wcd.doors.at(-1)).toMatchObject({ from: 'engineering-lab', to: 'hangar-dock', oneWay: true });
  expect(world.gameBrief.resolved.script).toBe('descent');
  expect(world.levels['engineering-lab'].infiltration.ground.building.shade)
    .toBeLessThan(world.levels['research-wing'].infiltration.ground.building.shade);
  expect(raw.wcd).toBeUndefined();
});

it('rejects missing grants, lost handoffs and a shell that bypasses the critical path', () => {
  const p = recipe('prologue');
  p.terminals.t2.gives.clearance = 2;
  expect(() => compileDungeonPages(raw, p)).toThrow(/exit grant/);
  const w = recipe('world');
  w.levels['engineering-lab'].scenes.at(-1).when.on = 'other';
  expect(() => compileDungeonPages(w, plan)).toThrow(/follow-up/);
  delete w.levels['research-wing'];
  expect(() => compileDungeonPages(w, plan)).toThrow(/critical path/);
});

for (const [id, level] of Object.entries(world.levels)) {
  const uses = level.scenes.filter(s => s.when.use);
  if (!uses.length) continue;
  it(id + ' permits retry after early use and plays each objective scene once', () => {
    const runner = buildSceneRunner(), state = runner.create(sceneProgram({ scenes: game.scenes[id] }));
    for (const scene of uses.reverse()) {
      const index = level.infiltration.tasks.findIndex(t => t.act === 'scene-end:' + scene.id);
      const press = n => {
        runner.hear(state, ['scene:' + scene.id]);
        return runner.step(state, 0.016, { vars: { __obj: n } }).started;
      };
      expect(press(index - 1)).toEqual([]);
      expect(press(index)).toEqual([scene.id]);
      expect(runner.step(state, 0.016, { skip: true }).ended).toEqual([scene.id]);
      expect(press(index)).toEqual([]);
    }
  });
}

it('explains a premature door interaction without a second prompt or a second completion', () => {
  const play = { scenes: game.scenes['prototype-bay-1'] }, runner = buildSceneRunner();
  const state = runner.create(sceneProgram(play)), cues = sceneCues(play);
  const use = cues.find(c => c.id === 'scene-bay-door');
  const hint = cues.find(c => c.id === 'scene-locked-bay-door');
  expect(hint.when).toEqual({ on: use.then.emit });
  for (const index of [1, 1, 2]) {
    runner.hear(state, [use.then.emit, hint.then.emit]);
    expect(runner.step(state, 0.016, { vars: { __obj: index } }).started)
      .toEqual([index === 2 ? 'bay-door' : 'locked-bay-door']);
    runner.step(state, 0.016, { skip: true });
  }
});
