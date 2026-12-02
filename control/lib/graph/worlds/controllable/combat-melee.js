/**
 * combat-melee.js — melee adjudication + the paired set pieces (controllable-split.plan.md, S2).
 * meleeSwingSpec (the shared swing spec — player strike and ai melee-seek stamp IDENTICAL
 * numbers), stepMelee (contact-window connects, team stagger, the clash trigger), the CLASH
 * event (blade-lock + shove-apart), stepTackle (the invincible body-check), the TACKLE COUNTER
 * (charge beats swing → topple + boost refund), and the shove-down CINEMATIC (a two-suit owned-
 * body lock the follow camera frames from the side).
 *
 * BUILDER CONTRACT (compose.js): import-free inside the function; combat-hit + combat-match
 * precede this in EMISSION (armReaction / matchStat / latR / hullZ destructured at build time).
 * Field ownership: e.strikeParams/swingT/swingClip/struckThisSwing/lastStrike/meleeHitCount,
 * e.clash*, e.tackleHits/tackleHitCount/tackleCounterHit, e.cine*, state.clashes/clashSeq,
 * state.cinematic.
 */

export function buildCombatMelee(E) {
  const { sub, fwdXY, armReaction, comboDamage, matchStat, latR, hullZ, registerBodyOwner, breakGuards } = E;

  const SIDE_STRIKE_YAW = 50 * Math.PI / 180;   // a left/right melee cut yaws its hitbox this far to its side
  // meleeSwingSpec(sc, r, swingDir, comboEquipped) — the swing CLIP name + the `strikeParams` block that
  // stepMelee reads to adjudicate a connect (reach / cone / contact window / damage / topple). Extracted
  // so the PLATFORM strike (player) and the AI melee-seek stamp IDENTICAL numbers from a melee config
  // (`sc` = the active loadout slot or the rule). Pure — same inputs, same block.
  // the cut string's cuts in turn (an action game's one button: below, THE CUT STRING), the forehand and the backhand
  // and the overhead to finish
  const CUT_STRING = ['right', 'left', 'neutral'];
  function meleeSwingSpec(sc, r, swingDir, comboEquipped) {
    const sv = (sc.strikeVerbs && sc.strikeVerbs[swingDir]) || {};
    const contact = sv.strikeContact || sc.strikeContact || r.strikeContact;
    return {
      // a verb may claim its OWN clip set (operator 2026-08-10, geof heat rod): the whip's side
      // sweeps ride the standard `swing` set (the saber side cut) while forward/down keep the
      // `whip` clips. Absent per-verb swingSet → the slot set → 'swing', byte-identical.
      clip: `${sv.swingSet || sc.swingSet || 'swing'}_${swingDir}`,
      params: {
        reach: sv.strikeReach ?? sc.strikeReach ?? r.strikeReach ?? (r.speed ?? 6),
        damage: sv.strikeDamage ?? sc.strikeDamage ?? r.strikeDamage ?? 0,
        impact: sv.strikeImpact ?? sc.strikeImpact ?? r.strikeImpact ?? 0,
        // LAUNCHER (combo-hitstun): u/s the target is thrown UP on connect (a combo world's juggle);
        // `true` takes the world config's launch speed. 0 / absent ⇒ a grounded hit.
        launch: sv.strikeLaunch ?? sc.strikeLaunch ?? r.strikeLaunch ?? 0,
        eye: sc.strikeEye ?? r.eye ?? 0,
        cosCone: Math.cos((sv.strikeCone ?? sc.strikeCone ?? r.strikeCone ?? 70) * Math.PI / 180),
        combo: comboEquipped,
        from: contact && contact[0] != null ? contact[0] : 0.28,
        to: contact && contact[1] != null ? contact[1] : 0.62,
        topple: sv.topple === true || (sv.topple !== false && swingDir === 'back'),
        aimYaw: sv.strikeYaw != null ? sv.strikeYaw * Math.PI / 180
          : swingDir === 'left' ? SIDE_STRIKE_YAW : swingDir === 'right' ? -SIDE_STRIKE_YAW : 0,
        // spark tint/size for the renderer's clash channel — the melee analog of a ranged
        // weapon's fxColor/fxScale ({ color, scale }); null → the renderer's default clash read.
        fx: sv.strikeFx ?? sc.strikeFx ?? r.strikeFx ?? null,
        // where its LUNGE stops (`strikeLungeStop`, a share of its reach; mind.js): a blow whose weapon connects at the end of
        // its reach stops there, not in the target's lap; absent, no field (half its reach, as always)
        ...((sv.strikeLungeStop ?? sc.strikeLungeStop) != null ? { lungeStop: sv.strikeLungeStop ?? sc.strikeLungeStop } : {}),
        // its kinetic and impact energy (knock.js: knockback apart from damage); absent, no field
        ...((sv.strikeKnock ?? sc.strikeKnock ?? r.strikeKnock) ? { knock: sv.strikeKnock ?? sc.strikeKnock ?? r.strikeKnock } : {}),
      },
    };
  }

  // stepMelee — the melee analog of stepWeapon (the swing analog the ranged targeting computer
  // never had). While a swing is inside its CONTACT window (a fraction of the clip — the
  // downstroke, not the wind-up or recovery), the blade adjudicates against every hittable target
  // that is IN FRONT and within reach, ONCE per target per swing. A connect flashes the target,
  // chips hp/poise exactly like a shot (so a saber can stagger the same enemy a rifle can), and
  // increments meleeHitCount — the audio channel reads that edge and plays the impact clash. Reach
  // and the numbers ride e.strikeParams, stamped from the active strike config at swing start.
  // Pure + deterministic like stepWeapon (fixed input+dt → identical connects).
  // beginClash(a, b, state) — the CLASH EVENT (2026-07-28): two units melee'd into each other
  // at the same time and the blades MET. The exchange trades damage for THEATER: the pair is
  // repositioned face-to-face at a blade-lock gap (proportional to their combined reach), both
  // hold the forward-thrust swing INVINCIBLE for ~0.9s while sparks pulse off the cross, then
  // stepClash SHOVES them apart and hands both bodies back to their rules — no damage, no
  // stagger, no cooldown ("separated and free to move again"; an immediate re-engage can clash
  // again, which is the fantasy). Deterministic — pure geometry of the pair; the initiator
  // carries `clashLead` so the spark pulses emit exactly once per pair.
  function beginClash(a, b, state) {
    const Pa = a.strikeParams, Pb = b.strikeParams;
    const gap = (((Pa && Pa.reach) || 6) + ((Pb && Pb.reach) || 6)) * 0.45;
    const pa = a.transform.pos, pb = b.transform.pos;
    const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2;
    let ux = pb[0] - pa[0], uy = pb[1] - pa[1];
    const ul = Math.hypot(ux, uy) || 1e-6; ux /= ul; uy /= ul;
    pa[0] = mx - ux * gap / 2; pa[1] = my - uy * gap / 2;
    pb[0] = mx + ux * gap / 2; pb[1] = my + uy * gap / 2;
    a.transform.heading = Math.atan2(uy, ux);   // square up: each faces the other across the lock
    b.transform.heading = Math.atan2(-uy, -ux);
    const cz = (hullZ(a) + hullZ(b)) / 2;
    for (const u of [a, b]) {
      u.clashT = 0; u.clashDur = 0.9; u.clashGap = gap;
      u.clashSpark = [mx, my, cz];
      u.swingT = null; u.swingCombo = false; u.comboT = 0;   // the lock consumes both swings
      u.vel[0] = 0; u.vel[1] = 0;
    }
    a.clashLead = true; b.clashLead = false;
    // the opening burst: a BIG shower at the blade cross (`n` = renderer spark count)
    state.clashes.push({ seq: state.clashSeq++, pos: [mx, my, cz], dir: null, t: state.time, fxColor: null, fxScale: 4, n: 40 });
  }

  // stepClash(e, dt, state) — advance a clash lock (run beside stepReaction in the entity loop;
  // returns true while it OWNS the body — rule + weapon suppressed, like a stagger). The suit
  // thrusts into the cross and HOLDS it (swing_forward, phase frozen at the lunge peak),
  // invincible; the lead side pulses a fresh spark record every ~0.22s at the fixed lock point
  // (both suits are rooted, so it stays true). At the end each is shoved HALF A GAP straight
  // back — the separation — and freed.
  function stepClash(e, dt, state) {
    if (e.clashT == null) return false;
    const dur = e.clashDur || 0.9;
    const t0 = e.clashT * dur;
    e.clashT += dt / dur;
    e.invincible = true;
    e.locomotion = 'swing_forward'; e.moving = true;
    e.gaitPhase = Math.min(0.45, e.clashT * 1.6);   // thrust IN, then hold the crossed-blades frame
    if (e.clashLead && e.clashSpark && Math.floor((e.clashT * dur) / 0.22) > Math.floor(t0 / 0.22)) {
      state.clashes.push({ seq: state.clashSeq++, pos: e.clashSpark.slice(), dir: null, t: state.time, fxColor: null, fxScale: 3, n: 18 });
    }
    if (e.clashT >= 1) {
      const back = (e.clashGap || 6) * 0.5;
      e.transform.pos[0] -= Math.cos(e.transform.heading) * back;
      e.transform.pos[1] -= Math.sin(e.transform.heading) * back;
      e.clashT = null; e.clashLead = false; e.invincible = false;
      e.locomotion = 'forward'; e.moving = false; e.gaitPhase = 0;
      // POST-CLASH BREAK (ai, opt-out `r.clashRetreat === false`): crossing blades ENDS the
      // melee exchange — instead of instantly re-clashing, the suit DISENGAGES: it reverts to shooting
      // (reuses the melee give-up window → ranged rotation) and flags a dash-away the brain fires next
      // frame. Turns a clash into a reset-and-reposition beat rather than a lock. Space too
      // (2026-08-04): without it, space melee-seek re-clashed forever — the roll-out-and-reengage
      // beat is exactly the anti-loop.
      const er = e.rule;
      if (er && er.type === 'ai' && er.clashRetreat !== false) {
        e.meleeGiveUpT = er.meleeGiveUp ?? 4;
        e.clashRetreat = true;
      }
    }
    return true;
  }

  // meleeContacts(e, entities) — WHO this swing meets this step, before anything is done to them: the pure half of
  // stepMelee (it reads, never writes), so an engine kernel can hold its own adjudication equal to it. Inside the
  // contact window, every hittable target IN FRONT and within reach, once per swing, in entity order, as
  // { tg, kind: 'ally' | 'clash' | 'hit', v, flat } (v: origin → target, flat: its XY length). A clash consumes the
  // swing, so the list stops there. No target's test reads what an earlier one's outcome changes.
  function meleeContacts(e, entities) {
    const P = e.strikeParams, out = [];
    if (e.swingT == null || !P) return out;
    if (e.swingT < P.from || e.swingT > P.to) return out;
    // aim = forward, YAWED toward the swing side for left/right cuts (P.aimYaw) so
    // the hitbox lands where the blade travels, not straight ahead.
    const t = e.transform, aim = fwdXY(t.heading + (P.aimYaw || 0));
    const origin = [t.pos[0], t.pos[1], t.pos[2] + P.eye];
    for (const tg of entities) {
      if (tg === e || tg.invincible || !(tg.body && tg.body.hittable)) continue;   // i-frames (dodge / getup) take no hits
      if (e.struckThisSwing[tg.id]) continue;
      const v = sub(tg.transform.pos, origin);
      const d = Math.hypot(v[0], v[1], v[2]);
      if (d < 1e-3 || d > P.reach + latR(tg)) continue;   // R19: egg width (melee BYPASSES the shield)
      const flat = Math.hypot(v[0], v[1]) || 1e-6;
      if ((v[0] * aim[0] + v[1] * aim[1]) / flat < P.cosCone) continue;   // the swing lands in FRONT of the suit
      // TEAM friendly stagger: a swing that catches an ally rocks them (no damage, no clash, no
      // attribution) — friendly fire is off, but a wild blade still staggers a teammate in the arc.
      if (e.team && tg.team && tg.team === e.team) { out.push({ tg, kind: 'ally', v, flat }); continue; }
      // CLASH EVENT (2026-07-28): the struck target is ITSELF mid-melee — a live swing carrying
      // strike params (a throw's swing carries none) and not already reeling. The blades MEET
      // instead of landing: no damage either way — beginClash locks the pair, and the lock
      // consumes THIS swing outright (no further targets this swing).
      // (`rule.clash: false` on either body: its blades never lock: the swing lands as a hit, a game whose foes are cut
      // down, never crossed with)
      // (a hero whose blows CLANG, `rule.clang`: blades that meet only ring, either's swing going on; never a lock)
      if (tg.swingT != null && tg.strikeParams && tg.staggerT == null && ((e.rule && e.rule.clang) || (tg.rule && tg.rule.clang))) { out.push({ tg, kind: 'clang', v, flat }); continue; }
      if (tg.swingT != null && tg.strikeParams && tg.staggerT == null && !(e.rule && e.rule.clash === false) && !(tg.rule && tg.rule.clash === false)) { out.push({ tg, kind: 'clash', v, flat }); break; }
      out.push({ tg, kind: 'hit', v, flat });
    }
    return out;
  }

  function stepMelee(e, dt, state) {
    const P = e.strikeParams;
    for (const { tg, kind, v, flat } of meleeContacts(e, state.entities)) {
      if (kind === 'ally') {
        e.struckThisSwing[tg.id] = true;
        if (Number.isFinite(tg.poise) && tg.staggerT == null) armReaction(tg, 'stagger');
        continue;
      }
      if (kind === 'clang') {
        // (met blades ring: a spark at the cross, nothing stopped, and the blow LANDS as a hit, below: a foe mid-swing is
        // not defending. One that is, its guard up, blocks with the clang: guardMeets, never a parry)
        const ux = -v[0] / flat, uy = -v[1] / flat, lr = latR(tg);
        state.clashes.push({ seq: state.clashSeq++, pos: [tg.transform.pos[0] + ux * lr, tg.transform.pos[1] + uy * lr, hullZ(tg)], dir: [ux, uy], t: state.time, fxColor: 0xcfe8ff, fxScale: 2.5, n: 16 });
      }
      if (kind === 'clash') {
        e.struckThisSwing[tg.id] = true;
        beginClash(e, tg, state);
        break;
      }
      // (a guard up in front of the blow meets it: blocked or parried, guardMeets; a parry spends the swing)
      if (tg.guarding && guardMeets(tg, e, v, flat, state)) { e.struckThisSwing[tg.id] = true; if (e.swingT == null) break; continue; }
      const origin = [e.transform.pos[0], e.transform.pos[1], e.transform.pos[2] + P.eye];
      e.struckThisSwing[tg.id] = true;
      e.meleeHitCount = (e.meleeHitCount || 0) + 1;
      e.lastStrike = { targetId: tg.id, t: state.time };
      tg.hitFlash = state.time; tg.hits = (tg.hits || 0) + 1;
      tg.lastHitBy = e.id;   // match-layer attribution
      // CLASH fx record (melee-clash-fx) — the spark seam: seq-keyed like state.bursts so the
      // renderer edge-detects it. The contact point sits on the target's hull FACING the attacker
      // (its egg's lateral radius back along the strike line), at the strike plane's height when
      // the config declares one (strikeEye > 0) — else at the target's hull CENTER (egg c, or the
      // legacy sphere radius): the suits adjudicate melee from a feet-height plane (P.eye 0), and
      // sparks at the feet would lie about where the blade meets the armor. `dir` is the hull
      // facing (unit XY, target → attacker) so the spray can shear back toward the swing;
      // tint/size ride the strike config's strikeFx (P.fx).
      const lr = Math.min(latR(tg), flat);
      const clashZ = P.eye > 0 ? origin[2] : hullZ(tg);
      state.clashes.push({
        seq: state.clashSeq++,
        pos: [tg.transform.pos[0] - (v[0] / flat) * lr, tg.transform.pos[1] - (v[1] / flat) * lr, clashZ],
        dir: [-v[0] / flat, -v[1] / flat],
        t: state.time,
        fxColor: P.fx && P.fx.color != null ? P.fx.color : null,
        fxScale: P.fx && P.fx.scale != null ? P.fx.scale : null,
      });
      const mst = matchStat(state, e.id);
      if (tg.body && Number.isFinite(tg.body.hp)) {
        const hp0 = tg.body.hp;
        tg.body.hp = Math.max(0, tg.body.hp - comboDamage(tg, P.damage));   // scaled + counted by the combo seam (a no-op without one)
        if (mst) mst.dmg += hp0 - tg.body.hp;   // melee hull damage counts toward the score; accuracy stays ranged-only
      }
      // melee ALWAYS breaks poise on connect (operator: a melee hit is a
      // guaranteed poise-break, not a threshold chip like ranged fire). WHICH
      // reaction it arms: only a TOPPLE-flagged verb knocks down (P.topple,
      // stamped at swing start — defaults to the `back` great-cleave, and a
      // strikeVerbs table can claim it for other verbs, e.g. the whip's
      // downswing). On a COMBO-equipped slot (R20.4 refined) only as the TIMED
      // FOLLOW-UP (e.swingCombo): land a hit, then S+click inside the window.
      // A plain back cleave on a combo slot staggers like any other swing; a
      // combo-less slot (the z heat axe) keeps the R15 always-topple cleave.
      // Topples pass force so they UPGRADE a target still reeling from the
      // opener — the combo's payoff. A killing blow floors it either way
      // (armReaction's kill override).
      const topples = (P.topple != null ? !!P.topple : e.swingClip === 'swing_back') && (P.combo ? !!e.swingCombo : true);
      armReaction(tg, topples ? 'topple' : 'stagger', topples, { launch: P.launch });
      // (a launch that threw its target up: the launcher's rise may follow, combat-melee.js stepMoveset; a SLAM drives a
      // juggled target down into the ground, the landing its knockdown)
      if (P.launch > 0 && tg.juggle) { e.mvLaunched = true; e.mvThrown = tg.id; }   // (the foe it threw: faced in the air)
      if (P.slam > 0 && tg.juggle) { tg.juggle.vz = -P.slam; tg.juggle.knock = true; }
      // (a blow landed fills the MP pool by its `onHit`: the moveset's, the weapon in hand's)
      const Wm = Array.isArray(e.rule && e.rule.weapons) ? e.rule.weapons[e.weaponIdx || 0] : null, Mm = (Wm && Wm.moveset) || (e.rule && e.rule.moveset);
      if (Mm && Mm.mp && Mm.mp.onHit > 0) e.mp = Math.min(Mm.mp.max, (e.mp ?? Mm.mp.max) + Mm.mp.onHit);
      if (P.knock && E.knockHit) E.knockHit(state, tg, e, P.knock, [tg.transform.pos[0] - e.transform.pos[0], tg.transform.pos[1] - e.transform.pos[1]]);
    }
  }

  // stepTackle — the hit adjudicator for the TACKLE dash (the platform rule's `r.tackle` maneuver;
  // run in stepWorld beside stepMelee while `e.tackleT != null`). A moving CONTACT box carried by
  // the charging suit: any hittable IN FRONT and within `tackleReach` (egg-inclusive) that is not
  // invincible / not an ally takes a SMALL chip (`tackleDamage`, default 15) and an UNCONDITIONAL
  // stagger (armReaction 'stagger' — never a topple; the operator's "staggers on hit"), ONCE per
  // target per tackle (`e.tackleHits`), and the tackle PLOWS ON (it does not stop on a connect, so
  // a charge through a knot of suits staggers each). An impact spark rides the shared clash channel
  // (the renderer + audio edge-detect it). Pure + deterministic like stepMelee. The tackler is NOT
  // spent on the hit — it stays invincible for the whole dash (that stays owned by the rule).
  function stepTackle(e, dt, state) {
    if (e.tackleT == null) return;
    const r = e.rule;
    const reach = r.tackleReach ?? 8;
    const dmg = r.tackleDamage ?? 15;
    const cosCone = Math.cos((r.tackleCone ?? 70) * Math.PI / 180);
    const t = e.transform, aim = fwdXY(t.heading);
    const origin = [t.pos[0], t.pos[1], t.pos[2] + (r.eye ?? 0)];
    if (!e.tackleHits) e.tackleHits = {};
    // STOP-ON-CONTACT: the charge HALTS on the first suit it rams — the dash ends, control returns to
    // the pilot, and the tackle i-frames drop (invincibility ends when the user gets control again).
    // The one exception is the counter CINEMATIC: if beginTackleCounter kicked off the shove-down set
    // piece (e.cineT set), that owns the body and manages its OWN invincibility, so we leave it be.
    const endTackle = () => { e.tackleT = null; e.tackleDir = null; if (e.cineT == null) e.invincible = false; };
    for (const tg of state.entities) {
      if (tg === e || tg.invincible || !(tg.body && tg.body.hittable)) continue;   // i-frames / non-hittable skip
      if (e.tackleHits[tg.id]) continue;                                            // once per target per tackle
      const v = sub(tg.transform.pos, origin);
      const d = Math.hypot(v[0], v[1], v[2]);
      if (d < 1e-3 || d > reach + latR(tg)) continue;                               // egg-inclusive contact range
      const flat = Math.hypot(v[0], v[1]) || 1e-6;
      if ((v[0] * aim[0] + v[1] * aim[1]) / flat < cosCone) continue;               // in FRONT of the charge
      // TEAM friendly fire (matches melee / ranged / splash): ramming a teammate ROCKS them — a plain
      // STAGGER, never damage, never the COUNTER (topple + boost reset) and never attribution. Gated
      // BEFORE the counter + the damage path, so allies only ever get the harmless rock ("no friendly
      // fire, but stagger applies"). Non-team modes (solo / FFA — no `team` tags) have no allies to skip.
      if (e.team && tg.team && tg.team === e.team) {
        e.tackleHits[tg.id] = true;
        if (Number.isFinite(tg.poise) && tg.staggerT == null) armReaction(tg, 'stagger');
        endTackle(); return;   // STOP on the ally it bumped (rocked, unhurt)
      }
      // TACKLE COUNTER: the rammed target is MID-MELEE — a live swing carrying strike params (a
      // throw carries none), not already reeling. The CHARGE BEATS the swing: beginTackleCounter
      // TOPPLES the caught melee suit (→ the usual getup) and REWARDS the tackler with a boost reset
      // (and, for the pilot, kicks off the shove-down cinematic). The tackle STOPS on this contact.
      if (tg.swingT != null && tg.strikeParams && tg.staggerT == null) {
        e.tackleHits[tg.id] = true;
        beginTackleCounter(e, tg, state);
        endTackle(); return;   // STOP on the countered suit (a cinematic, if it began, keeps its own i-frames)
      }
      e.tackleHits[tg.id] = true;
      e.tackleHitCount = (e.tackleHitCount || 0) + 1;   // audio/impact edge (the body-check thud)
      tg.hitFlash = state.time; tg.hits = (tg.hits || 0) + 1; tg.lastHitBy = e.id;
      // impact spark on the target's hull facing the charge (reuse the melee-clash-fx seam)
      const lr = Math.min(latR(tg), flat);
      const cz = hullZ(tg);
      state.clashes.push({
        seq: state.clashSeq++,
        pos: [tg.transform.pos[0] - (v[0] / flat) * lr, tg.transform.pos[1] - (v[1] / flat) * lr, cz],
        dir: [-v[0] / flat, -v[1] / flat], t: state.time, fxColor: null, fxScale: null,
      });
      const mst = matchStat(state, e.id);
      if (Number.isFinite(tg.body.hp)) {
        const hp0 = tg.body.hp;
        tg.body.hp = Math.max(0, tg.body.hp - comboDamage(tg, dmg));
        if (mst) mst.dmg += hp0 - tg.body.hp;
      }
      armReaction(tg, 'stagger');   // staggers on hit (a kill still floors it — armReaction's kill override)
      endTackle(); return;   // STOP on the suit it rammed — the charge doesn't plow on
    }
  }

  // beginTackleCounter(tackler, victim, state) — the TACKLE COUNTER (the special event when a tackle
  // rams a suit MID-MELEE). Rock-paper-scissors: a CHARGE BEATS a swing. The tackle catches the melee
  // suit committed to its wind-up and STUFFS it — asymmetric, the TACKLER wins outright:
  //   • the VICTIM (the one swinging) is TOPPLED (armReaction 'topple', forced) — its swing cancelled,
  //     knocked flat, then the shared getup primitive stands it back up (the usual knockdown → get-up
  //     chain, run invincible by stepReaction). "the attacker gets stuffed by the tackle."
  //   • the TACKLER is REWARDED with a BOOST RESET — the gauge refilled to full and the overheat lock
  //     cleared, refunding the whole tackle cost — but ONLY on a landed counter ("only if tackle counter
  //     connects"). Its dash CONTINUES (it plowed through and won). A normal tackle (into a non-melee
  //     target) still just staggers and keeps the gauge dumped — the refund is the read's payoff.
  // No damage by default (so the topple → getup plays out); opt-in `counterDamage` on the TACKLER's rule
  // chips the victim if a world wants the stuff to bite. A big spark pours off the contact (the shared
  // clash-fx seam). Deterministic — pure geometry + the reaction primitives.
  function beginTackleCounter(tackler, victim, state) {
    armReaction(victim, 'topple', true);   // the swinging suit is STUFFED → topple → the usual getup logic
    victim.swingT = null; victim.swingCombo = false; victim.comboT = 0; victim.struckThisSwing = {};   // consume its swing
    victim.lastHitBy = tackler.id;
    victim.hitFlash = state.time; victim.hits = (victim.hits || 0) + 1;
    const dmg = (tackler.rule && tackler.rule.counterDamage) || 0;
    if (dmg > 0 && victim.body && Number.isFinite(victim.body.hp)) {
      const hp0 = victim.body.hp;
      victim.body.hp = Math.max(0, victim.body.hp - comboDamage(victim, dmg));
      const mst = matchStat(state, tackler.id); if (mst) mst.dmg += hp0 - victim.body.hp;
      if (victim.body.hp <= 0) { if (victim.noDestroy && Number.isFinite(victim.hpMax)) victim.body.hp = victim.hpMax; else victim.downed = true; }   // a lethal stuff still floors it (getup skipped by stepReaction); practice refills instead
    }
    // the TACKLER wins: BOOST RESET — refill the gauge + clear the overheat, refunding the tackle cost.
    const boostMax = (tackler.rule && tackler.rule.boostMax > 0) ? tackler.rule.boostMax : 0;
    if (boostMax > 0) { tackler.boost = boostMax; tackler.boostLock = false; }
    tackler.tackleCounterHit = (tackler.tackleCounterHit || 0) + 1;   // audio/fx edge (the stuffing + gauge chime)
    // CINEMATIC (tackle-cinematic.plan.md): when the PLAYER is in the counter and a camera exists, the
    // shove-down set piece takes over the positioning + animation — skip the classic fling. Otherwise fling.
    if (state.pilotId && (tackler.id === state.pilotId || victim.id === state.pilotId) && state.camera && state.cinematic == null) {
      beginTackleCinematic(tackler, victim, state);
      return;
    }
    const pv = victim.transform.pos, pt = tackler.transform.pos;
    let ux = pv[0] - pt[0], uy = pv[1] - pt[1]; const ul = Math.hypot(ux, uy) || 1e-6; ux /= ul; uy /= ul;
    victim.transform.heading = Math.atan2(-uy, -ux);   // the stuffed suit is flung facing back up the charge line
    const cz = hullZ(victim);
    state.clashes.push({ seq: state.clashSeq++, pos: [pv[0], pv[1], cz], dir: [ux, uy], t: state.time, fxColor: null, fxScale: 4, n: 40 });
  }

  // ── TACKLE-COUNTER CINEMATIC (tackle-cinematic.plan.md) — the shove-down set piece ─────────────
  // Modeled on beginClash/stepClash: a two-suit, timed, INVINCIBLE, rooted-pose lock. stepTackleCine
  // OWNS the body (rule/weapon/ai suppressed) while it runs; the follow rule reads world.cinematic to
  // swing to a SIDE view of the pair. Engine-only — poses are locomotion/gaitPhase, the camera is
  // engine-driven. The rest of the battle keeps stepping.
  const CINE_DUR = 4.5;
  function beginTackleCinematic(tackler, victim, state) {
    for (const u of [tackler, victim]) {   // the cinematic owns both suits — clear every transient combat state
      u.tackleT = null; u.tackleDir = null; u.tackleHits = {};
      u.swingT = null; u.swingCombo = false; u.comboT = 0; u.struckThisSwing = {};
      u.dodgeT = null; u.tumble = null; u.dodgeDir = null;
      u.staggerT = null; u.downPauseT = null; u.downed = false;   // the shove drives the descent, not a reaction
      u.vel[0] = 0; u.vel[1] = 0; if (u.vel.length > 2) u.vel[2] = 0;
    }
    // square up: the tackler grabs from the FRONT — pull it to grab distance facing the victim, which holds ground.
    const pv = victim.transform.pos, pt = tackler.transform.pos;
    let ux = pv[0] - pt[0], uy = pv[1] - pt[1]; const ul = Math.hypot(ux, uy) || 1e-6; ux /= ul; uy /= ul;
    const gap = (((tackler.collideVol && tackler.collideVol.a) || 2) + ((victim.collideVol && victim.collideVol.a) || 2)) * 1.05;
    pt[0] = pv[0] - ux * gap; pt[1] = pv[1] - uy * gap;
    tackler.transform.heading = Math.atan2(uy, ux);        // tackler faces the victim
    victim.transform.heading = Math.atan2(-uy, -ux);       // victim faces the tackler
    tackler.cineT = 0; tackler.cineDur = CINE_DUR; tackler.cineRole = 'shover'; tackler.cineLead = true; tackler.invincible = true;
    victim.cineT = 0; victim.cineDur = CINE_DUR; victim.cineRole = 'shoved'; victim.cineLead = false; victim.invincible = true;
    // pick the camera side so the view never swings across the axis (perp = (-uy, ux))
    let side = 1;
    if (state.camera) {
      const cp = state.camera.transform.pos, mx = (pt[0] + pv[0]) / 2, my = (pt[1] + pv[1]) / 2;
      side = ((cp[0] - mx) * (-uy) + (cp[1] - my) * ux) >= 0 ? 1 : -1;
    }
    state.cinematic = { a: tackler.id, b: victim.id, side };
    const cz = hullZ(victim);
    state.clashes.push({ seq: state.clashSeq++, pos: [pv[0], pv[1], cz], dir: [ux, uy], t: state.time, fxColor: null, fxScale: 3, n: 24 });
  }

  function stepTackleCine(e, dt, state) {
    if (e.cineT == null) return false;
    e.cineT += dt / (e.cineDur || CINE_DUR);
    e.invincible = true;
    const t = Math.min(1, e.cineT);
    if (e.cineRole === 'shover') {
      // hold the two-handed rifle-hold arms forward (the grab) — a static clip, no walk cycle — and
      // CREEP forward to stay at grab distance as the victim sinks (reads as leaning into the shove).
      e.locomotion = 'forward'; e.moving = false; e.gaitPhase = 0;
      const B = state.cinematic && state.byId[state.cinematic.b];
      if (B) {
        const dx = B.transform.pos[0] - e.transform.pos[0], dy = B.transform.pos[1] - e.transform.pos[1], dl = Math.hypot(dx, dy) || 1e-6;
        const gap = (((e.collideVol && e.collideVol.a) || 2) + ((B.collideVol && B.collideVol.a) || 2)) * 1.05;
        const over = dl - gap; if (over > 0.15) { e.transform.pos[0] += (dx / dl) * over * 0.12; e.transform.pos[1] += (dy / dl) * over * 0.12; }
      }
    } else {
      // the shoved suit stands idle for the first ~20% (the grab), then is SHOVED DOWN — the topple
      // clip driven 0→1 over the rest, held flat at the bottom.
      if (t < 0.2) { e.locomotion = 'forward'; e.moving = false; e.gaitPhase = 0; }
      else { e.locomotion = 'topple'; e.moving = true; e.gaitPhase = Math.min(1, (t - 0.2) / 0.7); }
    }
    if (e.cineT >= 1) {
      const wasShoved = e.cineRole === 'shoved';
      e.cineT = null; e.cineRole = null;
      if (e.cineLead) { e.cineLead = false; state.cinematic = null; }   // the lead clears the shared flag (camera eases back)
      if (wasShoved && Number.isFinite(e.poise)) {
        // RISE: hand the shoved suit to the shared getup primitive (invincible rise → back on its feet, rule resumes).
        e.staggerReturn = 'forward'; e.reactClip = 'getup'; e.reactDur = e.getupDur || (e.staggerDur || 1.3) * 1.4;
        e.staggerT = 0; e.downPauseT = null; e.locomotion = 'getup'; e.moving = true; e.gaitPhase = 0; e.invincible = true;
      } else {
        e.invincible = false; e.locomotion = 'forward'; e.moving = false; e.gaitPhase = 0;   // the tackler returns to control
      }
    }
    return true;
  }

  // melee connect adjudication (the saber swing) — note: NOT gated on a clash (beginClash
  // consumes the swings, so the gate never mattered; kept verbatim from the inline sequence).
  E.registerEntityAction('melee', (e, input, dt, state, world, owns) => {
    if (e.swingT != null && !owns.reaction && !owns.drop && !owns.cine) stepMelee(e, dt, state);
  }, 20);

  // TACKLE body-check adjudication (the shift dash)
  E.registerEntityAction('tackle', (e, input, dt, state, world, owns) => {
    if (e.tackleT != null && !owns.reaction && !owns.drop && !owns.clash && !owns.cine) stepTackle(e, dt, state);
  }, 30);

  // ── THE MOVESET (opt-in `r.moveset`, gameworld/combos.js lowerCombos: a combo manifest's moves and its tree of
  // beats) ── each press is a beat (L the fire press, H the heavy, S the special), BUFFERED: taken at once when the
  // body is free, else held `buffer` seconds and taken at the live move's CANCEL share, where the tree's next move on
  // that beat chains in (a fresh swing on its own clip, length, travel and blow). A press up to `late` after a move has
  // ended still chains; one between `pause[0]` and `pause[1]` after it takes the tree's pause branch; any other press
  // opens a string from the root. A press the tree has no move for is dropped, and every press says what became of it
  // (`e.mvPress`: { seq, beat, verdict, why }, a page's HUD reads it). A press during a move that chains on its beat is
  // held to the cancel however early; only a press with nothing to chain into ages out of the buffer. A dodge cancels
  // the live move. Absent: the
  // strike above, byte for byte.
  // THE ENGAGED FOE: the lock's target, else the nearest live foe the body is engaged with (in its combat stance, the
  // rule's `combat`: within its reach of a foe; a rule without one, within ENGAGE metres), else null
  const ENGAGE = 4;
  const AIM_TURN = 18, TAU2 = 2 * Math.PI;
  function mvFoe(e, world) {
    const L = world && world.lock, tg = L && L.pilot === e.id && L.target != null && world.byId ? world.byId[L.target] : null;
    if (tg && tg.transform) return tg;
    const r = e.rule;
    if (!world || !world.byId || e.team === 'foes' || (r.combat && !e.combat)) return null;
    const R = r.combat ? (r.combat.far ?? ENGAGE) : ENGAGE, p = e.transform.pos;
    let best = null, bd = R * R;
    for (const id in world.byId) {
      const x = world.byId[id];
      if (x === e || x.team !== 'foes' || x.gone || x.downed || !x.transform || (x.body && x.body.hp <= 0)) continue;
      const d = (x.transform.pos[0] - p[0]) ** 2 + (x.transform.pos[1] - p[1]) ** 2;
      if (d < bd) { bd = d; best = x; }
    }
    return best;
  }
  const headingTo = (e, x) => Math.atan2(x.transform.pos[1] - e.transform.pos[1], x.transform.pos[0] - e.transform.pos[0]);
  function mvFacing(e, world, ctx) {
    const L = world && world.lock, tg = L && L.pilot === e.id && L.target != null && world.byId ? world.byId[L.target] : null;
    if (tg && tg.transform) return Math.atan2(tg.transform.pos[1] - e.transform.pos[1], tg.transform.pos[0] - e.transform.pos[0]);
    return ctx.moveH != null ? ctx.moveH : null;
  }
  // the room ahead of a body along `dir`: to the nearest hittable body of another team in its path, less the two bodies'
  // radii and a hand (a lunge stops there, never through what it strikes)
  function mvRoom(e, world, dir) {
    let room = Infinity;
    if (!world || !world.byId) return room;
    const t = e.transform, R = e.rule.collideRadius ?? 0.3;
    for (const id in world.byId) {
      const o = world.byId[id];
      if (o === e || o.downed || o.gone || !(o.body && o.body.hittable) || (e.team && o.team === e.team)) continue;
      const vx = o.transform.pos[0] - t.pos[0], vy = o.transform.pos[1] - t.pos[1], ahead = vx * dir[0] + vy * dir[1];
      const side = Math.abs(vx * dir[1] - vy * dir[0]), need = R + latR(o) + 0.1;
      if (ahead > 0 && side < need) room = Math.min(room, Math.max(0, ahead - need));
    }
    return room;
  }
  // THE WEAPONS (opt-in `r.weapons`, gameworld/combos.js lowerArsenal: [{ id, name, figure, reach?, damage?, moveset }]):
  // the weapon cycle (R, a pad's right shoulder, the mouse's back button) steps to the next when no swing is live, its
  // string cleared; each weapon its own moves, reach and damage, and the figure it shows (`sheathed`: the blade on the
  // back, the fist's). `r.moveset` stays the current weapon's (the page reads its blend and its clips by it).
  // THE SWITCH CANCEL (opt-in, a moveset's `swap`: an arsenal's `switch: 'cancel'`): the cycle pressed mid-swing is HELD
  // (`S.swap`) and taken at the live move's switch point: its cancel, or, a move with none (a finisher), the end of its
  // blow. The rest of the move is cut with no rest and no cooldown, the next weapon is in hand, a press already buffered
  // opens ITS string at once, and the string's count carries on (`S.carry`, for the late window): one weapon's string
  // chained into the other's. Absent, the cycle mid-swing is dropped, as it was.
  // THE GUARD (opt-in `rule.guard`, a feel card's lowered: gameworld/feel/lower.js): { move, push, stun, parry, riposte,
  // stamina? } in seconds and metres. Held (`input.guard`) on the ground, out of a swing, a dodge, a reaction and a draw,
  // it is up (`e.guarding`, raised at `e.guardAt`); let go it comes down, unless blockstun holds it. A blow from the front
  // meets it (guardMeets, from stepMelee): within `parry` seconds of raising it (null: any guard) it is PARRIED, else
  // BLOCKED (`blockT` of blockstun: no move, no attack; pushed back `push` m/s over it; the stamina's `cost`, and run dry
  // the guard breaks into a stagger `break` long). The walk while guarding is `move` of the run (rules-platform.js).
  // Absent `rule.guard`, no field.
  function stepGuard(e, input, dt, world, ctx) {
    const G = e.rule.guard, now = world && world.time != null ? world.time : 0;
    if (e.blockT > 0) {
      e.blockT = Math.max(0, e.blockT - dt);
      if (e.guardPush) { const k = G.stun > 0 ? e.blockT / G.stun : 0; e.transform.pos[0] += e.guardPush[0] * k * dt; e.transform.pos[1] += e.guardPush[1] * k * dt; }
    } else e.guardPush = null;
    const St = G.stamina;
    if (St) { if (e.guardSt == null) e.guardSt = St.max; if (!e.guarding) e.guardSt = Math.min(St.max, e.guardSt + St.regen * dt); }
    const can = e.swingT == null && !ctx.dodging && e.staggerT == null && e.grounded !== false && !(e.weapon && e.weapon.charging) && !(St && e.guardSt <= 0 && !e.guarding);
    const want = !!input.guard;
    if (want && !e.guarding && can) { e.guarding = true; e.guardAt = now; }
    // (`blockT` is unset until the guard first blocks: a guard never struck still comes down when let go)
    else if (e.guarding && !(e.blockT > 0) && (!want || !can)) e.guarding = false;
  }
  // a blow (attacker A's swing, `v` from A to the guard's body) meets the guard `tg`: 'parry', 'block', or null (it lands)
  function guardMeets(tg, A, v, flat, state) {
    const G = tg.rule && tg.rule.guard;
    if (!G || !tg.guarding || tg.staggerT != null || (A.strikeParams && A.strikeParams.unblockable)) return null;
    const f = fwdXY(tg.transform.heading), ux = -v[0] / flat, uy = -v[1] / flat;
    if (f[0] * ux + f[1] * uy <= 0) return null;   // (from behind: it lands)
    const lr = latR(tg), at = [tg.transform.pos[0] + ux * lr, tg.transform.pos[1] + uy * lr, hullZ(tg)];
    // (a hero whose blows clang, `rule.clang`, is never parried: the guard only blocks, its string going on)
    const parry = !(A.rule && A.rule.clang) && (G.parry == null || state.time - (tg.guardAt ?? -1e9) <= G.parry + 1e-9);
    tg.guardSeq = (tg.guardSeq || 0) + 1;
    if (parry) {
      // PARRIED: the attacker's swing spent, it staggered open for the riposte; the guard free at once
      A.swingT = null; A.swingCombo = false; A.comboT = 0; A.struckThisSwing = {};
      armReaction(A, 'stagger', true);
      if (A.staggerT != null && A.reactClip === 'stagger' && G.riposte > 0) A.reactDur = G.riposte;
      A.parriedT = state.time;
      tg.blockT = 0; tg.guardPush = null; tg.parries = (tg.parries || 0) + 1;
      tg.lastGuard = { seq: tg.guardSeq, kind: 'parry', by: A.id, t: state.time, at: Math.round((state.time - (tg.guardAt ?? state.time)) * 1e4) / 1e4 };
      state.clashes.push({ seq: state.clashSeq++, pos: at, dir: [ux, uy], t: state.time, fxColor: 0xffd27a, fxScale: 5, n: 48 });
      return 'parry';
    }
    // BLOCKED: blockstun, pushed back along the blow, the stamina spent (run dry: the guard broken, a stagger)
    tg.blockT = G.stun; tg.guardPush = [-ux * G.push, -uy * G.push]; tg.blocks = (tg.blocks || 0) + 1;
    let broke = false;
    if (G.stamina) { tg.guardSt = (tg.guardSt ?? G.stamina.max) - G.stamina.cost; if (tg.guardSt <= 0) { tg.guardSt = 0; broke = true; } }
    tg.lastGuard = { seq: tg.guardSeq, kind: broke ? 'break' : 'block', by: A.id, t: state.time, at: Math.round((state.time - (tg.guardAt ?? state.time)) * 1e4) / 1e4 };
    state.clashes.push({ seq: state.clashSeq++, pos: at, dir: [ux, uy], t: state.time, fxColor: 0xcfe8ff, fxScale: 2.5, n: 16 });
    if (broke) { tg.guarding = false; tg.blockT = 0; tg.guardPush = null; armReaction(tg, 'stagger', true); if (tg.staggerT != null && G.stamina.break > 0) tg.reactDur = G.stamina.break; }
    return 'block';
  }
  const AIM_LINGER = 0.3;   // (seconds the aim holds after a loose or the last round, before the hero lowers it)
  const RISE = 1.12;        // (a launcher's rise: × the hero's own jump, to meet the foe near its apex)
  function stepMoveset(e, input, dt, world, ctx, boosting0) {
    const r = e.rule, t = e.transform, now = world && world.time != null ? world.time : 0, Ws = Array.isArray(r.weapons) && r.weapons.length ? r.weapons : null;
    let boosting = boosting0;
    const S = e.mv || (e.mv = { node: null, move: null, buf: null, endT: -1e9, k: 0, seq: 0 });
    const say = (beat, verdict, why) => { S.seq++; e.mvPress = { seq: S.seq, beat, verdict, why, t: now }; };
    if (Ws && S.swap != null) {
      const M0 = Ws[e.weaponIdx || 0].moveset, cur = e.swingT != null && S.move ? M0.moves[S.move] : null;
      const at = cur ? (cur.cancel < 1 ? cur.cancel : cur.contact ? cur.contact[1] : e.strikeParams && e.strikeParams.to != null ? e.strikeParams.to : 1) : 0;
      if (!cur || e.swingT >= at) {
        if (cur) { e.swingT = null; e.mvTravel = null; e.mvSpin = null; S.carry = S.k; S.carryT = now + M0.late + M0.buffer; S.endT = now; }
        else S.k = 0;
        e.weaponIdx = ((e.weaponIdx || 0) + 1) % Ws.length;
        S.node = null; S.move = null; S.swap = null;
        say('cycle', 'taken', cur ? `a switch cancel: the ${Ws[e.weaponIdx].name}` : `the ${Ws[e.weaponIdx].name}`);
      }
    }
    if (Ws && input.cycle) {
      if (e.swingT != null && Ws.length > 1 && Ws[e.weaponIdx || 0].moveset.swap) { if (S.swap == null) { S.swap = now; say('cycle', 'held', 'mid-swing: taken at the move\'s switch point'); } }
      else if (e.swingT != null) say('cycle', 'dropped', 'mid-swing: the weapon changes between moves');
      else if (Ws.length > 1) {
        e.weaponIdx = ((e.weaponIdx || 0) + 1) % Ws.length;
        S.node = null; S.move = null; S.buf = null; S.k = 0; e.mvTravel = null;
        say('cycle', 'taken', `the ${Ws[e.weaponIdx].name}`);
      }
    }
    const Wc = Ws ? Ws[e.weaponIdx || 0] : null, M = Wc ? Wc.moveset : r.moveset;
    // THE HOLSTER (`rule.holster`, gameworld/arsenal.js: the open city's pistol): the weapon's sidearm drawn or put away
    // on the cycle (R) or by its number (1 the hands, 2 the gun). Drawn, the click fires it and swings nothing; put
    // away, it fires not at all and the click swings. Facts: `gunOut`
    if (r.holster && Wc && Wc.sidearm) {
      const want = input.slot === 1 ? false : input.slot === 2 ? true : input.cycle ? !e.gunOut : !!e.gunOut;
      if (want !== !!e.gunOut && e.swingT == null) { e.gunOut = want; say('cycle', 'taken', want ? Wc.sidearm.name : 'Unarmed'); }
      input = { ...input, special: e.gunOut && (input.special || input.fire) ? 1 : 0, fire: e.gunOut ? 0 : input.fire };
    }
    if (Wc) { r.moveset = M; e.mvWeapon = Wc.id; }
    // THE SIDEARM (a weapon's `sidearm`, gameworld/combos.js: S, its ranged weapon, combat-ranged.js stepWeapon on the S
    // press): the current weapon's, each its own state kept across the cycle (a quiver's arrows, a magazine)
    if (Wc && Wc.sidearm && E.initWeapon && e.sidearmId !== Wc.sidearm.id) {
      const sa = e.sidearms || (e.sidearms = {});
      if (e.weapon && e.sidearmId) sa[e.sidearmId] = e.weapon;
      e.weapon = sa[Wc.sidearm.id] || E.initWeapon(Wc.sidearm.weapon); e.sidearmId = Wc.sidearm.id;
    }
    if (Wc) e.mvRanged = Wc.sidearm ? { id: Wc.sidearm.id, name: Wc.sidearm.name, mode: Wc.sidearm.mode, ...(Wc.sidearm.hand ? { hand: Wc.sidearm.hand } : {}), ...(Wc.sidearm.dual ? { dual: true } : {}) } : null;
    // THE SIDEARM'S AIM (S held): the locked foe, else the nearest foe in front (within 35° of the facing, in range): the
    // round leaves the hero's chest straight for the foe's (`e.mvAim`, stepWeapon's aim in hand) and the hero turns to it; with
    // none, where the hero faces (a draw: where the camera looks). A DRAW held swings nothing, the platform rule walking
    // the hero at the aim's pace
    const drawing = !!(e.weapon && e.weapon.charging);
    e.mvAim = null;
    if (Wc && Wc.sidearm && (input.special || drawing)) {
      const L = world && world.lock, locked = L && L.pilot === e.id && L.target != null && world.byId ? world.byId[L.target] : null;
      let tg = locked && !locked.downed ? locked : null;
      if (!tg && world && world.byId) {
        const range = Math.min(40, (e.weapon && e.weapon.range) || 30), fh = fwdXY(t.heading);
        let best = Infinity;
        for (const id in world.byId) {
          const o = world.byId[id];
          if (o === e || o.downed || o.gone || !(o.body && o.body.hittable) || (e.team && o.team === e.team)) continue;
          const vx = o.transform.pos[0] - t.pos[0], vy = o.transform.pos[1] - t.pos[1], d = Math.hypot(vx, vy);
          if (d < 1e-3 || d > range || (vx * fh[0] + vy * fh[1]) / d < Math.cos(35 * Math.PI / 180)) continue;
          if (d < best) { best = d; tg = o; }
        }
      }
      if (tg) {
        const eye = (e.weapon && e.weapon.eye) || 1.25, from = [t.pos[0], t.pos[1], t.pos[2] + eye];
        // (the chest: four tenths of the body's half height above its middle, well inside it)
        const tz = tg.transform.pos[2] + (tg.body.egg ? tg.body.egg.cz + 0.4 * tg.body.egg.c : (tg.body.radius || 0.5));
        const dir = [tg.transform.pos[0] - from[0], tg.transform.pos[1] - from[1], tz - from[2]];
        e.mvAim = { from, dir }; t.heading = Math.atan2(dir[1], dir[0]);
      } else if (drawing && world && world.cameraYaw != null) t.heading = world.cameraYaw;
    }
    // THE AIM'S POSE (the page plays it: the sidearm's `aim` clip, hero-swing-body.js aimClip): while S holds the sidearm
    // and no swing owns the body, a draw at its share (the string back as the bow draws), held a beat after a loose
    // (the GUARD's pose first while it is up, combat-melee.js stepGuard: the weapon's `guard`, its shield on the page)
    if (e.guarding && Wc && Wc.guard) { e.mvPose = { clip: Wc.guard.clip, phase: 0, ...(Wc.guard.prop ? { prop: Wc.guard.prop } : {}) }; e.mvPoseT = 0; }
    else if (Wc && Wc.sidearm && Wc.sidearm.aim && e.swingT == null && (input.special || drawing)) {
      const w = e.weapon, k = drawing && w.chargeTime > 0 ? Math.min(1, (w.chargeT || 0) / w.chargeTime) : 0;
      e.mvPose = { clip: Wc.sidearm.aim, phase: Math.round(k * 1e4) / 1e4, sidearm: true, prop: Wc.sidearm.mode === 'draw' ? 'bow' : 'guns' }; e.mvPoseT = AIM_LINGER;
    } else if (e.mvPose && e.mvPose.sidearm && e.swingT == null && (e.mvPoseT = (e.mvPoseT || 0) - dt) > 0) e.mvPose = { ...e.mvPose, phase: 0 };
    else if (e.mvPose) e.mvPose = null;
    if (e.grounded && e.launchedBy === 'rise') e.launchedBy = null;   // (a rise landed: the next jump is the legs' again)
    // THE AIR'S AIM (`mvThrown`, the foe a launch threw): while the hero is in the air after it, the body turns to that foe
    // (AIM_TURN rad/s, the stick's turn held off it, rules-platform.js), and an air move is taken facing it; landed, or
    // the foe gone, it is let go (on the ground once no move plays: the launcher's own frames keep it for the rise)
    const aimed = e.mvThrown != null && world && world.byId ? world.byId[e.mvThrown] : null;
    if (aimed && !e.grounded && !aimed.gone && !aimed.downed && aimed.transform) {
      const d = ((headingTo(e, aimed) - t.heading + Math.PI) % TAU2 + TAU2) % TAU2 - Math.PI, mx = AIM_TURN * dt;
      t.heading += Math.max(-mx, Math.min(mx, d));
    } else if (e.mvThrown != null && ((e.grounded && e.swingT == null) || !aimed || aimed.gone || aimed.downed)) e.mvThrown = null;   // (the launcher still playing holds it for the rise)
    // (THE MP POOL, the moveset's `mp`: full at the start, back at `regen` a second; a special spends it, a blow landed
    // adds `onHit`, stepMelee)
    if (M.mp) e.mp = e.mp == null ? M.mp.max : Math.min(M.mp.max, e.mp + (M.mp.regen || 0) * dt);
    const edge = (k, prev) => { const on = !!input[k], was = !!e[prev]; e[prev] = on; return on && !was; };
    const lE = edge('fire', 'strikePrev'), hE = edge('heavy', 'heavyPrev'), sE = edge('special', 'specialPrev');
    // (BACK + HEAVY, `bH`: the heavy pressed with the stick pulled away from where the hero faces, against the lock's
    // facing as a stylish game reads it; a tree with no bH plays it as H)
    const airborne = !ctx.space && !e.grounded && (e.hoverGrace || 0) <= 0, T0 = airborne ? M.airTree || {} : M.tree;
    // (back is away from the ENGAGED foe, locked on or not; with none, away from where the hero faces)
    const foe0 = hE ? mvFoe(e, world) : null;
    const back = ctx.moveH != null ? Math.cos(ctx.moveH - (foe0 ? headingTo(e, foe0) : t.heading)) < -0.5 : (input.forward || 0) < -0.5;
    const beat1 = hE ? (back && (T0.bH || (S.node && S.node.next && S.node.next.bH)) ? 'bH' : 'H') : lE ? 'L' : sE ? 'S' : null;
    // (THE MODIFIER held, `mod` (the right trigger, left Ctrl): a face pressed with it is that face's SPECIAL, `mL` `mH`
    // `mS`, where the tree has one; mS is the MP ability in the sidearm's place)
    const mB = beat1 && beat1 !== 'bH' ? `m${beat1}` : beat1 === 'bH' ? 'mH' : null;
    const beat0 = input.mod && mB && (T0[mB] || (S.node && S.node.next && S.node.next[mB])) ? mB : beat1;
    // (S is the sidearm's when the weapon carries one: stepWeapon takes it; a draw held refuses the blades)
    const beat = beat0 === 'S' && Wc && Wc.sidearm ? null : beat0;
    if (beat && drawing) { say(beat, 'dropped', 'drawing the bow'); S.buf = null; }
    else if (beat && e.blockT > 0) { say(beat, 'dropped', 'in blockstun'); S.buf = null; }
    else if (beat) {
      if (e.guarding) e.guarding = false;   // (a press out of the guard: the guard down, the move taken)
      if (S.buf) say(S.buf.beat, 'dropped', 'another press came first');
      S.buf = { beat, t: now };
    }
    // a dodge cancels the live move
    // (a move ended: its own COOLDOWN before it opens a string again, a heavy's; a finisher's REST before any string opens)
    const ended = () => { const m = M.moves[S.move]; if (m && m.cooldown > 0) (S.cool ??= {})[S.move] = now + m.cooldown; if (m && m.role === 'finisher' && M.rest > 0) S.restT = now + M.rest; };
    if (ctx.dodging && e.swingT != null) { ended(); e.swingT = null; e.mvTravel = null; S.move = null; S.endT = now; }
    // the live move: its time, its end
    if (e.swingT != null && S.move) {
      const live = M.moves[S.move];
      e.swingT += dt / live.dur;
      // (a ground move ends on leaving the ground; an AIR move lives in the air and ends on landing)
      if (e.swingT >= 1 || (live.air ? e.grounded : airborne)) { ended(); e.swingT = null; e.mvTravel = null; S.move = null; S.endT = now; }
      // THE SPIN (a move's `spin`): the body turned through its turns from a little before the blow to a little after it
      else if (e.mvSpin && e.strikeParams) {
        const P = e.strikeParams, a = Math.max(0, P.from - 0.12), z = Math.min(1, P.to + 0.1), q = Math.max(0, Math.min(1, (e.swingT - a) / (z - a)));
        t.heading = (e.mvSpin.h0 + 2 * Math.PI * e.mvSpin.turns * q * q * (3 - 2 * q)) % (2 * Math.PI);
      }
      // THE RISE (a launcher's `rise`): its blow launched a foe and the heavy is still held: the hero leaves the ground
      // with it, the move cut there, into the air string
      else if (live.rise && e.mvLaunched && input.heavy && e.grounded) {
        ended(); e.swingT = null; e.mvTravel = null; S.move = null; S.endT = now;
        e.vel[2] = (r.jumpSpeed ?? 8.5) * RISE; e.grounded = false; e.coyote = 1; e.mvRose = now; e.launchedBy = 'rise';   // (the rise is the blow's, not the legs': no jump released cuts it)
        say('H', 'taken', 'held through the launch: rising with it');
      }
    }
    e.mvLaunched = false;
    if (e.swingT == null) e.mvSpin = null;
    // THE HANG (air stickiness, the moveset's `air`): an air move holds the hero aloft, its gravity `hang` of its own
    // while the move plays (rules-platform.js reads `mvHang`)
    e.mvHang = e.swingT != null && S.move && M.moves[S.move].air && M.air ? M.air.hang : null;
    // the buffered beat, taken where the tree and the timing allow
    if (S.buf && !ctx.charging && !ctx.kneeling && !ctx.dodging && (e.grounded || ctx.space || (airborne && M.airTree))) {
      const b = S.buf.beat, N = S.node;
      let next = null, how = null, wait = false;
      if (e.swingT != null) {
        const cur = M.moves[S.move];
        if (S.swap != null) wait = true;   // (a switch held: the press waits for the next weapon, where it opens its string)
        else if (N && N.next && N.next[b]) { if (e.swingT >= cur.cancel) { next = N.next[b]; how = 'chained at the cancel'; } else wait = true; }
        else wait = true;   // (no move on this beat from here: taken as an opener once the move has ended)
      } else {
        const since = now - S.endT;
        if (N && N.pause && N.pause[b] && since >= M.pause[0] && since <= M.pause[1]) { next = N.pause[b]; how = 'chained on the pause'; }
        else if (N && N.next && N.next[b] && since <= M.late + 1e-9) { next = N.next[b]; how = 'chained after the move'; }
        else if (T0[b]) {
          // (an opener waits out the finisher's rest and its own cooldown: held when the wait is inside the buffer, else dropped)
          const op = T0[b].move, rest = (S.restT ?? -1e9) - now, cool = ((S.cool && S.cool[op]) ?? -1e9) - now, left = Math.max(rest, cool);
          if (left <= 1e-9) { next = T0[b]; how = airborne ? 'an air opener' : 'an opener'; }
          else if (left <= M.buffer + 1e-9) wait = true;
          else { say(b, 'dropped', rest >= cool ? `resting after the finisher (${left.toFixed(2)} s)` : `${op} cooling down (${left.toFixed(2)} s)`); S.buf = null; }
        }
        else { say(b, 'dropped', airborne ? `no air move on ${b}` : `no move on ${b}`); S.buf = null; }
      }
      // (a move that costs MP, the pool short: refused, said)
      if (next && M.moves[next.move].mp > 0 && (e.mp ?? 0) < M.moves[next.move].mp - 1e-9) { say(b, 'dropped', `not enough MP (${Math.floor(e.mp ?? 0)} of ${M.moves[next.move].mp})`); S.buf = null; next = null; }
      if (next) {
        const mv = M.moves[next.move];
        if (mv.mp > 0) e.mp -= mv.mp;
        if (boosting) { e.boostCut = true; boosting = false; }   // a strike out of the sprint cuts it
        // (a launcher, taken on back + heavy, turns to the foe it was pulled back from, never along the stick)
        const aimA = airborne && e.mvThrown != null && world && world.byId ? world.byId[e.mvThrown] : null;
        const foeB = aimA && aimA.transform ? aimA : b === 'bH' ? mvFoe(e, world) : null, face = foeB ? headingTo(e, foeB) : mvFacing(e, world, ctx);
        if (face != null) t.heading = face;
        const spec = meleeSwingSpec(r, r, mv.swing, false);
        // THE FOOTWORK (hero-swing-body.js moveClip): a move steps in only where there is room for all of its travel (a
        // body ahead nearer than that, it plays in place: its `_still` clip, no travel), so the feet its clip plants
        // stay planted on the floor; a figure with the move's own clips plays them, any other its swing's
        const room = mv.travel ? mvRoom(e, world, fwdXY(t.heading)) : Infinity, travels = !!mv.travel && (mv.travel.kind === 'dash' || room >= mv.travel.m - 1e-9);   // (a dash glides in, closing on what is ahead)
        // (a PLANT chained into from another plant while its feet are still more split than not, before the middle of
        // their drawing back, begins split: its `_on` clip, so the feet hold their split from cut to cut; the closing
        // runs from the blow's end to hero-swing-body.js PLANT.end, 0.94, here its own copy)
        const was = M.moves[S.move], c1 = was ? (was.contact ?? r.strikeContact ?? [0, 0.6])[1] : 0;
        const onPlant = !!(mv.plant && was && was.plant && e.swingT != null && e.swingT <= (c1 + Math.max(c1 + 0.05, 0.94)) / 2);
        e.swingT = 0; e.swingClip = r.moveClips && mv.clip ? (mv.travel && !travels ? `${mv.clip}_still` : onPlant ? `${mv.clip}_on` : mv.clip) : spec.clip;
        e.strikeParams = { ...spec.params, ...(Wc && Wc.reach != null ? { reach: Wc.reach } : {}), ...(mv.reach ? { reach: mv.reach } : {}), damage: (r.strikeDamage ?? 0) * (Wc && Wc.damage != null ? Wc.damage : 1) * (mv.damage ?? 1), ...(mv.impact != null ? { impact: mv.impact } : {}), topple: !!mv.topple, launch: mv.launch ?? 0, ...(mv.slam ? { slam: mv.slam } : {}), ...(mv.knock ? { knock: mv.knock } : {}) };
        // (an air move's KICK, the air's stickiness: the climb or the fall stopped, the hero lifted a little as it begins, the
        // hang holding it there beside the foe it struck)
        if (mv.air && M.air && !e.grounded) e.vel[2] = M.air.kick;
        breakGuards(e);
        e.swingCount = (e.swingCount || 0) + 1; e.struckThisSwing = {}; e.lastSwingDir = mv.swing;
        const fw = fwdXY(t.heading), P = e.strikeParams;
        if (mv.contact) { P.from = mv.contact[0]; P.to = mv.contact[1]; }
        // (an ARC: the blow's reach round the hero, its cone's half; 360 all round, a spin attack's) and a SPIN: the body
        // turned through `spin` turns over the blow, back to the facing it was taken at
        if (mv.arc) P.cosCone = Math.cos(Math.min(180, mv.arc / 2) * Math.PI / 180);
        e.mvSpin = mv.spin ? { h0: t.heading, turns: mv.spin } : null;
        // (the travel waits out the blend into the move, at most half its way to the blow: hero-swing-body.js travelAt)
        const tTo = mv.travel ? Math.max(0.05, mv.travel.kind === 'step' || mv.travel.kind === 'dash' ? P.from : P.to) : 0;
        e.mvTravel = travels ? { dir: [fw[0], fw[1]], kind: mv.travel.kind, m: mv.travel.m, from: Math.min(mv.travel.wait || 0, tTo * 0.5), to: tTo, done: 0 } : null;
        // (an opener out of a switch cancel carries the string's count on: S.carry)
        S.k = how === 'an opener' || how === 'an air opener' ? (S.carryT != null && now <= S.carryT ? S.carry + 1 : 1) : S.k + 1; S.carryT = null;
        S.node = next; S.move = next.move;
        say(b, 'taken', `${how}: ${next.move}${next.ends ? ` (ends ${next.ends.join(', ')})` : ''}`);
        S.buf = null;
      } else if (wait) { /* held in the buffer */ }
    }
    // a press waiting on the live move's cancel, where the tree chains on its beat, is held until it; any other ages out
    // of the buffer (a press too early with nothing to chain into)
    const chains = S.buf && e.swingT != null && (S.swap != null || (S.node && S.node.next && S.node.next[S.buf.beat]));
    if (S.buf && !chains && now - S.buf.t > M.buffer + 1e-9) { say(S.buf.beat, 'dropped', 'too early: the move has nothing on that beat to chain into'); S.buf = null; }
    e.mvMove = S.move; e.mvRole = S.move ? M.moves[S.move].role : null; e.mvHit = S.k; e.mvCombos = S.node ? S.node.combos : null;
    return { swinging: e.swingT != null, boosting };
  }

  // ── S4: the platform ACT phase — melee strike + throw ride the maneuver seam (the blocks that
  // were woven inline in the platform rule; ctx carries the frame locals they shared).
  E.registerPlatformManeuver('act', 'strike', (e, input, dt, world, ctx) => {
    const { space, probe, eye, f, sideIn, activeCfg, charging, kneeling, dodging, tackling } = ctx;
    let boosting = ctx.boosting;
    let swinging = ctx.swinging;
    const r = e.rule, t = e.transform;
    // MELEE STRIKE (opt-in `strike:'melee'` on the rule; fire = left mouse —
    // the SAME input the ranged weapon subsystem reads, so "click acts the
    // active weapon" holds across every armed unit: a unit carries either a
    // ranged `weapon` or melee swing clips, never both). The fire press EDGE
    // roots the entity and plays the swing clip ONCE — phase driven by TIME
    // (0→1 over `strikeDur` sec), not distance — then control returns to the
    // gait through the normal mix crossfade. Boost or losing footing cancels
    // mid-swing. Direction variants (forward/left/right from held WASD at
    // press time) arrive with their clips; until then every press swings
    // 'neutral' — the overhead cross.
    // With a loadout, the strike mode comes from the ACTIVE config (a melee slot carries
    // `strike:'melee'`), so the click routes to whatever is currently in the fist.
    if (r.guard) stepGuard(e, input, dt, world, ctx);   // (the guard, before the moves: a press out of it drops it)
    const strikeOn = activeCfg ? activeCfg.strike === 'melee' || activeCfg.strike === true
      : r.strike === 'melee' || r.strike === true;
    if (strikeOn && !tackling && r.moveset && !activeCfg) {
      const out = stepMoveset(e, input, dt, world, ctx, boosting);
      swinging = out.swinging; boosting = out.boosting;
    } else if (strikeOn && !tackling) {
      const fireEdge0 = !!input.fire && !e.strikePrev;
      e.strikePrev = !!input.fire;
      // THE CUT STRING (an action game's ONE attack button: under world or camera movement, rules-platform.js `cutIn`,
      // or a rule's own `cutString`): each press takes the next cut of the string in turn (CUT_STRING: the forehand, the
      // backhand, the overhead to finish), whatever the stick holds; a press inside the window after a cut takes the
      // next, else the first again, and a press made while a cut still swings is kept for the moment it ends, so a
      // mashed button strings its cuts. The cuts are the variation, the button one. A hero that steers its own facing
      // keeps the cut by the stick (below)
      const cutString = Array.isArray((activeCfg && activeCfg.cutString) || r.cutString) ? ((activeCfg && activeCfg.cutString) || r.cutString) : (ctx.cutIn && r.cutString !== false ? CUT_STRING : null);
      if (cutString && fireEdge0 && e.swingT != null) e.cutQueued = true;
      const fireEdge = fireEdge0 || (!!cutString && !!e.cutQueued && e.swingT == null);
      // COMBO 1 + MELEE ENFORCEMENT (2026-07-28, supersedes the unbounded 2026-07-27 strings;
      // opt-in `combo:1` on the slot): a combo-1 slot allows a TWO-HIT string — the opener plus
      // exactly ONE follow-up. The opener (whiff or hit) opens the follow-up window
      // (`comboWindow` sec); a timed click inside it is a COMBO step only if it swings a
      // DIFFERENT direction than the opener (a repeat-direction click stays governed by the
      // cooldown). The follow-up aims by the LIVE heading at click time (the camera-honored
      // cut), and a back-cleave step still KNOCKS DOWN on connect. The follow-up does NOT open
      // another window — the string is CAPPED at 2 — and after it the fist is spent for the
      // longer `comboCooldown` (below) before the same weapon can melee again.
      const comboDepth = (activeCfg && activeCfg.combo) || (!activeCfg && r.combo) || 0;
      // MELEE COOLDOWN (R20.5, opt-in `strikeCooldown` sec on the slot/rule): after a swing ends
      // the fist is SPENT for that long — a fresh opener is refused. The one exception is a
      // COMBO click (inside the window): the follow-up bypasses the cooldown by design, or the
      // 0.8s window could never beat a 2s lockout. The timer ticks world-side (stepWorld), so it
      // keeps draining through staggers and pilot transfers like every other weapon timer.
      const strikeCd = (activeCfg && activeCfg.strikeCooldown) ?? r.strikeCooldown ?? 0;
      // COMBO COOLDOWN (2026-07-28): the ENFORCED lockout after a combo FOLLOW-UP lands — 2.5s
      // by default, longer than the base per-swing `strikeCooldown`, so the 2-hit burst is paid
      // for. Only a completed follow-up arms it; a lone opener keeps the base cooldown.
      const comboCooldown = (activeCfg && activeCfg.comboCooldown) ?? r.comboCooldown ?? 2.5;
      // DIRECTIONAL pick, resolved BEFORE the combo gate (the string rule reads it): the held
      // WASD at press time picks which strike plays (dominant planar axis, same read as the
      // boost/dodge direction pick). sideIn > 0 = right; forward > 0 = W (thrust) / < 0 = S
      // (the great cleave → the topple swing). No direction held = the standing overhead cross.
      // Missing clips degrade to swing_neutral in the renderer (__clipLookup).
      // (a cut string: the next cut in turn, inside the window after the last; else the first)
      const cutStep = cutString ? ((e.comboT || 0) > 0 && (e.cutStep || 0) < cutString.length - 1 ? (e.cutStep || 0) + 1 : 0) : 0;
      const swingDir = cutString ? cutString[cutStep] : Math.abs(sideIn) > Math.abs(input.forward)
        ? (sideIn > 0 ? 'right' : 'left')
        : (input.forward < -1e-3 ? 'back' : input.forward > 1e-3 ? 'forward' : 'neutral');
      const comboClick = cutString ? cutStep > 0 : comboDepth > 0 && (e.comboT || 0) > 0 && swingDir !== e.lastSwingDir;
      if (e.swingT == null && fireEdge && (((e.strikeCdT || 0) > 0 && !comboClick) || (e.readyT || 0) > 0)) {
        // spent — the click is eaten: the melee cooldown (combo click excepted), OR the
        // post-switch READY-TIME (which nothing bypasses — a fresh saber can't insta-swing).
      } else if (e.swingT == null && fireEdge && !charging && !kneeling && !dodging
          // BOOST-CANCEL MELEE (R22): activating melee mid-boost CUTS the thrust and swings
          // like you are standing — allowed only on a cooldown-paced slot (strikeCooldown > 0;
          // a free-swing slot would make the cancel a spammable brake) and only with footing
          // under the jets (a grounded dash or the hover cushion — an airborne boost-jump arc
          // still refuses). Not boosting → the classic grounded/space gate, unchanged.
          && (boosting ? strikeCd > 0 && (e.grounded || e.hovering || space) : (e.grounded || space))) {
        if (boosting) {
          e.boostCut = true; boosting = false;   // cut the thrust; `halt` roots the swing below
          // the hover cushion COLLAPSES under the strike — plant the feet and swing standing
          // (waiting out a tall clearance's fall would eat the swing; over a probe-null void
          // there is nothing to plant on and the ordinary fall + grace rules apply)
          if (e.hovering) {
            const gz = probe(t.pos[2] - eye);
            if (gz != null) { t.pos[2] = gz + eye; e.vel[2] = 0; e.grounded = true; e.hovering = false; }
          }
        }
        const sc = activeCfg || r;
        // NAMED SWING SET (geof heat rod): a melee slot may name its own clip set
        // (`swingSet:'whip'` → whip_<dir> clips), so two melee slots on ONE figure
        // don't collide on the shared swing_<dir> clip names. Default 'swing' —
        // every existing melee slot picks the same clips as before.
        // the swing CLIP + `strikeParams` (reach/cone/contact-window/damage/topple) — the shared
        // meleeSwingSpec, so the ai melee-seek lands the exact same numbers. `strikeVerbs` per-direction
        // overrides + the back-cleave topple default all live inside it.
        const spec = meleeSwingSpec(sc, r, swingDir, comboDepth > 0);
        e.swingT = 0; e.swingClip = spec.clip;
        // COMMITTED STEP (opt-in `r.cleaveStep`, world units): the great-cleave (back) LUNGES the
        // whole body a real step forward in world space so the sword-side leg's plant lands ground,
        // not air. Direction commits to the current facing at the swing start (like tackle/dodge).
        // Absent `r.cleaveStep` → null, byte-identical.
        e.cleaveStepDir = (swingDir === 'back' && (r.cleaveStep || 0) > 0) ? [f[0], f[1]] : null;
        e.cleaveStepProg = 0;
        breakGuards(e);   // attacking spends any protection (spawn shield / wake guard / dodge i-frames)
        e.swingCombo = comboClick;   // clicked inside the window → this is the knockdown-capable swing
        e.comboT = 0;                // one chance — the window is spent
        // a fresh swing: bump the count (the audio channel plays the crackling-ozone whoosh
        // on this edge), reset the once-per-target melee gate, and stamp the strike numbers.
        // `lastSwingDir` is the combo-string memory — the NEXT window's different-direction gate.
        e.swingCount = (e.swingCount || 0) + 1;
        e.struckThisSwing = {};
        e.strikeParams = spec.params;
        e.lastSwingDir = swingDir;
        if (cutString) { e.cutStep = cutStep; e.cutQueued = false; }
      } else if (e.swingT != null) {
        const wasCombo = !!e.swingCombo;   // was THIS swing the combo follow-up? (captured before the reset)
        e.swingT += dt / ((activeCfg && activeCfg.strikeDur) ?? r.strikeDur ?? 0.9);
        // boost or losing footing cancels mid-swing — but the hover-coyote grace covers the
        // short cushion drop after a BOOST-CANCEL opener (the ≤ankle-height fall to standing
        // must not kill the swing it paid for; a genuine ledge fall outlives the grace and
        // still cancels).
        if (e.swingT >= 1 || boosting || (!space && !e.grounded && (e.hoverGrace || 0) <= 0)) {
          // COMBO CAP (2026-07-28): the OPENER (not itself a combo step) opens the one follow-up
          // window; the combo FOLLOW-UP opens NOTHING — the string is capped at 2 hits (combo 1).
          // (a cut string opens the window after every cut but its last, the string its own length)
          const strung = cutString && (e.cutStep || 0) < cutString.length - 1;
          if (e.swingT >= 1 && (cutString ? strung : comboDepth > 0 && !wasCombo)) {
            e.comboT = (activeCfg && activeCfg.comboWindow) ?? r.comboWindow ?? 0.8;
          }
          if (cutString && !strung) e.cutQueued = false;
          // every swing's end (completed or cancelled — the arm was spent either way) arms the
          // melee cooldown; the combo click bypasses it to land inside the window. A naturally-
          // completed FOLLOW-UP arms the longer enforced `comboCooldown`; everything else the base.
          const cd = (e.swingT >= 1 && (cutString ? !strung : wasCombo)) ? comboCooldown : strikeCd;
          if (cd > 0) { e.strikeCdT = cd; e.strikeCdMax = cd; }   // strikeCdMax → the HUD ring drains over the right span
          e.swingT = null; e.swingCombo = false; e.cleaveStepDir = null;
        }
      }
      swinging = e.swingT != null;
    }
    // the combo follow-up window decays in real time while no swing runs (miss it and the next
    // swing is an ordinary opener again)
    if (e.swingT == null && e.comboT > 0) e.comboT = Math.max(0, e.comboT - dt);
    ctx.boosting = boosting; ctx.swinging = swinging;
  }, 10);
  E.registerPlatformManeuver('act', 'throw', (e, input, dt, world, ctx) => {
    const { space, activeCfg, charging, kneeling, dodging } = ctx;
    const boosting = ctx.boosting;
    let swinging = ctx.swinging;
    const r = e.rule;
    // strikeOn recomputed exactly as the strike hook derived it (the two blocks shared the local):
    const strikeOn = activeCfg ? activeCfg.strike === 'melee' || activeCfg.strike === true
      : r.strike === 'melee' || r.strike === true;
    // THROW (a `throw` slot — the hand-tossed grenade): the SAME fire edge that launches the lob
    // projectile (stepWeapon, after this rule) also plays a quick `swing_throw` arm clip. It rides the
    // swing playback (e.swingT/e.swingClip) but carries NO strikeParams, so stepMelee no-ops — it is a
    // pure animation. A slot is strike OR throw OR plain-ranged, so it shares the fire-edge tracker.
    const throwOn = !strikeOn && activeCfg && activeCfg.throw && e.weapon;
    if (throwOn) {
      const w = e.weapon;
      const fireEdge = !!input.fire && !e.strikePrev;
      e.strikePrev = !!input.fire;
      if (e.swingT == null && fireEdge && (e.grounded || space) && !boosting && !charging && !kneeling && !dodging
          && w.ammo > 0 && w.cooldownT <= 0 && !w.reloading) {
        e.swingT = 0; e.swingClip = 'swing_throw'; e.strikeParams = null;   // visual only — the round is stepWeapon's job
        breakGuards(e);   // throwing spends any protection (spawn shield / wake guard / dodge i-frames)
        e.swingCount = (e.swingCount || 0) + 1;
      } else if (e.swingT != null) {
        e.swingT += dt / (activeCfg.throwDur ?? 0.5);
        if (e.swingT >= 1 || boosting || (!space && !e.grounded)) e.swingT = null;
      }
      swinging = e.swingT != null;
    }
    ctx.swinging = swinging;
  }, 20);
  // the committed cleave step advances the body during the great-cleave's downswing.
  E.registerPlatformManeuver('dash', 'cleave-step', (e, input, dt, world, ctx) => {
    const swinging = ctx.swinging, r = e.rule, t = e.transform;
    // committed cleave step: advance the body forward by the step envelope — ramps in over the
    // step/downswing (commits by ~38% phase) then HOLDS (dprog 0), so the suit ENDS the swing
    // advanced (not a lunge-and-return). Incremental delta so world.colliders eject it like any
    // other horizontal write (the block below), and the ground snap keeps the plant on the floor.
    // a moveset's travel (stepMoveset): a step into the blow, eased over the wind-up, or a lunge carried through it;
    // the same incremental write, so colliders eject it and the ground keeps the plant
    // (it closes on a body ahead and stops at it, the two bodies' radii and a hand apart: a lunge never runs through
    // what it strikes)
    if (swinging && e.mvTravel) {
      // (an advance eased from `from` to `to`; a LUNGE its share by the blow, the rear foot's recovery the rest after it:
      // hero-swing-body.js travelAt, LUNGE { share 0.55, recover 0.3 }, the footwork law holding the two equal)
      const T = e.mvTravel, sw = e.swingT || 0, ez = (x) => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); }, f0 = T.from || 0;
      const rec = Math.min(0.92, T.to + 0.3);
      const prog = T.kind === 'lunge' ? (sw <= T.to ? T.m * 0.55 * ez((sw - f0) / (T.to - f0)) : T.m * 0.55 + T.m * 0.45 * ez((sw - T.to) / (rec - T.to))) : T.m * ez((sw - f0) / (T.to - f0));
      let dprog = prog - T.done;
      if (dprog > 0 && world && world.byId) {
        const R = r.collideRadius ?? 0.3;
        for (const id in world.byId) {
          const o = world.byId[id];
          if (o === e || o.downed || o.gone || !(o.body && o.body.hittable) || (e.team && o.team === e.team)) continue;
          const vx = o.transform.pos[0] - t.pos[0], vy = o.transform.pos[1] - t.pos[1], ahead = vx * T.dir[0] + vy * T.dir[1];
          const side = Math.abs(vx * T.dir[1] - vy * T.dir[0]), room = R + latR(o) + 0.1;
          if (ahead > 0 && side < room) dprog = Math.min(dprog, Math.max(0, ahead - room));
        }
      }
      if (dprog > 0) { t.pos[0] += T.dir[0] * dprog; t.pos[1] += T.dir[1] * dprog; }
      T.done = prog;
    }
    if (swinging && e.cleaveStepDir) {
      const prog = (r.cleaveStep || 0) * Math.min(1, (e.swingT || 0) / 0.38);
      const dprog = prog - (e.cleaveStepProg || 0);
      if (dprog > 0) { t.pos[0] += e.cleaveStepDir[0] * dprog; t.pos[1] += e.cleaveStepDir[1] * dprog; }
      e.cleaveStepProg = prog;
    }

  }, 40);

  // CLASH lock (2026-07-28) owns the body like a stagger — invincible blade-lock, then the shove;
  // the TACKLE-COUNTER CINEMATIC owns it the same way (the shove-down set piece).
  registerBodyOwner('clash', (e, input, dt, state) => stepClash(e, dt, state), 20);
  registerBodyOwner('cine', (e, input, dt, state) => stepTackleCine(e, dt, state), 30);

  Object.assign(E, { meleeSwingSpec, meleeContacts, beginClash, stepClash, stepMelee, stepTackle, beginTackleCounter, stepTackleCine, guardMeets });
}
