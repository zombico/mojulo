// A short boom cast from the actor, not the look-ahead point. Sweep the camera
// radius against the collision boxes and check the drawn mesh along the centre.
// The solver only adjusts elevation and range, never the player's compass heading.
export function tacticalBoom(state, pivot, yaw, pitch, length, boxes, ray, dt, radius) {
  const x = -Math.cos(yaw), y = -Math.sin(yaw);
  function probe(angle) {
    const d = [x*Math.cos(angle), y*Math.cos(angle), Math.sin(angle)];
    let range = length;
    for (const box of boxes || []) {
      let near = -Infinity, far = Infinity;
      for (let i=0; i<3; i++) {
        const a = box.min[i]-radius-pivot[i], b = box.max[i]+radius-pivot[i];
        if (Math.abs(d[i]) < 1e-7) {
          if (a > 0 || b < 0) { far = -Infinity; break; }
        } else {
          near = Math.max(near, (d[i] > 0 ? a : b)/d[i]);
          far = Math.min(far, (d[i] > 0 ? b : a)/d[i]);
        }
      }
      if (near >= 0 && far >= near) range = Math.min(range, near);
    }
    const hit = ray(pivot, d, range + radius);
    return Math.max(0.05, Math.min(range, hit-radius));
  }
  const base = probe(pitch);
  // Hold the last clear angle through small gaps between pillars. A low lintel
  // benefits from flattening the boom, a crate from raising it.
  state.wait = (state.wait || 0) - dt;
  if (base > length * 0.87) {
    state.clear = (state.clear || 0) + dt;
    if (state.clear > 0.18) state.offset = 0;
  } else {
    state.clear = 0;
    if (state.wait <= 0 || (base < 1.25 && !state.pressed)) {
      state.wait = 0.12;
      let best = Math.min(base, 3.8), target = pitch;
      for (const angle of [0.075, 0.68, 1.04, 1.38, 1.49]) {
        const score = Math.min(probe(angle), 3.8) - Math.abs(angle-pitch)*0.55;
        if (score > best + 0.32) { best = score; target = angle; }
      }
      state.offset = target-pitch;
    }
  }
  state.pressed = base < 1.25;
  const k = state.range == null ? 1 : 1-Math.exp(-dt*(base < 1.25 ? 11 : 6));
  state.lift = (state.lift || 0) + ((state.offset || 0)-(state.lift || 0))*k;
  const angle = Math.max(-0.24, Math.min(1.50, pitch+state.lift));
  const safe = Math.abs(state.lift) < 0.0001 ? base : probe(angle);
  const last = state.range ?? safe;
  state.range = Math.min(safe, last + (safe-last)*(1-Math.exp(-dt*4)));
  const flat = state.range*Math.cos(angle);
  return [pivot[0]+x*flat, pivot[1]+y*flat, pivot[2]+state.range*Math.sin(angle)];
}
