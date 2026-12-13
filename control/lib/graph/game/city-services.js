// District services live on the level bus. Route progress can reset at payday
// without resetting a shop, a building or the people waiting at a stop.
import { lowerMove, NOWHERE } from '../playscape/ui/items.js';

export const serviceKey = (id, k) => `service-${id}-${k + 1}`;

// Link each arrival to the closest delivery point within a short walk.
export function connectShops(legs) {
  const shops = legs.filter(j => j.service === 'courier').flatMap(j =>
    j.stops.map((q,k) => ({ q, event: 'customer:' + serviceKey(j.id,k) })));
  for (const route of legs.filter(j => j.service === 'bus')) {
    for (const stop of route.stops) {
      let best = 240;
      for (const { q, event } of shops) {
        const d = Math.hypot(stop.at[0]-q.at[0], stop.at[1]-q.at[1]);
        if (d < best) { best = d; stop.customer = event; }
      }
    }
  }
}

// Multiple calls may use the same construction lot. One counter per frame.
export function workSites(job) {
  const sites = new Map();
  for (const [i, call] of (job.calls ?? [{ site: job.site }]).entries()) {
    const frame = call.site?.frame;
    if (!frame) continue;
    if (!sites.has(frame.id)) sites.set(frame.id, { ...frame, key: serviceKey(job.id,i), calls: [] });
    sites.get(frame.id).calls.push(i+1);
  }
  return [...sites.values()];
}

export function lowerServices(job, frag) {
  const { id, service, stops = [] } = job, { reactions: R, vars, timers } = frag;
  const emit = (on, type, guard) => R.push({ on, do: 'emit', type, ...(guard ? { if: guard } : {}) });
  const set = (on, key, to) => R.push({ on, do: 'set', var: key, to });
  const pulse = (type, every, guard) => timers.push({ every, emit: { type }, while: guard });
  if (service === 'heavy') {
    for (const site of workSites(job)) {
      const key = site.key, build = 'build:' + key;
      vars[key] = 0;
      for (const n of site.calls) emit('shift:paid:' + id, build, job.calls?.length > 1 ? { var: 'call-' + id, eq: n } : null);
      // Columns, first slab, second storey. The existing core rises two storeys.
      for (let k=0; k<3; k++) {
        const stage = build + ':' + k;
        emit(build, stage, { var: key, eq: k });
        set(stage, key, k+1);
        frag.hud.push({ on: stage, as: 'toast', text: ['Columns installed','First floor poured','Second floor complete'][k], ttl: 3 });
      }
    }
    return;
  }
  // A repeating route clears its flags on the final stop. Keep the guide
  // pointed there until the work is paid, even if the vehicle is in range.
  if (job.repeat && stops.length > 1) {
    const paid = 'round-paid-' + id;
    vars[paid] = 0;
    set(service === 'garbage' ? 'shift:full:' + id : 'shift:stop:1:' + id, paid, 0);
    set('shift:paid:' + id, paid, 1);
  }
  for (const [k,q] of stops.entries()) {
    const key = serviceKey(id,k), hit = `shift:stop:${k+1}:${id}`, grow = 'grow:' + key;
    if (service === 'garbage') {
      const flag = `flag-stop-${id}-${k+1}`;
      vars[key] = 1 + k%3;
      set(hit,key,0);
      // The guide and the collection zone use this same availability flag.
      pulse(grow, 36 + k%5 * 6, { var: key, lt: 4 });
      R.push({ on: grow, do: 'inc', var: key, by: 1, max: 4 });
      set(grow,flag,0);
    } else if (service === 'bus') {
      const riding = 'riding-' + id;
      vars[riding] = 0;
      vars[key] = q.riders ?? 1;
      if (vars[key]) pulse(grow, 22 + k%4 * 4, { var: key, lt: 5 });
      R.push({ on: grow, do: 'inc', var: key, by: 1, max: 5 });
      // Capture the actual queue before clearing it, including at the terminus.
      if (q.customer && /^customer:service-[a-z][a-z0-9-]*-[0-9]+$/.test(q.customer)) emit(hit,q.customer,{ var: riding, gte: 1 });
      for (let n=0;n<=5;n++) {
        const board = 'board:' + key + ':' + n;
        emit(hit,board,{ var: key, eq: n });
        set(board,riding,n);
      }
      set(hit,key,0);
    } else if (service === 'courier') {
      const sale = 'sale:' + key, trade = 'trade:' + key;
      vars[key] = 0;
      set(hit,key,3);
      pulse(trade, 75 + k%3 * 10, { var: key, gte: 1 });
      R.push({ on: trade, do: 'inc', var: key, by: -1, min: 0 });
      // Only a passenger purchase earns a commission. Reserve stock immediately.
      const customer = 'customer:' + key;
      emit(customer,sale,{ var: key, gte: 1 });
      R.push({ on: customer, do: 'inc', var: key, by: -1, min: 0 });
      lowerMove({ item: 'coin', n: 2, from: NOWHERE, to: 'bag', on: sale }, frag);
      frag.hud.push({ on: sale, as: 'toast', text: 'Passenger purchase · +2 coin', ttl: 2.5 });
    }
  }
}
