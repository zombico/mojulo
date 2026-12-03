/**
 * crush.js — GALAXY CRUSH: Galaxy Boy's chest armor's super (gameworld/galaxy-gear.js `chest`). The damage the hero takes
 * fills it; full, its press (the transform press, `input.transform`: B / L3) sets it off. He floats where he stands,
 * invincible, while a black hole opens on him (the page's: scene/channels/controllable/crush-view.js); at its `beat` the
 * hole bursts, a nuke on the screen: every foe on it struck for `damage`. Then he drops back into play.
 *
 *   rule.crush: {
 *     hits     the hits taken that fill it (8)
 *     damage   what the nuke deals every foe on the screen (120)
 *     seconds  how long it plays, he held and invincible through it (1.6)
 *     beat     the share of it the hole grows before it bursts (0.45)
 *     reach    metres round him it reaches where no side map's camera frames a screen (12)
 *   }
 *
 * `e.crush` says where it is: { fill (0 … 1), on, t (seconds into it), at (where he floats), burst (the nuke landed),
 * readies, count, struck (the foes the last struck) }. "On the screen" is the side map's frame (sidemap.js `e.frame`: the
 * lane's span and the height the camera shows), else `reach` round him. A foe is a body of the foes' team, hittable,
 * neither downed nor gone, nor invincible itself.
 *
 * Import-free (the page runs this source via toString(), compose.js); emitted only into a page whose world has a body
 * whose rule carries `crush`: every other page and world keeps every byte.
 */
export function buildCrush(E) {
  const { armReaction } = E;
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const cfgOf = (C) => ({ hits: Math.max(1, Math.round(num(C.hits, 8))), damage: Math.max(0, num(C.damage, 120)), seconds: Math.max(0.2, num(C.seconds, 1.6)),
    beat: Math.max(0.05, Math.min(0.95, num(C.beat, 0.45))), reach: Math.max(1, num(C.reach, 12)) });

  // the screen the nuke strikes: the side map's frame where a camera frames one, else a reach round him
  function onScreen(state, e, cfg) {
    const cam = state.entities.find((x) => x && x.rule && x.rule.zones && x.frame);
    if (cam) { const F = cam.frame; return (q) => q[1] >= F.s0 && q[1] <= F.s1 && q[2] >= F.z0 - 1 && q[2] <= F.z1 + 1; }
    const p = e.transform.pos;
    return (q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) <= cfg.reach;
  }
  function nuke(state, e, cfg) {
    const seen = onScreen(state, e, cfg); let n = 0;
    for (const f of state.entities) {
      if (!f || f === e || f.team !== 'foes' || f.downed || f.gone || f.invincible || !f.body || !f.transform || !seen(f.transform.pos)) continue;
      f.hitFlash = state.time; f.hits = (f.hits || 0) + 1; f.lastHitBy = e.id; f.lastHitDmg = cfg.damage; f.lastHitDmgN = f.hits;
      if (Number.isFinite(f.body.hp)) f.body.hp = Math.max(0, f.body.hp - cfg.damage);
      if (armReaction) armReaction(f, 'topple', true); else if (Number.isFinite(f.body.hp) && f.body.hp <= 0) { f.downed = true; f.moving = false; }
      n++;
    }
    return n;
  }
  // held where he floats, still, invincible: asserted before and after the step (other systems clear `invincible`)
  function hold(e) {
    const C = e.crush;
    e.transform.pos[0] = C.at[0]; e.transform.pos[1] = C.at[1]; e.transform.pos[2] = C.at[2];
    if (e.vel) { e.vel[0] = 0; e.vel[1] = 0; e.vel[2] = 0; }
    if (e.drive) { e.drive[0] = 0; e.drive[1] = 0; }
    e.invincible = true; e.foeMercyT = Math.max(e.foeMercyT || 0, 0.05); e.dashT = 0; e.charging = false;
  }

  const step = E.stepWorld;
  E.stepWorld = function stepWithCrush(state, input, dt, hooks) {
    const bodies = state.entities.filter((e) => e && e.rule && e.rule.crush && !e.downed);
    if (!bodies.length) return step(state, input, dt, hooks);
    for (const e of bodies) {
      const C = e.crush || (e.crush = { fill: 0, on: false, t: 0, at: null, burst: false, readies: 0, count: 0, struck: 0, held: false, seen: e.hits || 0, ready: false });
      const cfg = cfgOf(e.rule.crush);
      // (the press: the pilot's, on its edge)
      const press = e.id === state.pilotId && !!(input && input.transform);
      if (press && !C.held && !C.on && C.fill >= 1 - 1e-9) { C.on = true; C.t = 0; C.at = e.transform.pos.slice(); C.burst = false; C.fill = 0; C.count++; C.struck = 0; }
      C.held = press;
      if (C.on) hold(e);
    }
    const out = step(state, input, dt, hooks);
    for (const e of bodies) {
      const C = e.crush, cfg = cfgOf(e.rule.crush);
      if (C.on) {
        hold(e); C.t += dt;
        if (!C.burst && C.t >= cfg.beat * cfg.seconds) { C.burst = true; C.struck = nuke(state, e, cfg); }
        if (C.t >= cfg.seconds) { C.on = false; e.invincible = false; e.foeMercyT = Math.max(e.foeMercyT || 0, 0.5); }
        C.seen = e.hits || 0;   // (no hit fills it while it plays: he takes none)
      } else {
        // the damage he takes fills it: a hit a share, `hits` of them full
        const h = e.hits || 0;
        if (h > C.seen) C.fill = Math.min(1, C.fill + (h - C.seen) / cfg.hits);
        C.seen = h;
      }
      const ready = !C.on && C.fill >= 1 - 1e-9;
      if (ready && !C.ready) C.readies++;
      C.ready = ready;
    }
    return out;
  };
  // the bus hears it (castFacts, wrapped): `crush:ready` the moment it fills, `crush:on`, `crush:burst` { struck } the
  // nuke landing, `crush:off`
  const baseFacts = E.castFacts;
  if (baseFacts) E.castFacts = function castFacts(state, prev) {
    const out = baseFacts(state, prev);
    for (const e of state.entities) {
      const C = e && e.crush; if (!C) continue;
      const key = '__crush:' + e.id, was = (prev && prev[key]) || null, cur = { r: C.readies, c: C.count, on: C.on, b: C.burst };
      out.prev[key] = cur;
      if (!was) continue;
      if (cur.r > was.r) out.events.push({ type: 'crush:ready', entity: e.id });
      if (cur.c > was.c) out.events.push({ type: 'crush:on', entity: e.id });
      if (cur.b && !was.b && cur.on) out.events.push({ type: 'crush:burst', entity: e.id, struck: C.struck });
      if (was.on && !cur.on) out.events.push({ type: 'crush:off', entity: e.id });
    }
    return out;
  };
  E.crushOf = (e) => (e && e.crush ? { fill: e.crush.fill, on: e.crush.on, t: e.crush.t, burst: e.crush.burst } : null);
}
