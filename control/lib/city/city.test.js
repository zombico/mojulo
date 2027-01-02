import { expect, test } from 'vitest';
import { createShiftBus, makeDistrict } from './index.mjs';

const quay = {
  id: 'quay', columns: 4, rows: 3, tile: 6, gate: 0,
  tiles: { r: {}, '.': {}, k: { half: 2 } },
  generate: () => 'rr..' + '.k..' + '....',
};

function keeper() {
  let lamps = 0;
  return {
    light() { lamps++; },
    capture() { return { lamps }; },
    restore(record) {
      if (!Number.isSafeInteger(record?.lamps) || record.lamps < 0) throw Error('Invalid lamp count');
      lamps = record.lamps;
    },
  };
}

test('the same district works with zero jobs or two independent jobs', () => {
  const empty = makeDistrict(quay);
  const staffed = makeDistrict(quay, ['east', 'west'].map(id => ({ id, create: keeper })));
  const game = staffed.spawn();
  game.jobs.east.light();
  game.go(5);
  game.tick(.25);
  const record = game.save();
  expect(record.jobs).toEqual({ east: { lamps: 1 }, west: { lamps: 0 } });
  expect(empty.spawn().save().jobs).toEqual({});
  expect(() => empty.open(record)).toThrow();
  const resumed = staffed.open(record);
  resumed.tick(10);
  expect(staffed.where(resumed.walker.x, resumed.walker.z)).toBe(1);
  record.jobs.west.lamps = -1;
  expect(() => staffed.open(record)).toThrow('Invalid lamp count');
  expect(resumed.save().jobs).toEqual(game.save().jobs);
  expect(resumed.save().jobs.west.lamps).toBe(0);
});

test('two couriers can use the same route without sharing a timer or reward', () => {
  function courier() {
    const job = {
      kind: 'shift', id: 'quay-run', mode: 'route', vehicle: 'satchel', cabs: ['bag'],
      depot: [0, 0, 0], stops: [{ at: [6, 0, 0], radius: .25 }],
      hold: .4, repeat: false, reward: [{ item: 'coin', n: 30 }],
    };
    const shift = createShiftBus(job, { player: 'hero', i: 0, resolve() {} });
    shift.send('mounted', { mount: 'bag', rider: 'hero' });
    shift.send('enter', { zone: 'shift-quay-run-1' });
    shift.send('shift:hold:quay-run');
    return shift;
  }
  const first = courier(), second = courier();
  const tick = ({ rules, bus }) => rules.processEvents(bus, rules.tickTimers(bus, .1));
  for (let i = 0; i < 4; i++) tick(first);
  expect(first.v['held:bag:coin']).toBe(30);
  expect(second.v['held:bag:coin']).toBe(0);
  for (let i = 0; i < 4; i++) tick(second);
  expect(second.v['held:bag:coin']).toBe(30);
  expect(first.v['held:bag:coin']).toBe(30);
});
