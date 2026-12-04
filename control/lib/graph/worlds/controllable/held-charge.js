/**
 * held-charge.js — THE HELD CHARGE: the light attack held and let go (the action-adventure's spin attack). On the body
 * whose moveset carries `charge` (an arsenal's `charge`, gameworld/combos.js lowerArsenal), it reads what the moveset does
 * not, a press held, and hands the moveset the beat `L+` (`input.beat`, combat-melee.js) when it is let go held long
 * enough, where the moveset's tree has one:
 *
 *   charge   { at, show, move }: `at` seconds held to be ready, `show` seconds held before it shows (`e.heldCharge`, 0 … 1
 *            past it: the page's glow), `move` the share of the walk while it is held past `show` (the sword held out,
 *            stepped slowly)
 *
 * The press itself is the moveset's as ever (its first cut); a hold let go before `at` hands in nothing. A blow taken,
 * a fall or a dodge drops the hold. Wraps stepWorld (as saber-arts.js does); import-free (the page runs this source,
 * compose.js); emitted only into a page whose world has a body with a charge, so every other page keeps every byte.
 * Field ownership: e.heldCharge, e.hcHold.
 */
export function buildHeldCharge(E) {
  const step = E.stepWorld;
  E.stepWorld = function stepWithHeldCharge(state, input, dt, hooks) {
    const d = dt || 1 / 60, e = state.byId && state.pilotId ? state.byId[state.pilotId] : null;
    const C = e && e.rule && e.rule.moveset && e.rule.moveset.charge;
    if (!C || e.gone || e.downed) return step(state, input, dt, hooks);
    const held = !!(input && input.fire);
    // (a blow taken or a roll begun lets the sword down: the hold starts over)
    if (e.staggerT != null || e.dodgeT != null || !e.grounded) e.hcHold = 0;
    let beat = null;
    if (held) e.hcHold = (e.hcHold || 0) + d;
    else {
      const tree = e.rule.moveset.tree || {};
      if ((e.hcHold || 0) >= C.at - 1e-9 && tree['L+'] && !(input && input.beat)) beat = 'L+';
      e.hcHold = 0;
    }
    e.heldCharge = held && e.hcHold > C.show ? Math.min(1, (e.hcHold - C.show) / Math.max(1e-3, C.at - C.show)) : 0;
    // (held past its show, the walk is the charge's share: the sword held out, stepped slowly)
    const slow = held && e.hcHold > C.show && Number.isFinite(C.move) ? C.move : 1;
    let I = input;
    if (slow < 1 && input) I = { ...input, forward: (input.forward || 0) * slow, strafe: (input.strafe || 0) * slow, turn: (input.turn || 0) * slow };
    if (beat) I = { ...(I || {}), beat };
    return step(state, I, dt, hooks);
  };
}
