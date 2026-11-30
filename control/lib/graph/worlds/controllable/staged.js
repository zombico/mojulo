/**
 * staged.js — A STAGED MOVE (a scene's `strike`, playscape/ui/cast.js): the pilot made to play one of its kit's moves by
 * name, as the player would press it.
 *
 *   castOps (wrapped)   `strike { who, move, at? }`: kept on the body (`e.staged`) for its next step
 *   stepWorld (wrapped) on the pilot's next step, the move PRESSED as its kit opens it (the beat whose opener it is:
 *                       a kick on the modifier and the heavy): the weapon that holds it taken up, a live move cut and the
 *                       string's place let go, the rest and the cooldown that would hold it waived, the body turned to
 *                       `at` (a body's id, or a point), then the beat's keys for that one step, so the moveset
 *                       (combat-melee.js stepMoveset) takes it as it takes any press: its blow, its hurt and its knock its
 *                       own. `e.stagedSaid` says what became of it: { move, verdict: 'pressed' | 'dropped', beat?, why? }
 *
 * The pilot's alone (a press is the player's), and a move its kit opens on a beat of its own; any other is dropped and
 * said. Import-free (the page runs this source via toString(), compose.js); emitted only into a page whose world stages a
 * move, so every other page keeps every byte.
 */

export function buildStaged(E) {
  // the keys a beat is pressed with (combat-melee.js stepMoveset: L the fire, H the heavy, S the special; m the modifier
  // held with it) and the latch each press's edge is read against
  const KEYS = { L: { fire: 1 }, H: { heavy: 1 }, S: { special: 1 }, mL: { mod: 1, fire: 1 }, mH: { mod: 1, heavy: 1 }, mS: { mod: 1, special: 1 } };
  const PREV = { fire: 'strikePrev', heavy: 'heavyPrev', special: 'specialPrev' };
  const baseOps = E.castOps;
  E.castOps = function castOps(state, ops) {
    const rest = [];
    for (const o of ops || []) {
      if (!o || o.op !== 'strike') { rest.push(o); continue; }
      const e = state.byId && state.byId[o.who];
      if (e && !e.gone && typeof o.move === 'string') e.staged = { move: o.move, ...(o.at !== undefined ? { at: o.at } : {}) };
    }
    return baseOps(state, rest);
  };
  const step = E.stepWorld;
  E.stepWorld = function stepWithStaged(state, input, dt, hooks) {
    const P = state.pilotId && state.byId ? state.byId[state.pilotId] : null, F = P && P.staged;
    if (F) {
      P.staged = null;
      const r = P.rule || {}, Ws = Array.isArray(r.weapons) && r.weapons.length ? r.weapons : null;
      const sets = Ws ? Ws.map((W) => W.moveset) : r.moveset ? [r.moveset] : [];
      let wi = -1, beat = null;
      for (let i = 0; i < sets.length && wi < 0; i++) {
        const T = sets[i] && sets[i].tree;
        if (T) for (const b in KEYS) if (T[b] && T[b].move === F.move) { wi = i; beat = b; break; }
      }
      if (wi < 0) P.stagedSaid = { move: F.move, verdict: 'dropped', why: 'no beat in the kit opens it', t: state.time || 0 };
      else {
        if (Ws) P.weaponIdx = wi;
        // (between moves: a live move cut, the string's place and a press waiting let go, the rest and its cooldown waived)
        const S = P.mv || (P.mv = { node: null, move: null, buf: null, endT: -1e9, k: 0, seq: 0 });
        P.swingT = null; P.mvTravel = null; P.mvSpin = null;
        S.node = null; S.move = null; S.buf = null; S.swap = null; S.restT = null; S.endT = -1e9;
        if (S.cool) S.cool[F.move] = null;
        // (turned to its target: a body by its id, or a point)
        const B = typeof F.at === 'string' ? state.byId[F.at] : null, T = Array.isArray(F.at) ? F.at : B && B.transform ? B.transform.pos : null;
        if (T) P.transform.heading = Math.atan2(T[1] - P.transform.pos[1], T[0] - P.transform.pos[0]);
        // (the press, on a fresh edge)
        for (const k in PREV) P[PREV[k]] = false;
        input = { ...(input || {}), ...KEYS[beat] };
        P.stagedSaid = { move: F.move, verdict: 'pressed', beat, t: state.time || 0 };
      }
    }
    return step(state, input, dt, hooks);
  };
}
