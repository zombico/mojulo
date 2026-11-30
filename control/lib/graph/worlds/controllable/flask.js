/**
 * flask.js — THE FLASK (the Ebon Spirits rail's heal that commits: the Souls games' Estus, God of War's stone). Opt-in on
 * the pilot's rule:
 *
 *   rule.flask: {
 *     charges,       the flasks it carries (refilled at a rest: E.flaskRest)
 *     heal,          the share of the body's most health one gives back (0 to 1)
 *     drink,         seconds the drink holds the body (its walk slowed, no blow, no guard, no roll, no sprint)
 *     at,            seconds into the drink the heal lands
 *     walk?,         the share of the stick the body walks on while it drinks (0.3)
 *   }
 *
 *   input.drink     its press: a drink begins where the body stands free (on the ground, out of a move, a roll, a
 *                   reaction and the guard) with a flask left. The flask is spent at the press: a blow taken before `at`
 *                   (its health falling, or a reaction armed) spills it, and nothing is healed
 *   E.flaskRest(e)  the flasks refilled to `charges` (a rest's, the shrine's)
 *
 * Field ownership: e.flask ({ left, t, hp, healed, drank, spilled, was }) on a body whose rule has one. The page draws the
 * flasks left from it (the HUD), and the drink while `e.flask.t` runs (its walk the body's own, slowed).
 *
 * Wraps stepWorld (inside the world clock, so its seconds are the world's). Import-free (the page runs this source via
 * toString(), compose.js); emitted only into a page whose world has a rule with `flask`, so every other page keeps every
 * byte.
 */
export function buildFlask(E) {
  const step = E.stepWorld;
  E.flaskRest = (e) => { const R = e && e.rule && e.rule.flask; if (R) { e.flask = e.flask || { left: R.charges | 0, t: null, hp: 0, drank: 0, spilled: 0 }; e.flask.left = R.charges | 0; } };
  E.stepWorld = function stepWithFlask(state, input, dt, hooks) {
    const p = state.pilotId ? state.byId[state.pilotId] : null, R = p && p.rule && p.rule.flask;
    if (!R || !input) return step(state, input, dt, hooks);
    const F = p.flask || (p.flask = { left: R.charges | 0, t: null, hp: 0, drank: 0, spilled: 0 });
    dt = dt || 1 / 60;
    const press = !!input.drink && !F.was;
    F.was = !!input.drink;
    const hp = p.body && Number.isFinite(p.body.hp) ? p.body.hp : null;
    // a drink begins where the body stands free, a flask left: the flask spent at once
    const free = !p.downed && !p.gone && p.grounded !== false && p.swingT == null && p.dodgeT == null && p.staggerT == null && !p.guarding && !(p.blockT > 0);
    if (press && F.t == null && F.left > 0 && free && hp != null) { F.left--; F.t = 0; F.hp = hp; F.healed = false; }
    let inp = input;
    if (F.t != null) {
      const w = R.walk != null ? R.walk : 0.3;
      inp = { ...input, forward: (input.forward || 0) * w, strafe: (input.strafe || 0) * w, fire: 0, heavy: 0, special: 0, mod: 0, guard: 0, boost: 0, jump: 0, tackle: 0, drink: 0 };
    }
    const out = step(state, inp, dt, hooks);
    const now = p.body && Number.isFinite(p.body.hp) ? p.body.hp : null;
    // a blow taken before the heal lands spills it (its health fell in the step, or a reaction was armed)
    if (F.t != null && !F.healed && (p.staggerT != null || p.downed || (now != null && now < F.hp - 1e-9))) { F.t = null; F.spilled++; }
    if (F.t != null) {
      F.t += dt;
      // the heal lands at `at`, the body's own most its cap
      if (!F.healed && F.t >= R.at - 1e-9 && p.body && Number.isFinite(p.body.hp)) {
        const most = Number.isFinite(p.hpMax) ? p.hpMax : p.body.hp;
        p.body.hp = Math.min(most, p.body.hp + most * R.heal); F.healed = true; F.drank++;
      }
      if (F.t >= R.drink - 1e-9) F.t = null;
      F.hp = p.body && Number.isFinite(p.body.hp) ? p.body.hp : F.hp;
    }
    return out;
  };
}
