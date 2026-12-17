import { traceRay } from './geodesic.js';

// The two direct images of a distant beacon. Shoot from the outside in
// on each side, stopping at the first match before any winding branches.
export function lensPair(distance, sourceDeg = 6, k = 0.04) {
  if (!(distance >= 15 && distance <= 65 && sourceDeg >= 0 && sourceDeg <= 10))
    throw Error('Lens pair requires 15–65 Rs and a source offset of 0–10 degrees.');
  const rad = Math.PI / 180;
  function image(side) {
    const residual = angle => {
      const a = angle * rad;
      const ray = traceRay([distance,0,0], [-Math.cos(a),Math.sin(a),0], { k, maxSteps: 12000 });
      if (ray.fate !== 'escaped') throw Error('No direct escaped image in bracket');
      return Math.atan2(ray.dir[1], -ray.dir[0]) / rad - side * sourceDeg;
    };
    let high = 50;
    while (high > 1 && residual(high - 1) > 0) high--;
    let low = high - 1;
    for (let i = 0; i < 28; i++) {
      const mid = (low + high) / 2;
      if (residual(mid) > 0) high = mid;
      else low = mid;
    }
    if (Math.abs(residual(high)) > 0.001) throw Error('Unresolved lens image');
    return side * high;
  }
  const primary = image(1), secondary = image(-1);
  return { sourceDeg, primary, secondary, imageSeparation: primary - secondary, unit: 'deg' };
}

export function lensModel(mass) {
  return { system: 'light', laws: [
    { law: 'schwarzschild', mass: mass + ' M☉' },
    { law: 'observer', distance: '900 km', inclination: '90°' },
  ], observe: [{ quantity: 'imageSeparation', sourceDeg: 6 }] };
}
