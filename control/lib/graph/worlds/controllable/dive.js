/**
 * dive.js — THE DIVE ON A BUTTON: the platform rule's dodge (maneuvers.js: a committed burst along the way the body
 * moves, invulnerable through it) taken on one press, where the rule itself asks for a double tap of the boost. Opt-in
 * on the pilot's rule, beside its `dodge`:
 *
 *   rule.dive: { jump?: false,       `jump: false`: the body has no jump (its button is the dive's: the page sends it)
 *                blink?: false,      invincible through the dive and drawn whole: the page does not flicker it (its
 *                                    i-frames' shimmer, scene/channels/controllable/index.js), the hits still miss
 *                boost?: true,       the body KEEPS ITS BOOST (its sprint held, its dodge's double tap): the dive does not
 *                                    take the boost over, and its press is an edge of its own while the sprint is held
 *                clip?: true }       the body has a ROLL OF ITS OWN to play (the hero library's `rollForward`, a dive over
 *                                    the shoulder into a tucked roll, polygonizer/hero-jump.js): it turns to face the way
 *                                    it dives and plays `dodge_roll` through, its phase the dodge's (the rule's
 *                                    `dodgeTurns: 0` keeps the page from tumbling the whole body besides)
 *   rule.dodge, dodgeDur, dodgeSpeed, dodgeCooldown    the dive itself: how long, how fast at its middle (it covers
 *                                    dodgeSpeed × dodgeDur × 2/π metres), and the seconds before another
 *
 *   input.dive    an edge: the dive, where the rule's dodge would be let (on the ground, off its cooldown, not mid-move);
 *                 a page that sends none, on a body with `jump: false`: the jump's press is the dive's (the knight's roll
 *                 on Space); a body hung from a lip (ledge.js) takes the press as its jump instead
 *
 * The boost is the dodge's own trigger, so this module owns `input.boost` on such a body: it is the press's one frame
 * and nothing else (a body that dives this way has no boost to hold), unless the dive says `boost: true`.
 * Field ownership: e.divePrev; it sets the dodge's own `e.fTapWin` on the press.
 *
 * Wraps stepWorld, so the pinned pipeline order is untouched. Import-free (the page runs this source via toString(),
 * compose.js); emitted only into a page whose world has a rule with `dive`, so every other page keeps every byte.
 */
export function buildDive(E) {
  const step = E.stepWorld;
  E.stepWorld = function stepWithDive(state, input, dt, hooks) {
    const p = state.pilotId ? state.byId[state.pilotId] : null, R = p && p.rule && p.rule.dive;
    if (!R || !input) return step(state, input, dt, hooks);
    // (the jump's press is the dive's where the body has no jump and the page sends no dive of its own)
    const want = input.dive != null ? !!input.dive : R.jump === false && !!(input.jump || input.jumpHeld);
    const edge = want && !p.divePrev; p.divePrev = want;
    // (a body hung from a lip, ledge.js, has the dive's button as its jump: up over the lip, a leap, a kick off)
    const hung = !!p.ledge, go = edge && !hung && p.dodgeT == null && !p.fr && !p.downed;
    // (`boost: true`: the body keeps its boost, its sprint held and its double tap: the press is an edge of its own even
    // while the sprint is held)
    const keep = R.boost === true;
    if (go) { p.fTapWin = 1; if (keep) p.boostPrev = false; }
    const held = want ? 1 : 0;
    const out = step(state, { ...input, boost: go ? 1 : keep ? input.boost : 0, ...(R.jump === false ? (hung ? { jump: held, jumpHeld: held } : { jump: 0, jumpHeld: 0 }) : {}) }, dt, hooks);
    if (R.clip && p.dodgeT != null) {
      if (p.dodgeDir) p.transform.heading = Math.atan2(p.dodgeDir[1], p.dodgeDir[0]);
      p.locomotion = 'dodge_roll'; p.gaitPhase = Math.min(p.dodgeT, 0.999); p.moving = true;
    }
    return out;
  };
}
