import { expect, it } from 'vitest';
import { arenaSealVar, lowerWaveGauntlet } from './wave-gauntlet.js';

it('signals a gate-free duel to the score from entry until clear', () => {
  const arena = { waves: [{ foes: ['boss'] }], enter: { at: [12, 16, 0] }, seals: [] };
  const { world } = lowerWaveGauntlet({ id: 'tasks', arenas: [arena] }, { i: 0, player: 'hero' });
  const flag = arenaSealVar('tasks', 0);
  expect(world.vars[flag]).toBe(0);
  expect(world.reactions.filter(r => r.var === flag)).toEqual([
    { on: '__wg_tasks:in:0', do: 'set', var: flag, to: 1 },
    { on: '__wg_tasks:cleared:0', do: 'set', var: flag, to: 0 },
  ]);
  expect((world.entities ?? []).some(e => e.type === 'seal')).toBe(false);
});
