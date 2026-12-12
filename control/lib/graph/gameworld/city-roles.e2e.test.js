import { it, expect } from 'vitest';
import { hijackCityWorld } from './hijack-city.js';
import { runSteps } from './runner.js';
import { cityGuide } from './city-guide.js';
import { jobStopsOf } from '../scene/channels/job-stops.js';
import { phoneUi, phoneTasks, PHONE_UI } from './phone-ui.js';
import { proveErrands, lastStageManifests } from './errand-proof.js';

it('offers and guides civilian jobs on a fresh district without the contact chain', () => {
  const world = hijackCityWorld(), steps = runSteps(world, { ref: 'roles' });
  expect(steps.find(s => s.key === 'game').order.ui).toMatchObject({menu:'dispatch',theme:{tokens:{accent:'#ffc447'}}});
  const level = steps.find(x => x.key.startsWith('level-')).order.manifest;
  const services = level.game.mechanics.filter(j => j.service);
  expect(services.map(j => j.service).sort()).toEqual(['bus','courier','garbage','heavy']);
  expect(services.find(j => j.service === 'bus').stops.some(q => q.customer)).toBe(true);
  const { sites, field } = jobStopsOf(level);
  expect(sites.length).toBeGreaterThan(0);
  expect(field.briefs.map(b => b.role)).toEqual(expect.arrayContaining(['Building inspector','Property agent','Local journalist']));
  expect(field.home).toEqual(level.game.mechanics.find(m => m.id === 'office-temp' && m.kind === 'shift').depot);
  const desk = steps.filter(x => x.key.startsWith('level-')).flatMap(x => x.order.manifest.play?.minigames ?? []).find(g => g.id === 'field-desk');
  expect(desk).toMatchObject({ game:'deskwork', purse:'held:bag:coin' });
  expect(desk.if).toBeUndefined();
  const phone = phoneUi(level, level.manaHud.phone), guide = cityGuide(level);
  expect(phone.apps[0].name).toBe('Jobsified');
  expect(guide.roles).toBe(true);
  const app = phone.apps[0], tasks = phoneTasks(app, { [app.sub]: 1, 'service-bus-route-2': 3 }, PHONE_UI);
  expect(tasks.find(t => t.id === 'task:bus-route').lines[0].text).toContain('3 waiting');
  expect(guide.steps.find(s => s.id === 'stop-bus-route-5').when).toBe('round-paid-bus-route');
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
