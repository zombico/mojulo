// Resolve once at build time for both parked bodies and the models in traffic.
import { CAR_CARDS } from '../car-shelf/car-library.js';
import { VEHICLES, vehicleRule } from '../roads/vehicles.js';
import { CYCLE_ARCHETYPES } from '../cycle-shelf/cycle-archetypes.js';

export function cityDrive(model) {
  const [kind, key] = String(model).split('|')[0].split(':');
  const cls = CAR_CARDS[model]?.class ?? (kind === 'cycle' ? CYCLE_ARCHETYPES[key]?.physics :
    kind === 'loft' || kind === 'site' ? key : null);
  return vehicleRule(Object.hasOwn(VEHICLES, cls) ? cls : 'midsize', { tuning: 'arcade' });
}

// A pooled model has baked wheels. Limit visual suspension travel at the
// extremities so tyres stay close to the surface even on long vehicles.
export function cabMotion(b, e, dt) {
  const v = e.speed || 0, [hw, hl] = e.mount.hull;
  const k = 1 - Math.exp(-10 * dt);
  const accel = dt > 0 && b.lastSpeed != null ? (v - b.lastSpeed) / dt : 0;
  b.lastSpeed = v;
  const lat = v * v * Math.tan(e.steerAngle || 0) / (e.rule.wheelbase || 2.8);
  const travel = a => Math.max(-.055, Math.min(.055, a * .005));
  b.dive = (b.dive || 0) * (1 - k) + travel(accel) * k / Math.max(1, hl);
  b.lean = (b.lean || 0) * (1 - k) + travel(lat) * k / Math.max(1, hw);
}
