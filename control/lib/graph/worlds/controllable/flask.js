/**
 * flask.js — THE FLASK (the Ebon Spirits rail's heal that commits: the Souls games' Estus, God of War's stone). Opt-in on
 * the pilot's rule:
 *
 *   rule.flask: {
 *     charges,       the flasks it carries (refilled at a rest)
 *     heal,          the share of the body's most health one gives back (0 to 1)
 *     drink,         seconds the drink holds the body (its walk slowed, no blow, no guard, no roll, no sprint)
 *     at,            seconds into the drink the heal lands
 *     walk?,         the share of the stick the body walks on while it drinks (0.3)
 *   }
 *
 *   input.drink     its press: a drink begins where the body stands free (on the ground, out of a move, a roll, a
 *                   reaction and the guard) with a flask left. The flask is spent at the press: a blow landed on the
 *                   body before `at` (its `hits` counted up, a reaction armed, or it downed) spills it, and nothing is
 *                   healed
 *   the heal        the body's own health where it has one; and the bus hears it either way, `flask:drunk` { entity,
 *                   heal } (a level whose health is its own, the wave gauntlet's `hp`, takes it from there:
 *                   game/wave-gauntlet.js `flask`), `flask:drink` { entity } as one begins (a flask spent),
 *                   `flask:spilled` { entity }
 *   the rest        the bus's `ctrl` op `rest` on the body (a shrine's, a death's reset): the flasks refilled; also
 *                   E.flaskRest(e)
 *
 * Field ownership: e.flask ({ left, t, h0, healed, begun, drank, spilled, was }) on a body whose rule has one. The page draws
 * the flasks left from it (the HUD), and the drink while `e.flask.t` runs (its walk the body's own, slowed).
 *
 * Wraps stepWorld (inside the world clock, so its seconds are the world's), castOps and castFacts. Import-free (the page
 * runs this source via toString(), compose.js); emitted only into a page whose world has a rule with `flask`, so every
 * other page keeps every byte.
 */
export function buildFlask(E) {
  const step = E.stepWorld;
  const fresh = (R) => ({ left: R.charges | 0, t: null, h0: 0, healed: false, begun: 0, drank: 0, spilled: 0, was: false });
  E.flaskRest = (e) => { const R = e && e.rule && e.rule.flask; if (R) { e.flask = e.flask || fresh(R); e.flask.left = R.charges | 0; } };
  // (the bus's `rest`: the flasks refilled)
  const ops = E.castOps;
  if (ops) E.castOps = function castOpsWithFlask(state, list) {
    const rest = [];
    for (const o of list || []) if (o && o.op === 'rest') { const e = state.byId[o.who]; if (e) E.flaskRest(e); } else rest.push(o);
    return ops(state, rest);
  };
  // (the bus hears a drink land and a drink spilled: the counts against the last frame's)
  const facts = E.castFacts;
  if (facts) E.castFacts = function castFactsWithFlask(state, prev) {
    const out = facts(state, prev), was = prev ? prev.__flask || {} : null, cur = {};
    for (const e of state.entities) {
      const F = e.flask, R = e.rule && e.rule.flask;
      if (!F || !R) continue;
      const c = cur[e.id] = { b: F.begun, d: F.drank, s: F.spilled }, w = was && (was[e.id] || { b: 0, d: 0, s: 0 });
      if (!w) continue;
      for (let k = w.b; k < c.b; k++) out.events.push({ type: 'flask:drink', entity: e.id });
      for (let k = w.d; k < c.d; k++) out.events.push({ type: 'flask:drunk', entity: e.id, heal: R.heal });
      for (let k = w.s; k < c.s; k++) out.events.push({ type: 'flask:spilled', entity: e.id });
    }
    out.prev.__flask = cur;
    return out;
  };
  E.stepWorld = function stepWithFlask(state, input, dt, hooks) {
    const p = state.pilotId ? state.byId[state.pilotId] : null, R = p && p.rule && p.rule.flask;
    if (!R || !input) return step(state, input, dt, hooks);
    const F = p.flask || (p.flask = fresh(R));
    dt = dt || 1 / 60;
    const press = !!input.drink && !F.was;
    F.was = !!input.drink;
    // a drink begins where the body stands free, a flask left: the flask spent at once
    const free = !p.downed && !p.gone && p.grounded !== false && p.swingT == null && p.dodgeT == null && p.staggerT == null && !p.guarding && !(p.blockT > 0);
    if (press && F.t == null && F.left > 0 && free) { F.left--; F.begun++; F.t = 0; F.h0 = p.hits || 0; F.healed = false; }
    let inp = input;
    if (F.t != null) {
      const w = R.walk != null ? R.walk : 0.3;
      inp = { ...input, forward: (input.forward || 0) * w, strafe: (input.strafe || 0) * w, fire: 0, heavy: 0, special: 0, mod: 0, guard: 0, boost: 0, jump: 0, tackle: 0, drink: 0 };
    }
    const out = step(state, inp, dt, hooks);
    // a blow landed before the heal spills it
    if (F.t != null && !F.healed && ((p.hits || 0) > F.h0 || p.staggerT != null || p.downed)) { F.t = null; F.spilled++; }
    if (F.t != null) {
      F.t += dt;
      // the heal lands at `at`: the body's own health (its most the cap), and the bus hears it
      if (!F.healed && F.t >= R.at - 1e-9) {
        if (p.body && Number.isFinite(p.body.hp)) { const most = Number.isFinite(p.hpMax) ? p.hpMax : p.body.hp; p.body.hp = Math.min(most, p.body.hp + most * R.heal); }
        F.healed = true; F.drank++;
      }
      if (F.t >= R.drink - 1e-9) F.t = null;
    }
    return out;
  };
}
