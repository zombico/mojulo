import { expect, it } from 'vitest';
import { buildBus } from '../worlds/event-bus.js';
import { composeMechanics } from './mechanics.js';
import { connectShops } from './city-services.js';

const B = buildBus();
const shift = (service, mode, params) => ({ kind: 'shift', mode, service, id: service, repeat: true,
  depot: [0,0,0], cabs: [service], hold: .1, ...params });
const point = x => ({ at: [x,0,0] });
function play(jobs) {
  connectShops(jobs);
  const { events } = composeMechanics([{ kind:'bag', slice:'bag' }, ...jobs, { kind:'reach-exit', at:[999,999,0] }],
    { storeSchema: { slices: [{ name:'bag', kind:'inventory' }, { name:'hero', kind:'character' }] }, player: 'hero', spawn:[0,0,0] });
  const s = B.createBusState(events, events.entities);
  const send = (type, fields) => B.processEvents(s,[{ type, ...fields }]);
  const advance = seconds => B.processEvents(s,B.tickTimers(s,seconds));
  function stop(id,n) {
    send('mounted',{ mount:id, rider:'hero' });
    send('enter',{ zone:'shift-'+id+'-'+n });
    send('shift:hold:'+id);
    advance(.1);
    send('shift:let:'+id);
    send('dismounted',{ mount:id, rider:'hero' });
    expect(s.metrics.dropped).toBe(0);
  }
  return { v:s.vars, send, advance, stop };
}

it('clears each kerb independently and reopens it as bags accumulate', () => {
  const { v, advance, stop } = play([shift('garbage','collect',{ load:2, stops:[point(50),point(90)] })]);
  stop('garbage',1);
  stop('garbage',2);
  expect(v['flag-stop-garbage-1']).toBe(1);
  expect(v['service-garbage-1']).toBe(0);
  advance(37);
  expect(v['service-garbage-1']).toBe(1);
  expect(v['flag-stop-garbage-1']).toBe(0);
  expect(v['flag-stop-garbage-2']).toBe(1);
  advance(240);
  expect(v['service-garbage-1']).toBe(4);
});

it('sells only stocked goods to arriving passengers, with no phantom first-stop sale', () => {
  const bus = shift('bus','route',{ stops:[30,70,500].map(x => ({ ...point(x), riders:1 })) });
  const courier = shift('courier','route',{ marker:'parcel', stops:[point(80)] });
  const { v, stop, advance } = play([bus,courier]);
  expect(bus.stops[2].customer).toBeUndefined();
  stop('courier',1);
  expect(v['service-courier-1']).toBe(3);
  advance(23);
  stop('bus',1);
  expect(v['riding-bus']).toBe(2);
  expect(v['service-bus-1']).toBe(0);
  expect(v['service-courier-1']).toBe(3);
  stop('bus',2);
  expect(v['held:bag:coin']).toBe(2);
  expect(v['service-courier-1']).toBe(2);
  stop('bus',3);
  advance(220);
  expect(v['service-courier-1']).toBe(0);
  expect(v['service-bus-1']).toBe(5);
  stop('bus',1);
  expect(v['held:bag:coin']).toBe(2);
});

it('builds on the assigned site only once per accepted delivery', () => {
  const site = { ...point(50), frame:{ id:'lot' } };
  const { send, v } = play([shift('heavy','haul',{ site, back:[0,0,0] })]);
  const deliver = () => send('enter',{ zone:'shift-heavy-site' });
  deliver();
  expect(v['service-heavy-1']).toBe(0);
  for (let n=1;n<=4;n++) {
    send('mounted',{ mount:'heavy', rider:'hero' });
    deliver(); deliver();
    expect(v['service-heavy-1']).toBe(Math.min(n,3));
    send('dismounted',{ mount:'heavy', rider:'hero' });
  }
});
