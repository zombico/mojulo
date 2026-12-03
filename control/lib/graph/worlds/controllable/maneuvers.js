/**
 * maneuvers.js — the body's committed MANEUVERS, Power verbs any rule may opt into: the ACROBATIC DODGE (double-tap
 * F, i-frame tumble, thruster overheat), the TACKLE (invincible shoulder-charge), LOADOUT weapon cycling (R / 1–N,
 * per-slot figures + switch ready-time), BOOST INERTIA, their committed dashes and locomotion claims — plus the
 * entity dressing that rides them (seat / liveries / loadout hoists). They ride the platform rule's maneuver seam;
 * the mind (mind.js) uses the loadout and the switch ready-time too. Lifted from the mobile-suit pack whole: every
 * hook is opt-in per rule, so a world that names none of them steps byte-identically.
 *
 * BUILDER CONTRACT (compose.js): import-free inside the function; the platform rule and combat precede this, the
 * mind follows it. Field ownership: the e.dodge-, e.tackle- and e.inertia- families (fTapWin, tacklePrev, tackleT,
 * tackleDir, inertiaT/inertiaDir/inertiaLocal/inertiaStep/inertiaPrev/inertiaCap), e.loadoutIdx/loadoutWeapons/
 * switched/readyT/readyMax, e.seat/liveries.
 */

export function buildManeuvers(E) {
  const { fwdXY, rightXY, TAU, beginDodge, initWeapon, registerPlatformManeuver, registerNormalize } = E;

  // armSwitchReady(e, r, sc) — SWITCH READY-TIME (2026-07-28): every weapon SWITCH (loadout cycle /
  // slot-select, ranged AND melee, player AND ai) makes the newly-drawn weapon un-act-able for
  // `switchReady` sec (default 1) — you can't rapid-fire by flicking between slots whose own
  // cooldowns have refreshed. Distinct from reload (which is per-magazine and gates on its own)
  // and from the per-slot fire cooldown: it is a floor imposed by the ACT of switching. Re-armed
  // in full on every switch (A→B→A costs a second each way). Ticks world-side in stepWorld.
  // A slot-level `switchReady` on the INCOMING config wins over the rule's (a grenade takes
  // longer to ready than a rifle) — absent, the rule default holds.
  function armSwitchReady(e, r, sc) {
    e.readyMax = (sc && Number.isFinite(sc.switchReady)) ? sc.switchReady : (r.switchReady ?? 1);
    e.readyT = e.readyMax;
  }

  registerPlatformManeuver('maneuver', 'dodge', (e, input, dt, world, ctx) => {
    const r = ctx.r, space = ctx.space, hasGauge = ctx.hasGauge;
    // ACROBATIC DODGE (opt-in `dodge:true` on the rule): a DOUBLE-TAP of F while
    // grounded, pushed toward a held WASD direction, fires an invincible tumble.
    // F is boost when HELD; a second press EDGE within `doubleTapWindow` after a
    // first is the dodge — so hold-F still boosts, tap-tap-F dodges. The held
    // direction at fire picks the shape + the tumble axis (W roll / S backflip /
    // A·D barrel-roll / none spin), matching the DODGE_POSES shelf. Time-driven
    // one-shot (phase 0→1 over `dodgeDur`): steering is committed (no re-aim),
    // the body dashes along the fired direction on a 0→1→0 speed envelope, and
    // the renderer reads `e.tumble` to spin the whole body a full turn about the
    // maneuver axis. i-frames = the whole duration (`e.invincible`). Losing
    // footing does NOT cancel — an air dodge finishes its arc.
    // `dodge:true` = the acrobatic set (roll/backflip/sideroll/spin by direction);
    // `dodge:'twirl'` = the BULKY read — every direction is a grounded vertical
    // TWIRL (both feet stay down, nothing tumbles), the dash still carried by the
    // held stick. Suits too heavy to leave the ground opt into twirl.
    const dodgeOn = r.dodge === true || r.dodge === 'twirl';
    if (dodgeOn) {
      const dodgeDur = r.dodgeDur ?? 0.55;
      const boostEdge = !!input.boost && !e.boostPrev;
      e.boostPrev = !!input.boost;
      // an acrobatic dodge OVERHEATS the thruster (the gauge mechanic): a roll is a hard vector
      // burn, so committing one DUMPS the whole gauge and latches the empty-lock — the overheat
      // cooldown, during which thrust is dead until it cools past `boostUnlockFrac`. Two modifiers
      // exempt the overheat: `dodgeOverheat:false` (a heat sink — the roll just spends
      // `dodgeBoostCost` and can chain) and `dodgeBoostCost:0` (free rolls, no gauge at all). A
      // dodge is REFUSED unless the thruster is LIVE — not already overheated, and holding at least
      // `dodgeBoostCost` charge (you cannot vector-roll on a dead thruster).
      const dodgeCost = r.dodgeBoostCost ?? 2;
      const dodgeOverheats = hasGauge && dodgeCost > 0 && (r.dodgeOverheat ?? true);
      // ALIGNED RECOVERY (rev3): on an overheat rule the roll is gated by the OVERHEAT itself —
      // `canDodge` below (cost + not locked) — so dodging stays USABLE through ordinary
      // partial-bar recovery. Only a drained, overheat-locked bar (a dodge dump, or thrusting
      // the gauge dry) kills boost AND dodge together, and that outage holds until the bar
      // recovers FULL (~7.5s — the overheat regen regime + full-bar unlock, below). The
      // wall-clock `dodgeCdT` gates only the gaugeless / heat-sink / free-roll shapes
      // (dodgeCooldown ?? 8; a world that wants the old free chaining sets dodgeCooldown: 0).
      const dodgeReady = dodgeOverheats || (e.dodgeCdT || 0) <= 0;
      const canDodge = !hasGauge || dodgeCost <= 0 || (e.boost >= dodgeCost && !e.boostLock);
      if (e.dodgeT == null) {
        // space: the dash starts in mid-float (no ground needed); hoverGrace: a boost-hovering
        // suit (or one whose cushion just vanished with the F release) keeps its ground read.
        if (boostEdge && (e.fTapWin ?? 0) > 0 && (e.grounded || space || (e.hoverGrace || 0) > 0) && canDodge && dodgeReady && e.tackleT == null) {
          beginDodge(e, input, r, ctx.moveH);   // second tap inside the window → commit the roll (clip + dir + gauge cost)
        } else if (boostEdge) {
          e.fTapWin = r.doubleTapWindow ?? 0.28;   // first tap — open the window
        }
        if ((e.fTapWin ?? 0) > 0) e.fTapWin = Math.max(0, e.fTapWin - dt);
      }
      if (e.dodgeT != null) {
        e.dodgeT += dt / dodgeDur;
        if (e.dodgeT >= 1) { e.dodgeT = null; e.tumble = null; e.invincible = false; e.dodgeDir = null; }
      }
      ctx.dodging = e.dodgeT != null;
    }

  }, 10);
  registerPlatformManeuver('maneuver', 'tackle', (e, input, dt, world, ctx) => {
    const r = ctx.r, space = ctx.space, hasGauge = ctx.hasGauge, f = ctx.f;
    // TACKLE (opt-in `r.tackle:true` on the rule; the SHIFT key → `input.tackle`): an INVINCIBLE
    // offensive DASH — a committed straight-ahead shoulder-charge (default 2s) that STAGGERS and
    // chips anything it rams (hit adjudication is stepTackle, run in stepWorld beside stepMelee).
    // It is a body-check, not a shot: it stays invincible for the whole dash and OWNS the body
    // (fire / weapon-switch / dodge / another tackle all refused mid-tackle). THRUSTER COST: it is
    // usable as long as the boost gauge holds ANY charge (a sliver, `e.boost > 0` — no full bar
    // needed, even a locked/recovering bar with a sliver qualifies); committing INSTANTLY DUMPS the
    // whole gauge and latches the overheat lock (like an acrobatic dodge), then the dash runs its
    // full fixed clock regardless. On a gaugeless suit (no `boostMax`) there is no cost and no gate.
    // Absent `r.tackle` → the whole block is skipped, byte-identical.
    const tackleOn = r.tackle === true;
    if (tackleOn) {
      const tackleDur = r.tackleDur ?? 2;
      const tackleEdge = !!input.tackle && !e.tacklePrev;
      e.tacklePrev = !!input.tackle;
      // START GATE: a sliver of thruster (any charge > 0 — the literal "usable as long as there's a
      // sliver"; gaugeless suits are always free), grounded (or floating in space), and not already
      // committed to a tackle / swing / dodge / reaction / charge.
      const hasSliver = !hasGauge || e.boost > 1e-6;
      const tackleBusy = e.tackleT != null || e.swingT != null || e.dodgeT != null || e.staggerT != null || e.jumpCharge >= 0;
      if (e.tackleT == null && tackleEdge && hasSliver && !tackleBusy && (e.grounded || space)) {
        e.tackleT = 0; e.tackleHits = {};
        e.tackleCount = (e.tackleCount || 0) + 1;   // edge for the audio channel (the charge WHOOMPH), like e.dodgeCount
        if (hasGauge) { e.boost = 0; e.boostLock = true; }   // instant full dump + overheat (the thruster cost)
        e.tackleDir = [f[0], f[1]];   // commit straight ahead — steering is locked for the maneuver, like the dodge
      }
      if (e.tackleT != null) {
        e.tackleT += dt / tackleDur;
        if (e.tackleT >= 1) { e.tackleT = null; e.tackleDir = null; e.invincible = false; }
      }
      ctx.tackling = e.tackleT != null;
    }

  }, 20);
  registerPlatformManeuver('equip', 'loadout', (e, input, dt, world, ctx) => {
    const r = ctx.r;
    // WEAPON CYCLING (opt-in `loadout` on the rule — mobile-suit weapon switching): the rule
    // carries an ordered list of weapon configs `{ figure, name?, weapon?, strike?, strikeDur? }`,
    // one ACTIVE at a time (the R5.6 doctrine made runtime: a config is ranged `weapon` OR melee
    // `strike`, never both). R (`input.cycle`) steps the list, 1–N (`input.slot`) direct-selects.
    // Switching swaps the rendered body (`e.body.figure` — each config points at its own baked
    // figure, active weapon in the fist + the other racked) and the fire route (`e.weapon` from
    // the per-slot pool, so ammo/reload state survives a switch; melee slots carry no weapon and
    // left mouse falls through to the strike below). Blocked ONLY mid-swing / mid-dodge — those
    // own the body; boost/air/kneel/charge all allow the swap (the arms are aim-locked anyway).
    const lo = Array.isArray(r.loadout) && r.loadout.length ? r.loadout : null;
    if (lo) {
      let want = null;
      // a slot not yet picked up (`held: false`, the cast's arm) is skipped by the cycle and deaf to its key
      const H = e.loadoutHeld;
      if (input.cycle) { want = ((e.loadoutIdx || 0) + 1) % lo.length; if (H) { let k = 0; while (!H[want] && k++ < lo.length) want = (want + 1) % lo.length; } }
      else if (input.slot >= 1 && input.slot <= lo.length && (!H || H[input.slot - 1])) want = input.slot - 1;
      e.switched = false;
      if (want != null && want !== (e.loadoutIdx || 0) && e.swingT == null && e.dodgeT == null && e.tackleT == null) {
        e.loadoutIdx = want;
        if (lo[want].figure) e.body.figure = lo[want].figure;
        e.weapon = e.loadoutWeapons ? e.loadoutWeapons[want] : null;
        e.switched = true;
        armSwitchReady(e, r, lo[want]);   // SWITCH READY-TIME (2026-07-28): a fresh weapon is not act-ready for ~1s (slot switchReady wins)
      }
    }
    ctx.activeCfg = lo ? lo[e.loadoutIdx || 0] : null;
  }, 10);
  registerPlatformManeuver('dash', 'dodge-dash', (e, input, dt, world, ctx) => {
    const r = ctx.r, t = ctx.t, speed = ctx.speed;
    // dodge dash: a committed burst along the fired direction (0→1→0 envelope,
    // world-space — steering is locked for the maneuver). Planar in both modes.
    if (ctx.dodging && e.dodgeDir) {
      const env = Math.sin(Math.min(1, e.dodgeT) * Math.PI);
      const dsp = (r.dodgeSpeed ?? speed * 2.6) * env * dt;
      t.pos[0] += e.dodgeDir[0] * dsp; t.pos[1] += e.dodgeDir[1] * dsp;
    }
  }, 10);
  registerPlatformManeuver('dash', 'tackle-dash', (e, input, dt, world, ctx) => {
    const r = ctx.r, t = ctx.t, boostSpeed = ctx.boostSpeed;
    // tackle dash: a committed CONSTANT-speed charge straight ahead (planar in both modes, like the
    // dodge dash) for the whole tackle clock — the offensive gap-closer. `tackleSpeed` defaults to
    // the boost speed (a fast lunge, not the slower dodge envelope).
    if (ctx.tackling && e.tackleDir) {
      const tsp = (r.tackleSpeed ?? boostSpeed) * dt;
      t.pos[0] += e.tackleDir[0] * tsp; t.pos[1] += e.tackleDir[1] * tsp;
    }
  }, 20);
  registerPlatformManeuver('dash', 'boost-inertia', (e, input, dt, world, ctx) => {
    const r = ctx.r, t = ctx.t;
    // BOOST INERTIA (opt-in `boostInertia` SECONDS on the rule; ground mode only — space already
    // coasts on real Newtonian momentum, and the operator prefers the void's own physics
    // undecorated): the ground dash is a kinematic position write, so
    // releasing F used to snap the suit to walk speed the very next frame. With inertia, the cut
    // thrust leaves the body SLIDING along the last boost vector — full boost speed decaying
    // linearly to zero over the window — so a dash ends in a skid, not a stop. Deterministic
    // (pure dt math), and the slide runs BEFORE the lateral-blocking pass, so walls still stop it.
    // CANCELS: a fresh boost swallows the slide; a melee swing KILLS it on the spot (the strike is
    // always planted — the arena doctrine); dodge/tackle/charge/kneel/stagger own the body and
    // clear it too. The R22 boost-cancel melee (`e.boostCut`) spawns NO slide at all — that
    // cancel's whole identity is plant-and-swing, and a slide would undo the grounding it paid
    // for. Absent `boostInertia` → early return, no fields touched, byte-identical.
    const dur = r.boostInertia > 0 && !ctx.space ? r.boostInertia : 0;
    if (dur <= 0) return;
    const wasBoosting = !!e.inertiaPrev;
    e.inertiaPrev = ctx.boosting;
    if (ctx.boosting) {
      // capture the LIVE thrust vector every boosting frame: on the release frame the held keys
      // already read as walk input, so the slide must launch from the LAST boosting frame's dash.
      let bf = input.forward, bs = ctx.sideIn;
      if (Math.abs(bf) + Math.abs(bs) < 1e-3) bf = 1;   // plain F = forward, like the engine
      const n = Math.hypot(bf, bs) || 1;
      const f = ctx.f, rt = ctx.rt;
      e.inertiaCap = { dir: [(f[0] * bf + rt[0] * bs) / n, (f[1] * bf + rt[1] * bs) / n], local: [bf / n, bs / n] };
      e.inertiaT = null; e.inertiaDir = null; e.inertiaLocal = null;   // fresh thrust swallows any slide
      return;
    }
    // the boost FALLING edge (F released, or the gauge sputtering empty) latches the slide —
    // unless a cancel owns the moment (boost-cancel melee plants; dodge/tackle carry themselves).
    if (wasBoosting && e.inertiaCap && !e.boostCut && !ctx.dodging && !ctx.tackling && !ctx.swinging) {
      e.inertiaT = 0; e.inertiaDir = e.inertiaCap.dir; e.inertiaLocal = e.inertiaCap.local;
    }
    if (e.inertiaT == null) return;
    if (ctx.swinging || ctx.dodging || ctx.tackling || ctx.charging || ctx.kneeling || e.staggerT != null) {
      e.inertiaT = null; e.inertiaDir = null; e.inertiaLocal = null;   // grounded — the swing (or maneuver) killed the skid
      return;
    }
    e.inertiaT += dt / dur;
    if (e.inertiaT >= 1) { e.inertiaT = null; e.inertiaDir = null; e.inertiaLocal = null; return; }
    const sp = (r.boostInertiaSpeed ?? ctx.boostSpeed) * (1 - e.inertiaT) * dt;
    t.pos[0] += e.inertiaDir[0] * sp; t.pos[1] += e.inertiaDir[1] * sp;
    e.inertiaStep = sp;   // world distance this frame — the claim below drives the gait phase on it
  }, 50);
  registerPlatformManeuver('claim', 'tackle', (e, input, dt, world, ctx) => {
    if (!ctx.tackling) return false;
    const r = ctx.r, boostSpeed = ctx.boostSpeed, strideLen = ctx.strideLen;
      // the tackle OWNS the body: it reads as a forward thrust CHARGE — reuse the 'boost' pose (the
      // suit leans into the dash with its thrusters lit) so no new clip needs baking, and it stays
      // INVINCIBLE for the whole dash (a body-check, not a spent-on-fire dodge). No tumble.
      e.locomotion = 'boost'; e.moving = true; e.invincible = true; e.tumble = null;
      e.gaitPhase = (e.gaitPhase || 0) + (r.tackleSpeed ?? boostSpeed) * dt / strideLen;
    return true;
  }, 10);
  registerPlatformManeuver('claim', 'dodge', (e, input, dt, world, ctx) => {
    if (!ctx.dodging) return false;
    const r = ctx.r, f = ctx.f, rt = ctx.rt;
      // the dodge OWNS the body: hold the static tuck/pike/spin shape while the
      // renderer tumbles the whole rig a full turn about the maneuver axis.
      // (its invincible frames a WINDOW, opt-in `dodgeIframes` [from, to) as shares of the roll, a feel card's
      // `dodge.window`: the roll's tail open to a blow; absent, invincible throughout)
      const W = r.dodgeIframes;
      e.locomotion = e.dodgeClip; e.moving = true; e.invincible = !e.dodgeSpent && (!W || (e.dodgeT >= W[0] && e.dodgeT < W[1])); e.gaitPhase = 0;
      const ang = Math.min(1, e.dodgeT) * (r.dodgeTurns ?? 1) * TAU;
      let ax;
      if (e.dodgeKind === 'fwd') ax = [-rt[0], -rt[1], 0];          // roll FORWARD (pitch over the front) about the lateral axis
      else if (e.dodgeKind === 'back') ax = [rt[0], rt[1], 0];      // flip BACKWARD (pitch over the back)
      else if (e.dodgeKind === 'side') ax = [f[0] * e.dodgeSign, f[1] * e.dodgeSign, 0];  // barrel-roll about forward
      else ax = [0, 0, 1];                                          // spin about vertical
      e.tumble = { axis: ax, angle: ang };
    return true;
  }, 20);
  // the TRANSPOSED boost pose — the suit leans AGAINST its momentum, thrusters vectored the other
  // way: slide left plays boost_right, slide forward plays boost_back (the counter-thrust braking
  // read). All four clips are already baked into every rig (the directional-boost set), so no suit
  // needs a rebake; pre-split bodies degrade through the renderer's boost_left/right → boost_side
  // → forward fallback like the dash does. `bf`/`bs` are the body-local slide direction.
  const brakeClip = (bf, bs) => (Math.abs(bs) > Math.abs(bf)
    ? (bs > 0 ? 'boost_left' : 'boost_right')
    : (bf < 0 ? 'boost' : 'boost_back'));
  registerPlatformManeuver('claim', 'boost-inertia', (e, input, dt, world, ctx) => {
    if (e.inertiaT == null) return false;
    // the skid owns the body for the slide window. The gait phase advances by the SKID
    // distance, so the pose tremor decays with the slide.
    e.locomotion = brakeClip(e.inertiaLocal[0], e.inertiaLocal[1]);
    e.gaitPhase = (e.gaitPhase || 0) + (e.inertiaStep || 0) / ctx.strideLen;
    e.moving = true;
    return true;
  }, 30);

  // entity dressing — the maneuvers' normalize extension (runs after combat-hit's hoists):
  registerNormalize((ent, raw) => {
    // arena M3: an optional SEAT tag ('player' | 'opponent') the game-params seam reads — a level
    // world authors its FULL roster and the launcher's picks despawn the unpicked opponent seats.
    ent.seat = typeof raw.seat === 'string' ? raw.seat : null;
    // paint-in-match LIVERIES (livery-ingame.plan.md): the setup pick swaps the piloted suit to the
    // chosen livery's baked figure. Preserve the authored list [{id,name,color,figure}] — __makeBody
    // pre-builds each figure as a hidden variant, __applyMatchParams swaps on the launcher pick.
    ent.liveries = Array.isArray(raw.liveries) ? raw.liveries.map((l) => ({ ...l })) : null;
    // LOADOUT init (weapon cycling): one weapon-state slot per config, pre-built so ammo/reload
    // persist across switches; slot 0 starts active (its figure wins over any body.figure typo).
    const lo = ent.rule && Array.isArray(ent.rule.loadout) && ent.rule.loadout.length ? ent.rule.loadout : null;
    if (lo) {
      ent.loadoutIdx = 0;
      ent.loadoutWeapons = lo.map((c) => initWeapon(c && c.weapon ? c.weapon : null));
      // PICKUPS (opt-in): a slot `held: false` is not carried until it is picked up (the cast's arm); the first held
      // slot starts in hand. Without one, every slot is carried and slot 0 starts, as before.
      let i0 = 0;
      if (lo.some((c) => c && c.held === false)) { ent.loadoutHeld = lo.map((c) => !(c && c.held === false)); i0 = Math.max(0, ent.loadoutHeld.indexOf(true)); ent.loadoutIdx = i0; }
      ent.weapon = ent.loadoutWeapons[i0];
      if (ent.body && lo[i0].figure) ent.body.figure = lo[i0].figure;
    }
  });

  Object.assign(E, { armSwitchReady });
}
