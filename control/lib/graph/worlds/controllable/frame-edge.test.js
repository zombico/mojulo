// THE EDGE (rules-frame.js `rule.edge`, assault-frame/pilot.js EDGE): every frame's retractable titanium composite blade
// on its own key. Pressed: it springs out, the frame closes on the locked foe within its reach and cuts once (a melee
// blow on the foe's bar), and folds away; again only after its cooldown; a foe out of its reach is cut at nothing. A mind
// cuts with it in close.
import { describe, it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { frameEntity, EDGE } from '../../assault-frame/pilot.js';

const E = composeLive();
const DT = 1 / 60;
const flat = { ground: () => 0 };
const run = (st, inp, n) => { for (let i = 0; i < n; i++) E.stepWorld(st, inp, DT, flat); return st; };
const duel = (x, mind = {}) => E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), frameEntity('raptor', { id: 'f', at: [x, 0, 0], team: 'foes', mind })], pilot: 'p', ai: 'off' });

describe('the edge', () => {
  it('springs out, closes on the locked foe and cuts once: its damage, its blow on the bar; then folds away', () => {
    const st = run(duel(EDGE.reach * 0.7), {}, 60), P = st.byId.p, F = st.byId.f;
    expect(P.locked).toBe(true);
    expect(P.edgeOut ?? 0).toBe(0);                                              // (folded)
    const hp0 = F.body.hp, bar0 = F.poise;
    run(st, { slash: 1 }, 1);
    let out = 0, n = 0;
    while (!P.lastHit && n++ < 90) { run(st, {}, 1); out = Math.max(out, P.edgeOut); }
    expect(P.lastHit).toMatchObject({ by: 'edge', to: 'f' });
    expect(out).toBe(1);                                                         // (out in full for the cut)
    expect(hp0 - F.body.hp).toBeGreaterThanOrEqual(EDGE.damage);
    expect(bar0 - F.poise).toBeGreaterThan(EDGE.impact * 0.95);                  // (its blow, less the bar's own regain over the lunge)
    run(st, {}, 60);
    expect(P.edgeOut).toBe(0);                                                   // (folded away again)
  });

  it('cuts again only after its cooldown; out of its reach it cuts at nothing', () => {
    const st = run(duel(EDGE.reach * 0.7), {}, 60), P = st.byId.p, F = st.byId.f;
    run(st, { slash: 1 }, 1); run(st, {}, 2); run(st, { slash: 1 }, 1);
    expect(P.slashCd).toBeGreaterThan(EDGE.cool - 0.2);                          // (the second press inside it did nothing)
    const far = run(duel(EDGE.reach * 3), {}, 60), Q = far.byId.p, G = far.byId.f, hp0 = G.body.hp;
    run(far, { slash: 1 }, 1); run(far, {}, 60);
    expect(G.body.hp).toBe(hp0);
    expect(Q.lastHit ?? null).toBeNull();
  });

  it('a mind cuts with it in close', () => {
    const st = E.createWorld({ entities: [frameEntity('vanguard', { id: 'p', at: [0, 0, 0], pilot: true }), frameEntity('citadel', { id: 'f', at: [EDGE.reach * 0.5, 0, 0], heading: Math.PI, team: 'foes', mind: { range: 20, aggression: 0.9 } })], pilot: 'p' });
    const F = st.byId.f;
    let cut = false;
    for (let i = 0; i < 60 * 8 && !cut; i++) { run(st, {}, 1); cut = !!(F.lastHit && F.lastHit.by === 'edge'); }
    expect(cut).toBe(true);
  });
});
