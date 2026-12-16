/**
 * glide — a body CARRIED (a cue's `glide: { who, to, seconds? | speed?, face? }`, playscape/ui/cast.js): straight lines
 * through the air from point to point, its height with it, each leg eased in and out (smoothstep on the leg's own
 * time): a ship come in over the field, a pod lowered on its cables and set in the ground, a lift. No ground snap, no
 * walls, no gait: it is moved, it does not walk. It holds at the last point (facing `face` there), and says `arrive`
 * at each point as a walk does (the cast's facts read `arrivals`), so a scene's `until: { arrive }` waits for it.
 *
 *   glide { points: [[x, y, z | null]], names?, seconds? | speed?, face?, walk? }   (a null z: the body's height as it
 *                         starts; seconds the whole way, else speed m/s, GLIDE.speed; walk: it walks its gait instead of
 *                         being carried, at an even pace, facing along each leg, its gaitPhase on a cycle a stride: the
 *                         body's `stride`, else its rule's, else 2.4 m; its height still carried, no ground snap)
 *   walk: 'paced'        one destination, distance-driven walk/jog/sprint with a push-off, brake and turn
 *   finish                (a skipped scene) every glide lands at its last point, facing, the arrive fact said
 *   stop                  the glide ends where it is
 *
 * Opt-in (compose.js EMISSION_OPT_IN `glide`): composed into a page only when its events carry a glide, so a page without
 * one keeps every byte. The cast's own ops run first (castOps wrapped); as a body owner just ahead of the cast's (198 <
 * 200) it has the body while it is carried.
 *
 *   e.glide   { points, names, legs: [seconds], i, u, from, face }
 *
 * BUILDER CONTRACT (compose.js): import-free; deterministic (no dice).
 */
export const GLIDE = Object.freeze({ speed: 4 });

export function buildGlide(E) {
  const { registerBodyOwner } = E;
  const DEG = Math.PI / 180, SPEED = 4;
  // Integrate a trapezoidal speed profile. At the midpoint we travel at cruise speed.
  const launch = 0.14, brake = 0.24, area = 1 - (launch + brake) / 2;
  function fraction(k) {
    if (k < launch) return k * k / (2 * launch * area);
    if (k > 1 - brake) return 1 - (1 - k) * (1 - k) / (2 * brake * area);
    return (k - launch / 2) / area;
  }
  function turn(a, b, u) {
    const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return a + delta * u * u * (3 - 2 * u);
  }
  function pace(from, to, seconds, heading) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const speed = seconds > 0 ? length / (seconds * area) : 0;
    const [mode, stride] = speed > 4.2 ? ['sprint', 3.15] : speed > 2.35 ? ['jog', 2.25] : ['walk', 1.4];
    // Finish on a planted foot. Only adjust the stride for complete half-cycles.
    const steps = length ? Math.max(1, Math.round(2 * length / stride)) : 0;
    return { mode, heading, cycles: steps / 2, length };
  }
  function step(e, dt) {
    const G = e.glide, t = e.transform;
    G.u += dt;
    if (G.clip) G.phase = Math.min(0.999, G.phase + dt / G.duration);
    if (G.turnFrom != null && G.face != null) t.heading = turn(G.turnFrom, G.face, Math.min(1, G.phase * 2.4));
    while (G.u >= G.legs[G.i]) {
      const p = G.points[G.i];
      G.u -= G.legs[G.i]; t.pos[0] = p[0]; t.pos[1] = p[1]; t.pos[2] = p[2];
      const last = G.i === G.points.length - 1;
      e.arrivals = (e.arrivals || 0) + 1; e.arrivedAt = G.names[G.i]; e.arrivedLast = last;
      if (last && G.pace) {
        e.gaitPhase = G.pace.cycles;
        e.locomotion = 'idle';
      }
      if (last) { e.glide = null; e.held = true; if (G.face != null) t.heading = G.face; if (Array.isArray(e.vel)) e.vel = [0, 0, 0]; e.moving = false; return; }
      G.from = p.slice(); G.i++;
    }
    const p = G.points[G.i], f = G.from, k = Math.min(1, G.u / Math.max(1e-6, G.legs[G.i])), s = G.pace ? fraction(k) : G.walk ? k : k * k * (3 - 2 * k);
    const was = [t.pos[0], t.pos[1]];
    for (let j = 0; j < 3; j++) t.pos[j] = f[j] + (p[j] - f[j]) * s;
    if (Array.isArray(e.vel)) e.vel = [0, 0, 0];
    if (G.pace) {
      const P = G.pace;
      const course = P.length ? Math.atan2(p[1] - f[1], p[0] - f[0]) : P.heading;
      t.heading = turn(P.heading, course, Math.min(1, k / launch));
      if (k > 1 - brake && G.face != null) t.heading = turn(course, G.face, (k - 1 + brake) / brake);
      e.gaitPhase = s * P.cycles;
      // Let the idle blend start as the last step lands, before the final heading takes over.
      e.locomotion = P.mode;
      e.moving = P.length > 0 && k < 0.94;
      return;
    }
    // (walked: at an even pace, facing along the leg, its gait's phase on by the ground it covers, a cycle a stride)
    if (G.walk) {
      const d = Math.hypot(t.pos[0] - was[0], t.pos[1] - was[1]);
      if (Math.hypot(p[0] - f[0], p[1] - f[1]) > 1e-6) t.heading = Math.atan2(p[1] - f[1], p[0] - f[0]);
      e.gaitPhase = (e.gaitPhase || 0) + d / G.stride; e.locomotion = 'forward'; e.moving = true;
      return;
    }
    e.moving = false;
  }
  const castOps = E.castOps;
  E.castOps = function (state, ops) {
    // Keep pin / release and arrival order on a skip, when the bus sends every cue together.
    if (ops && ops.length > 1 && ops.some(o => o && (o.op === 'pin' || o.op === 'glide'))) {
      for (const op of ops) E.castOps(state, [op]);
      return;
    }
    for (const o of ops || []) {
      if (o && o.op === 'finish') for (const w of state.entities) if (w.glide) {
        const G = w.glide;
        if (w.forms && E.finishGlideForm) E.finishGlideForm(w, state);
        G.i = G.points.length - 1; G.u = G.legs[G.i]; step(w, 0);
      }
      if (o && (o.op === 'stop' || o.op === 'walk') && state.byId[o.who]) state.byId[o.who].glide = null;
    }
    castOps(state, (ops || []).filter((o) => !(o && o.op === 'glide')));
    for (const o of ops || []) {
      if (!o || o.op !== 'glide') continue;
      const e = state.byId && state.byId[o.who];
      if (!e || e.isCamera || e.downed || e.gone || !Array.isArray(o.points) || !o.points.length) continue;
      const from = e.transform.pos.slice(0, 3), z0 = from[2];
      const points = o.points.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [p[0], p[1], Number.isFinite(p[2]) ? p[2] : z0]);
      if (!points.length) continue;
      const lens = points.map((p, i) => { const q = i ? points[i - 1] : from; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); });
      const sum = lens.reduce((a, b) => a + b, 0);
      const speed = Number.isFinite(o.seconds) && o.seconds > 0 ? (sum || 1e-6) / o.seconds : Number.isFinite(o.speed) && o.speed > 0 ? o.speed : SPEED;
      if (e.pin) e.pin = null;
      e.route = null; e.held = false; e.pose = null;
      const paced = o.walk === 'paced' ? pace(from, points[0], sum / speed, e.transform.heading || 0) : null;
      e.glide = { ...(['lookUp','flinch','regret'].includes(o.clip) ? { turnFrom: e.transform.heading || 0 } : {}), ...(paced ? { pace: paced } : {}), ...(o.clip ? { clip: o.clip, phase: 0, duration: o.seconds } : {}), points, names: points.map((_, i) => (Array.isArray(o.names) && typeof o.names[i] === 'string' ? o.names[i] : String(i))), legs: lens.map((l) => sum === 0 && o.clip ? o.seconds / lens.length : l / speed), i: 0, u: 0, from, face: Number.isFinite(o.face) ? o.face * DEG : null, ...(o.walk ? { walk: true, stride: (e.body && e.body.stride > 0 ? e.body.stride : e.rule && e.rule.stride > 0 ? e.rule.stride : 2.4) } : {}) };
    }
  };
  registerBodyOwner('glide', (e, input, dt) => {
    if (!e.glide) return false;
    if (e.gone || e.downed) { e.glide = null; return false; }
    step(e, dt);
    return true;
  }, 198);
}
