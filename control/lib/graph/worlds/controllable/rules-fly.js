/**
 * rules-fly.js — the `fly` rule: fixed-wing FLIGHT, same lessons as `drive`
 * (drivable-vehicles.plan.md; the second vehicle feel-model builder). A pure kinematic
 * energy-and-attitude controller, NOT an aerodynamics sim:
 *
 *   • THROTTLE (W / RT): thrust builds airspeed along the flight path; drag is quadratic; S / LT
 *     is the airbrake (a hard drag multiplier — and wheel brakes on the ground).
 *   • ENERGY EXCHANGE: gravity acts ALONG the path — climbing bleeds airspeed, diving buys it
 *     back (a·dt gains −g·sin(pitch) while airborne). This one term is most of what makes a
 *     plane feel like a plane.
 *   • BANK-TO-TURN (A/D): the stick rolls the plane (`bankRate`, capped `bankMax`, self-leveling
 *     when released); heading follows the COORDINATED turn: headingRate = (g / v) · tan(bank).
 *     D banks right and the nose comes right, matching the tank convention everywhere else.
 *   • PITCH (mouse Y, or Space/Shift trim): direct attitude, clamped ±pitchMax. The climb rate
 *     IS v·sin(pitch) — no magic lift number to tune.
 *   • STALL: below `stallSpeed` the elevator loses authority — the nose DROPS (`stallDrop`) and
 *     the plane sinks (`sinkRate` scaled by the speed deficit) until airspeed returns. Surfaced
 *     as the `stalled` fact (+ edge) for warning effects.
 *   • RUNWAY: on the ground below `takeoffSpeed` it TAXIS — nosewheel steer scaled by rolling
 *     speed, wings level, nose down. At rotation speed the pitch input takes and the climb-out
 *     leaves the ground; touching down (any sink, v1 — no crash model) clamps to the surface and
 *     hands you the wheel brakes. `takeoff` / `touchdown` edges fire once each.
 *
 * Rule params (tuned defaults, real-ish units like drive — kg / N / m/s):
 * { mass, thrust?, drag?, brakeDrag?, wheelBrake?, stallSpeed?, takeoffSpeed?, maxSpeed?,
 *   bankMax?, bankRate?, levelRate?, pitchMax?, pitchRate?, lookSens?, taxiTurn?, stallDrop?,
 *   sinkRate?, propRate?, eye?, engine?, lever?, leverRate?, gravity?, lift?, turnRate?, assist?, space?, boost?, roll? }
 *
 * The flight dials (skyscape: one flight model under every flight game). Each is absent by default and every number
 * above is then as it was:
 *   • engine: false — a glider: no thrust at all; W / S do nothing in the air (S still brakes on the ground).
 *   • lever: true — the throttle is a LEVER that W / S move (`leverRate`/s) and that holds where it is left, the way a
 *     cockpit's does; S at idle on the ground is the wheel brakes. `leverStart` sets it before it is first moved (a
 *     craft that starts flying, at the setting that holds its speed). Absent, W is the throttle while held.
 *   • gravity: false — space: no energy exchange along the path, no stall (lift only matters against weight), no
 *     ground to roll on.
 *   • lift: false — the craft is held up by nothing: no stall (speed does not keep it up, nothing to lose), and it
 *     turns at `turnRate` rad/s at full bank instead of by the coordinated-turn law (there is no lift to bank).
 *   • boost: { thrust?, time?, recharge? } — input.boost held multiplies thrust (2×) while a charge of `time` s (3)
 *     lasts, refilled at `recharge` s per s (0.5) when let go: facts `boosting`, `boostE`.
 *   • roll: { time?, side?, cooldown? } — a barrel roll: a strafe press (Q / E) turns the craft a full roll over
 *     `time` s (0.7), carrying it `side` m (30) that way, untouchable while it rolls (`invincible`); `cooldown` s
 *     (1.5) between. Facts `rolling`, `tilt.roll` with the spin.
 *   • space: true — a craft in space still meets what it flies into (a station's surface, a trench's walls): its
 *     ground is read without gravity, and a touchdown there is the page's to judge (a crash).
 *   • launchSpeed — the airspeed it starts at (m/s): a craft set down in the air already flying, as a glider is.
 *   • assist: 'arcade' | 'sim' — how much the craft flies itself. 'arcade' never stalls: slow, the nose will not
 *     come up and eases down until the speed is back, and the wings level twice as fast. 'sim' leaves the bank where it
 *     is put (no self-levelling). Absent, between the two, as it was.
 *   • bound: { hx, hy, cx?, cy?, warn?, hz?, cz? } — the map's reach (skyscape/map.js): outside it the `outOfBounds`
 *     fact is up, and after `warn` s (5) the stick is taken and the craft is turned back toward the centre, wings and
 *     nose levelling, until it is inside again. `hz` (space: skyscape/space.js) bounds it above and below `cz` too, and
 *     the nose is then turned toward the centre's height rather than levelled.
 *
 * AFFORDANCE FACTS (the D5 doctrine): locomotion 'fly'|'taxi', airspeed, throttle, bank,
 * climbRate, stalled (+stallStart), airborne, agl (over the ground under it), takeoff/touchdown edges, gaitPhase as the prop
 * driver, and `tilt` { pitch, roll } — the renderer's mesh sync reads it to attitude the body.
 *
 * Pure + deterministic; reads the input snapshot + world.ground, writes only its entity.
 * BUILDER CONTRACT (compose.js): import-free inside the function.
 */

export function buildRulesFly(E) {
  const { fwd3, clamp, TAU, RULES } = E;

  const G = 9.81;

  // Opt-in horizontal air mass. dir points downwind (flightSky convention).
  // The same clock drives the pilot's sample, scenery and integrated ground displacement.
  function airAt(air, t) {
    const gust = air.gust || 0;
    t += air.start || 0;
    const k = Math.max(0, air.speed + gust * (0.65 * Math.sin(t * 0.87) + 0.35 * Math.sin(t * 1.61)));
    return [air.dir[0] * k, air.dir[1] * k];
  }
  E.airAt = airAt;

  function fly(e, input, dt, world) {
    const r = e.rule;
    const t = e.transform;
    const mass = r.mass > 0 ? r.mass : 1200;
    const maxThrust = r.engine === false ? 0 : r.thrust > 0 ? r.thrust : mass * 6;     // N — thrust/weight ≈ 0.6, sporty prop
    const grav = r.gravity !== false, lifts = r.lift !== false;
    const dragK = r.drag ?? 0.6;
    const vStall = r.stallSpeed > 0 ? r.stallSpeed : 18;
    const vTakeoff = r.takeoffSpeed > 0 ? r.takeoffSpeed : Math.round(vStall * 1.25);
    const vMax = r.maxSpeed > 0 ? r.maxSpeed : 80;
    const bankMax = r.bankMax ?? 1.0, bankRate = r.bankRate ?? 1.8, levelRate = r.levelRate ?? 0.9;
    const pitchMax = r.pitchMax ?? 0.6, pitchRate = r.pitchRate ?? 1.1, lookSens = r.lookSens ?? 0.0025;
    const eye = r.eye ?? 0;
    let v = e.airspeed ?? (r.launchSpeed || 0);              // launchSpeed: a craft that starts flying (a glider aloft)

    let throttle = clamp(input.forward, 0, 1);
    let brakeIn = clamp(-input.forward, 0, 1);
    if (r.lever) {
      // the lever: W / S move it and it stays; S held at idle is the brakes (on the ground, the wheels)
      const was = e.lever ?? (r.leverStart || 0);   // leverStart: where the lever sits before it is first moved
      e.lever = clamp(was + input.forward * (r.leverRate ?? 0.6) * dt, 0, 1);
      throttle = e.lever;
      brakeIn = was <= 0 && input.forward < 0 ? clamp(-input.forward, 0, 1) : 0;
    }

    // ground read from body height (the rising-terrain-safe cast the ai/drive use)
    const gz = (grav || r.space) && world && world.ground ? world.ground([t.pos[0], t.pos[1], (t.pos[2] - eye) + (r.collideHeight ?? 3)]) : null;
    const onGround = gz != null && t.pos[2] - eye <= gz + 0.05;
    const wasAirborne = !!e.airborne;

    // ── airspeed: thrust − drag − brakes − gravity-along-path ──
    // ── the boost (opt-in `boost`: { thrust?, time?, recharge? }): input.boost held pushes thrust by `thrust` (2×) while
    // its charge lasts (`time` s), which refills at `recharge` s per s when let go ──
    let boostMul = 1;
    if (r.boost) {
      const B = r.boost, full = B.time ?? 3;
      if (e.boostE == null) e.boostE = full;
      e.boosting = !!input.boost && e.boostE > 0 && maxThrust > 0;
      if (e.boosting) { boostMul = B.thrust ?? 2; e.boostE = Math.max(0, e.boostE - dt); }
      else e.boostE = Math.min(full, e.boostE + (B.recharge ?? 0.5) * dt);
    }
    let force = maxThrust * throttle * boostMul - dragK * v * v;
    if (brakeIn > 0) force -= ((r.brakeDrag ?? dragK * 5) * v * v + (onGround ? (r.wheelBrake ?? mass * G * 0.5) : 0)) * brakeIn;
    let a = force / mass;
    if (!onGround && grav) a -= G * Math.sin(t.pitch || 0);   // the energy exchange: climb bleeds, dive buys back
    v = clamp(v + a * dt, 0, vMax);
    if (onGround && throttle === 0 && brakeIn === 0 && v < 0.4) v = 0;   // parked stays parked

    // ── the bound: warned outside the reach, then turned back toward its centre ──
    let bankIn = clamp(input.turn, -1, 1);                    // D = +1 = bank right
    let liftIn = input.lift || 0;
    if (r.bound) {
      const B = r.bound, cx = B.cx || 0, cy = B.cy || 0, cz = B.cz || 0;
      const out = Math.abs(t.pos[0] - cx) > B.hx || Math.abs(t.pos[1] - cy) > B.hy || (B.hz > 0 && Math.abs(t.pos[2] - cz) > B.hz);
      e.boundT = out ? (e.boundT || 0) + dt : 0;
      e.outOfBounds = out;
      if (out && e.boundT > (B.warn ?? 5)) {
        let d = Math.atan2(cy - t.pos[1], cx - t.pos[0]) - t.heading;
        d = ((d % TAU) + TAU + Math.PI) % TAU - Math.PI;       // the turn back, the short way round
        bankIn = clamp(-2 * d, -1, 1);                          // heading grows with a left bank (−)
        const toward = B.hz > 0 ? clamp(Math.atan2(cz - t.pos[2], Math.hypot(cx - t.pos[0], cy - t.pos[1])), -pitchMax, pitchMax) : 0;
        liftIn = clamp(3 * (toward - (t.pitch || 0)), -1, 1);   // and the nose comes level (or, bounded above and below, toward the centre)
      }
    }
    // ── the assist: slow, an arcade craft's nose will not come up (it is eased down below, and it never stalls) ──
    const assist = r.assist === 'arcade' || r.assist === 'sim' ? r.assist : null;
    const guarded = assist === 'arcade' && !onGround && lifts && grav && v < vStall * 1.2;
    if (guarded && liftIn > 0) liftIn = 0;
    // ── attitude ──
    let stalled = false;
    if (onGround && v < vTakeoff) {
      // TAXI: nosewheel steer (authority grows with rolling speed), wings level, nose down.
      t.heading = (t.heading - bankIn * (r.taxiTurn ?? 1.1) * Math.min(1, v / vTakeoff) * dt) % TAU;
      e.bank = (e.bank || 0) - clamp(e.bank || 0, -levelRate * 2 * dt, levelRate * 2 * dt);
      t.pitch = (t.pitch || 0) - clamp(t.pitch || 0, -pitchRate * dt, pitchRate * dt);
    } else {
      e.bank = clamp((e.bank || 0) + bankIn * bankRate * dt, -bankMax, bankMax);
      if (bankIn === 0 && assist !== 'sim') { const lr = levelRate * (assist === 'arcade' ? 2 : 1); e.bank -= clamp(e.bank, -lr * dt, lr * dt); }   // self-leveling
      t.heading = (t.heading - (lifts ? (G / Math.max(v, vStall)) * Math.tan(e.bank) : (r.turnRate ?? 1.2) * e.bank / bankMax) * dt) % TAU;   // coordinated: bank right → turn right
      t.pitch = clamp((t.pitch || 0) + (e.boundT > ((r.bound && r.bound.warn) ?? 5) ? 0 : input.lookDY * lookSens) + liftIn * pitchRate * dt, -pitchMax, pitchMax);
      if (guarded && t.pitch > -0.05) t.pitch -= Math.min(0.5 * pitchRate * dt, t.pitch + 0.05);   // the arcade nose, down for speed
      // STALL: the elevator loses the nose below stall speed — it drops until airspeed returns.
      if (!onGround && lifts && grav && v < vStall && assist !== 'arcade') {   // lift only matters against weight
        stalled = true;
        t.pitch = Math.max(-pitchMax, t.pitch - (r.stallDrop ?? 0.8) * dt);
      }
    }

    // ── integrate the flight path. The path pitch is 0 while ROLLING below rotation speed; at
    // vTakeoff the held pitch takes and the climb-out lifts off the runway (the rotation).
    const pathPitch = onGround && v < vTakeoff ? 0 : (t.pitch || 0);
    // A rudder pulse turns the nose first. The air-relative path catches up as slip decays.
    // The kinematic model omits yaw inertia, tyre forces and vertical wind.
    const air = grav && lifts && r.air;
    if (air) {
      const clock = e.airTime || 0, wind = airAt(air, clock);
      e.airTime = clock + dt;
      const yaw = onGround ? 0 : 0.42 * clamp(input.rudder || 0, -1, 1) * dt;
      t.heading -= yaw;
      e.slip = onGround ? 0 : clamp(((e.slip || 0) + yaw) * Math.exp(-dt / 1.6), -0.3, 0.3);
      e.wind = onGround ? [0, 0] : wind;
    }
    const dir = fwd3(air ? t.heading + e.slip : t.heading, pathPitch);
    t.pos[0] += dir[0] * v * dt;
    t.pos[1] += dir[1] * v * dt;
    if (air) {
      t.pos[0] += e.wind[0] * dt;
      t.pos[1] += e.wind[1] * dt;
      e.groundVelocity = [dir[0] * v + e.wind[0], dir[1] * v + e.wind[1]];
    }
    let vz = onGround && pathPitch <= 0 ? 0 : dir[2] * v;     // a grounded nose-down path stays rolling
    if (!onGround && stalled && grav) vz -= (r.sinkRate ?? 6) * (1 - v / vStall);   // the mush: sink by the deficit
    t.pos[2] += vz * dt;

    // ── ground contact: clamp + the takeoff / touchdown edges (0.1 hysteresis) ──
    let airborne;
    if (gz != null) {
      const surf = gz + eye;
      // the clamp threshold MATCHES the onGround read (0.05) — a descent ending inside the band
      // must land, not freeze with grounded physics and airborne flags.
      if (t.pos[2] <= surf + 0.05) { t.pos[2] = surf; airborne = false; }
      else airborne = t.pos[2] > surf + 0.1 ? true : wasAirborne;
    } else airborne = true;                                   // over a void: flying whether you like it or not
    e.takeoff = airborne && !wasAirborne ? true : false;
    e.touchdown = !airborne && wasAirborne ? true : false;
    e.airborne = airborne;
    e.agl = gz != null ? t.pos[2] - gz : null;                 // over the ground under it (the HUD's AGL; a gauge's `agl`)

    // ── the affordance facts ──
    e.airspeed = v;
    e.throttle = throttle;
    e.climbRate = airborne ? vz : 0;
    e.stallStart = stalled && !e.stalled ? true : false;
    e.stalled = stalled;
    // ── the barrel roll (opt-in `roll`: { time?, side?, cooldown? }): a strafe press (Q / E) rolls the craft a full turn
    // over `time` s, carrying it `side` m that way, and it takes no hits while it rolls ──
    let spin = 0;
    if (r.roll && airborne) {
      const R = r.roll, T = R.time ?? 0.7, sIn = Math.sign(input.strafe || 0);
      if (e.rollCd > 0) e.rollCd = Math.max(0, e.rollCd - dt);
      if (!(e.rollT > 0) && sIn && !e.strafePrev && !(e.rollCd > 0)) { e.rollT = T; e.rollDir = sIn; e.rollCd = R.cooldown ?? 1.5; }
      if (e.rollT > 0) {
        const step = Math.min(dt, e.rollT), side = (R.side ?? 30) / T;
        t.pos[0] += Math.sin(t.heading) * e.rollDir * side * step; t.pos[1] -= Math.cos(t.heading) * e.rollDir * side * step;
        e.rollT -= step;
        spin = e.rollDir * 2 * Math.PI * (1 - Math.max(0, e.rollT) / T);
      }
      e.rolling = e.rollT > 0; e.invincible = e.rolling;
      e.strafePrev = !!sIn;
    }
    e.tilt = { pitch: airborne ? (t.pitch || 0) : 0, roll: (e.bank || 0) + spin };   // the mesh sync attitudes the body
    e.locomotion = airborne ? 'fly' : 'taxi';
    e.gaitPhase = (e.gaitPhase || 0) + (0.2 + throttle) * (r.propRate ?? 3) * dt;   // the prop driver
    e.moving = v > 1e-3;
  }

  Object.assign(RULES, { fly });
}
