import { it, expect } from 'vitest';
import { hijackCityWorld } from './hijack-city.js';
import { runSteps } from './runner.js';
import { cityGuide } from './city-guide.js';
import { phoneUi } from './phone-ui.js';
import { proveErrands, lastStageManifests } from './errand-proof.js';

it('offers and guides civilian jobs on a fresh district without the contact chain', () => {
  const world = hijackCityWorld(), steps = runSteps(world, { ref: 'roles' });
  const level = steps.find(x => x.key.startsWith('level-')).order.manifest;
  const phone = phoneUi(level, level.manaHud.phone), guide = cityGuide(level);
  expect(phone.apps[0].name).toBe('Jobsified');
  expect(guide.roles).toBe(true);
  expect(guide.vehicles.some(v => v.cabs.includes(phone.apps[0].tasks.find(t => t.id === "bus-route").cabs[0]))).toBe(true);
  const proofs = proveErrands(world, lastStageManifests(steps));
  for (const id of ['fare', 'bin-round', 'heavy-haul', 'bus-route', 'office-temp', 'groundskeeping', 'courier-run', 'mail-round']) {
    const task = phone.apps.flatMap(a => a.tasks).find(t => t.id === id);
    expect(task, id).toBeDefined();
    expect(task.open).toBeUndefined();
    expect(task.has).not.toBe('held:bag:fake-id');
    const round = guide.rounds.find(r => r.id === id);
    expect(round, id).toMatchObject({ when: task.took, from: -1 });
    for (const s of guide.steps.slice(round.at, round.end)) expect(s.at, s.id).toBeTruthy();
    expect(proofs.find(p => p.errand === id), id).toMatchObject({ proved: true });
  }
}, 300000);
