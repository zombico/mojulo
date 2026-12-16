// A linear play shell can stream a walled-core dungeon one room at a time.
// Check the logical graph first. Returning stairs remain geography on this
// one-way campaign. The shell's completed chapters carry the previous grants.
import { readWcd } from '../wcd/wcd.js';
import { stampGameBrief } from './gmn.js';
import { objectiveNames } from '../game/objectives.js';
import { INFILTRATION_TASK } from './infiltration-level.js';

export function compileDungeonPages(source, plan) {
  const dungeon = readWcd(plan.wcd, { levels: plan.levels.map(l => l.id) });
  for (const law of dungeon.laws) if (!law.holds) throw Error(law.says);
  const world = stampGameBrief(structuredClone(source)), path = dungeon.path;
  const page = id => plan.pages?.[id] ?? id;
  const ids = Object.keys(world.levels);
  if (ids.length !== path.length || path.some((id, i) => page(id) !== ids[i]) || dungeon.unbuilt.length ||
      Object.keys(dungeon.spaces).length !== path.length) throw Error('Dungeon pages must follow the complete critical path');
  world.wcd = structuredClone(plan.wcd);
  const grants = { ...plan.terminals.card.gives }, task = objectiveNames(INFILTRATION_TASK).task;
  const inserts = Object.values(plan.terminals).filter(t => t.in);
  if (inserts.some(t => !path.includes(t.in))) throw Error('Terminal outside the critical path');
  for (const [i, id] of path.entries()) {
    const space = world.wcd.spaces[id], level = world.levels[page(id)];
    space.logicalLevel = space.level;
    space.level = page(id);
    const building = level.infiltration.ground.building;
    if (building && space.look) building.look = { ...space.look };
    const light = world.gameBrief?.resolved.light;
    if (building && light && i && id !== dungeon.core) {
      const depth = space.depth / dungeon.spaces[dungeon.core].depth;
      const mood = light[Math.round(depth * (light.length - 1))];
      building.shade ??= Number(((mood === 'noir' ? 0.26 : 0.30) - depth * 0.08).toFixed(3));
    }
    const tasks = level.infiltration.tasks;
    const indexOf = scene => tasks.findIndex(t => t.act === 'scene-end:' + scene);
    for (const scene of [...level.scenes]) {
      const index = indexOf(scene.id);
      if (!scene.when.use || index < 1) continue;
      // A failed condition leaves the one-shot scene available for a retry.
      scene.if = [scene.if ?? [], { var: task, eq: index }].flat();
      const hint = plan.earlyUse?.[scene.id];
      // Share the original input event so there is only one interaction prompt.
      if (hint) level.scenes.push({
        id: 'locked-' + scene.id, when: { on: 'scene:' + scene.id }, once: false,
        if: { var: task, lt: index }, names: hint.names, beats: [{ line: hint.line }],
      });
    }
    for (const t of inserts.filter(t => t.in === id)) {
      const index = indexOf(t.scene);
      if (index < 0 || index >= tasks.length - 1 || !level.scenes.some(s => s.id === t.scene && s.when.use))
        throw Error(id + ': required terminal must precede exit');
      if (t.follow && (!level.scenes.some(s => s.id === t.follow && s.when.on === 'scene-end:' + t.scene) ||
          indexOf(t.follow) !== index + 1)) throw Error(id + ': missing terminal follow-up');
      Object.assign(grants, t.gives);
    }
    if (id === dungeon.core) continue;
    const gate = dungeon.doors.find(d => d.from === id && d.to === path[i + 1])?.gate;
    if (!gate || !(gate.clearance ? grants.clearance >= gate.clearance : gate.power && grants.power === gate.power))
      throw Error(id + ': exit grant missing');
    if (!level.scenes.some(s => indexOf(s.id) === tasks.length - 1 && (s.when.use || s.when.on)))
      throw Error(id + ': missing exit scene');
  }
  return world;
}
