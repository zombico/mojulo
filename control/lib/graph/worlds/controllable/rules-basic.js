/**
 * rules-basic.js — the basic RULE shelf (controllable-split.plan.md, S1): glide, walk, follow,
 * clock, mover. Each mutates entity.transform from (entity, input, dt, world) and registers into
 * the shared E.RULES registry (created by core.js). The combat-woven rules — platform and ai —
 * stay in all.js until the S4 maneuver seam.
 *
 * BUILDER CONTRACT (compose.js): import-free inside the function; core helpers destructured from
 * E at build time (core is builder #1). Field ownership: these rules write e.transform, e.vel,
 * e.gaitPhase, e.locomotion, e.moving; follow additionally e.lookAt/e.flipMix; mover e._mt.
 */

export function buildRulesBasic(E) {
  const { add, sub, scl, clamp, smooth, fwdXY, rightXY, fwd3, laneNear, TAU, HALF_PI, RULES } = E;

  // ── the RULE shelf: each mutates entity.transform from (entity, input, dt, world) ──

  // glide — free flight with momentum, NO gravity. Look (mouse) steers heading+pitch; W/S/strafe/lift
  // accelerate along the look basis; velocity damps toward rest. The spectator/drone rule.
  function glide(e, input, dt) {
    const r = e.rule;
    const lookSens = r.lookSens ?? 0.0025, accel = r.accel ?? 24, damping = r.damping ?? 4, maxSpeed = r.maxSpeed ?? 18;
    const t = e.transform;
    t.heading = (t.heading + input.lookDX * lookSens) % TAU;
    t.pitch = clamp((t.pitch || 0) + input.lookDY * lookSens, -HALF_PI + 0.05, HALF_PI - 0.05);
    const f = fwd3(t.heading, t.pitch), rt = rightXY(t.heading);
    let a = [0, 0, 0];
    a = add(a, scl(f, input.forward * accel));
    // strafe = E/Q (strafe axis) OR A/D (turn axis): the drone is MOUSE-steered, so the tank-turn axis
    // has no other job here — folding it in makes the spectator camera fly on true WASD (A/D strafe).
    a = add(a, scl(rt, (input.strafe + input.turn) * accel));
    a = add(a, scl([0, 0, 1], input.lift * accel));
    let v = add(scl(e.vel, 1 - smooth(damping, dt)), scl(a, dt));   // momentum + damping
    const sp = Math.hypot(v[0], v[1], v[2]);
    if (sp > maxSpeed) v = scl(v, maxSpeed / sp);
    e.vel = v;
    t.pos = add(t.pos, scl(v, dt));
  }

  // walk — ground-locked. `turn:'tank'` (default): A/D rotate heading, W/S move along facing. The
  // figure / FPS rule. Advances a gait phase by signed ground distance so a figure-frames body picks
  // its frame; z is left to the ground hook (flat otherwise). Strafe optional.
  function walk(e, input, dt, world) {
    const r = e.rule;
    const speed = r.speed ?? 6, turn = r.turn ?? 2.2, stride = r.stride ?? 2.4, strafe = r.strafe ?? 0;
    const t = e.transform;
    if ((r.turnMode ?? 'tank') === 'tank') t.heading = (t.heading - input.turn * turn * dt) % TAU;   // A=left, D=right (heading+ is a LEFT turn)
    else {
      t.heading = (t.heading + input.lookDX * (r.lookSens ?? 0.0025)) % TAU;
      // `keyTurn`: a mouse-look walker that still turns on A/D and the arrows (a building level: the mouse looks
      // once captured, the keys turn without it, and the audit steers it by turning). Absent ⇒ unchanged.
      if (r.keyTurn) t.heading = (t.heading - input.turn * turn * dt) % TAU;
    }
    // `lookPitch` (look mode, opt-in): the mouse's Y pitches the walker too, for an `eye` camera to look up and down.
    // Pitch steers only the view; the walk stays on the ground plane.
    if (r.lookPitch && (r.turnMode ?? 'tank') !== 'tank') t.pitch = clamp((t.pitch || 0) + input.lookDY * (r.lookSens ?? 0.0025), -HALF_PI + 0.05, HALF_PI - 0.05);
    const f = fwdXY(t.heading), rt = rightXY(t.heading);
    const moveF = input.forward * speed * dt;
    const moveS = input.strafe * strafe * speed * dt;
    t.pos = add(t.pos, add(scl(f, moveF), scl(rt, moveS)));
    // `collideRadius`: the walker stops at the world's colliders and slides along them (a level's walls), its body
    // `collideHeight` tall from its feet, stepping onto anything `step` high. Absent ⇒ it walks through, as before.
    if (r.collideRadius > 0 && world && world.colliders) E.resolveBlocking(t.pos, t.pos[2] - (r.eye ?? 0), r.collideHeight ?? (r.eye ?? 1.7), r.collideRadius, world.colliders, r.step ?? 0.35);
    // `probe`: the ground is looked for from that high over the feet, not from the eye: a stair's treads are stepped
    // up, a bench, a shelf or the floor of the storey above are not stood on. Absent ⇒ from the eye, as before.
    const ground = world && world.ground ? world.ground(r.probe > 0 ? [t.pos[0], t.pos[1], t.pos[2] - (r.eye ?? 0) + r.probe] : t.pos) : null;   // renderer hook (raycast)
    if (ground != null) t.pos[2] = ground + (r.eye ?? 0);
    const dist = Math.hypot(moveF, moveS);
    e.gaitPhase = ((e.gaitPhase || 0) + (moveF < 0 ? -dist : dist) / stride);
    e.moving = Math.abs(input.forward) + Math.abs(input.strafe) > 1e-3;
  }

  // follow — a chase/over-the-shoulder camera. Eases toward a pose behind+above its target and looks
  // slightly ahead of it. offset 0 + height 0 → rides inside the target (FPV). Not input-driven; it
  // is slaved to the entity you control (control flows input → target → camera).
  // `reverse:true` mirrors the chase pose to the FRONT of the target (looking slightly behind it) —
  // the detail view: WASD keeps driving the target exactly as before, you just watch it face-on.
  // The flag is live-flippable (the world HUD toggles it); the flip eases as an ORBIT about the
  // target (flipMix 0→1 rotates the whole chase basis by π at `flipRate`/sec) so the camera swings
  // around the unit instead of lerping straight through it.
  // VERTICAL AIM: the camera pitches WITH the target's look pitch (set by mouse Y in the platform
  // rule), so looking up/down frames higher/lower things and screen-center tracks the shot line.
  // `pitchFollow` (0..1, default 1) scales it; 0 keeps the old flat chase. At pitch 0 the framing is
  // byte-identical to before — the offset just rotates in the heading-vertical plane about the target.
  function follow(e, input, dt, world) {
    const r = e.rule;
    const tgt = world.byId[r.target];
    if (!tgt) return;
    // TARGET LOCK tracking (lock.js, opt-in `lockTrack: true | { mix, dist, rate }`): while the
    // followed pilot holds a lock, `lockMix` eases 0→1 at `rate`/s; the chase distance scales by
    // `1 + (dist − 1)·lockMix` (pull back, default ×1.2) and the look point blends `mix·lockMix`
    // (default 0.5) toward the target, so the frame holds both. Off (or unlocked) ⇒ lockMix 0 and
    // every number below is the plain chase — worlds without lockTrack never touch this branch.
    let lkTgt = null, lkMix = 0;
    if (r.lockTrack) {
      const lk = world.lock, lo = r.lockTrack === true ? {} : r.lockTrack;
      const on = lk && lk.target && lk.pilot === r.target && world.byId[lk.target] ? world.byId[lk.target] : null;
      if (e.lockMix == null) e.lockMix = 0;
      e.lockMix += ((on ? 1 : 0) - e.lockMix) * smooth(lo.rate ?? 4, dt);
      if (on) e.lockTgt = on.id;
      lkTgt = e.lockMix > 1e-3 ? world.byId[e.lockTgt] : null;
      lkMix = lkTgt ? e.lockMix : 0;
      e._lkLook = lo.mix ?? 0.5; e._lkDist = lo.dist ?? 1.2;
    }
    // A TALL ROOM (opt-in `tall: { rooms: [[x0, y0, x1, y1, h]], from?, span?, back?, rise?, look?, rate? }`, a building's
    // rooms over `from` metres, worlds/world-scene.js): standing in one, the chase eases back (× 1 + `back`) and up (+
    // `rise` m) and its look lifts (+ `look` m), by how far the ceiling stands over `from` across `span` metres, so the
    // height is seen; never over the ceiling, and never back past `fit` of the room's narrower side (a tall court too
    // small to stand back in is looked up in from where the chase stands, its height kept, as a wall's doorway stands over
    // a chase with its back to it). Out of them, or absent, the chase as it was.
    let tlMix = 0, tlCeil = Infinity, tlFit = Infinity;
    if (r.tall && Array.isArray(r.tall.rooms)) {
      const T = r.tall, q = tgt.transform.pos;
      let hh = 0;
      for (const b of T.rooms) if (q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3]) { hh = b[4]; tlFit = (T.fit ?? 0.5) * Math.min(b[2] - b[0], b[3] - b[1]); break; }
      const from = T.from ?? 7, want = hh > from ? Math.min(1, (hh - from) / (T.span ?? 9)) : 0;
      if (e.tallMix == null) e.tallMix = want;
      e.tallMix += (want - e.tallMix) * smooth(T.rate ?? 1.5, dt);
      tlMix = e.tallMix; if (hh) tlCeil = hh - 1;
    }
    const tl = (k, d) => (tlMix && r.tall ? (r.tall[k] ?? d) * tlMix : 0);
    // An eased road chase follows translation separately from heading.
    // Otherwise reversing pulls the camera into the boot and accelerating
    // stretches the gap by speed / lerp. Ease the extra road view instead.
    const road = r.lookEase && tgt.rule?.type === 'drive' && !r.steer && !r.face && !lkMix;
    const fresh = road && e.roadId !== r.target;
    if (road) {
      const pos = tgt.transform.pos;
      if (fresh) { e.roadId = r.target; e.roadPace = 0; e.lookHd = null; }
      else {
        e.transform.pos[0] += pos[0] - e.roadX;
        e.transform.pos[1] += pos[1] - e.roadY;
      }
      e.roadX = pos[0]; e.roadY = pos[1];
      e.roadPace += (Math.min(1, Math.max(0, (tgt.speed || 0) / 28)) - e.roadPace) * smooth(3, dt);
    } else if (e.roadId != null) e.roadId = null;
    const pace = road ? e.roadPace : 0;
    const dist0 = ((r.dist ?? 6) + 1.5 * pace) * (lkMix ? 1 + (e._lkDist - 1) * lkMix : 1), dist = tlMix ? Math.max(dist0, Math.min(dist0 * (1 + tl('back', 0.55)), tlFit)) : dist0, tlBack = tlMix ? Math.min(1, (dist - dist0) / Math.max(1e-6, dist0 * tl('back', 0.55))) : 0, height = (r.height ?? 3) + 0.55 * pace + tl('rise', 2.6) * tlBack, shoulder = r.shoulder ?? 0, lead = (r.lead ?? 4) + 2 * pace, lookH = (r.lookH ?? 1.5) + tl('look', 1.4), lerp = r.lerp ?? 8;
    const wantFlip = r.reverse ? 1 : 0;
    if (e.flipMix == null) e.flipMix = wantFlip;   // start settled (no swing on load)
    e.flipMix += (wantFlip - e.flipMix) * smooth(r.flipRate ?? 3, dt);
    // A STEERED CHASE (opt-in `steer`, a 3D platformer's: the hero moves by it, rules-platform.js `move: 'camera'`): the
    // camera keeps its OWN yaw (`e.camYaw`, published to the world as `cameraYaw`) instead of the hero's heading.
    //   trail  it follows by itself: the yaw eases toward the way the hero runs while it runs (`trailRate`), and holds
    //          while it stands, while it turns fast (past `trailSteady` rad/s) or runs back at the camera (past `trailHold`
    //          radians off), so the view never spins
    //   orbit  the player turns it: the look (a drag, the right stick) turns the yaw and tilts the pitch
    // Both hold a VERTICAL DEADZONE: the height followed is the ground's under a hero that jumps, eased on landing or once
    // the hero leaves the band (`band`: [below, above] metres), so a jump does not bob the view. Absent → the chase
    // behind the heading, as before.
    const steer = r.steer === 'trail' || r.steer === 'orbit' ? r.steer : null;
    let h, pSteer = 0;
    if (steer) {
      if (e.camYaw == null) e.camYaw = tgt.transform.heading;
      const wrapA = (a) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      if (steer === 'orbit' && r.tactical) {
        // Use the same yaw for movement and the drawn view. Capture the heading
        // once on recenter so moving the stick cannot steer the camera in circles.
        const a = r.tactical, dx = input.lookDX || 0, dy = input.lookDY || 0;
        const moving = Math.hypot(input.forward || 0, (input.strafe || 0) + (input.turn || 0)) > 0.15;
        const climbing = !!(tgt.fr || tgt.ledge || tgt.locomotion === 'mantle');
        const delta = wrapA(tgt.transform.heading - e.camYaw);
        if (input.recenter && !e.centerHeld) {
          e.center = { yaw: e.camYaw, pitch: e.camPitch || 0, delta, t: 0 };
          e.quiet = 0; e.assist = null; e.runTime = 0;
        }
        e.centerHeld = !!input.recenter;
        if (dx || dy) {
          e.center = null; e.quiet = 0; e.assist = null; e.runTime = 0;
          e.camYaw = wrapA(e.camYaw + dx*a.sensitivity);
          e.camPitch = Math.max(-0.46, Math.min(0.68, (e.camPitch || 0) + dy*a.vertical));
        } else if (e.center) {
          const m = e.center, u = m.t = Math.min(1, m.t + dt/0.35), w = u*u*(3-2*u);
          e.camYaw = wrapA(m.yaw + m.delta*w); e.camPitch = m.pitch*(1-w);
          if (u === 1) e.center = null;
        } else {
          e.quiet = (e.quiet || 0) + dt;
          // After a sustained diagonal run, help the player settle behind the
          // actor on release. Never rotate during strafing, backing up or climbing.
          if (moving) {
            e.runTime = (e.runTime || 0) + dt; e.assist = null;
          } else {
            if (e.runTime > 0.35 && e.quiet >= a.delay && Math.abs(delta) < 1.75 && !climbing)
              e.assist = tgt.transform.heading;
            e.runTime = 0;
            if (e.assist != null && !climbing && e.quiet >= a.delay)
              e.camYaw = wrapA(e.camYaw + wrapA(e.assist-e.camYaw)*smooth(3, dt));
          }
        }
        const crouch = tgt.crouched ? 0.34 : 0;
        const z = tgt.transform.pos[2] + 1.04 - crouch;
        e.focusZ = e.focusZ == null ? z : e.focusZ + (z-e.focusZ)*smooth(climbing ? 12 : 8, dt);
        e.traverse = (e.traverse || 0) + ((climbing ? 1 : 0)-(e.traverse || 0))*smooth(5, dt);
        const angle = a.elevation - (e.camPitch || 0) + 0.13*e.traverse;
        const range = a.distance + 0.65*e.traverse;
        const q = tgt.transform.pos, f = fwdXY(e.camYaw);
        e.pivot = [q[0], q[1], e.focusZ];
        e.transform.pos = [q[0]-range*f[0]*Math.cos(angle), q[1]-range*f[1]*Math.cos(angle), e.focusZ+range*Math.sin(angle)];
        e.lookAt = [q[0]+0.38*f[0], q[1]+0.38*f[1], e.focusZ];
        e.boomAngle = angle; e.boomLength = range;
        return;
      }
      if (steer === 'orbit') {
        const sens = r.lookSens ?? 0.0035;
        e.camYaw = wrapA(e.camYaw + (input.lookDX || 0) * sens);
        e.camPitch = Math.max(-0.45, Math.min(0.7, (e.camPitch || 0) + (input.lookDY || 0) * sens));
        // (`lockTrack` with a foe locked on, lock.js: the yaw swings round behind the hero to hold the foe ahead, at
        // `lockRate`/s; the look turns it again once the lock is let go)
        if (lkTgt && lkMix > 0.5) { const want = Math.atan2(lkTgt.transform.pos[1] - tgt.transform.pos[1], lkTgt.transform.pos[0] - tgt.transform.pos[0]); e.camYaw = wrapA(e.camYaw + wrapA(want - e.camYaw) * smooth(r.lockRate ?? 5, dt)); }
        pSteer = e.camPitch;
      } else {
        // (only a heading that has settled: while the hero turns round fast, the view waits for where it ends up)
        const d = wrapA(tgt.transform.heading - e.camYaw), turning = e.trailD != null && Math.abs(wrapA(d - e.trailD)) > (r.trailSteady ?? 3) * dt;
        e.trailD = d;
        if (tgt.moving && !turning && Math.abs(d) < (r.trailHold ?? 2.4)) e.camYaw = wrapA(e.camYaw + d * smooth(r.trailRate ?? 1.6, dt));
      }
      h = e.camYaw;
    } else h = tgt.transform.heading + Math.PI * e.flipMix;
    // A FACED FOE (opt-in `face`: an entity's id, a boss arena's): while it stands, the chase is held behind the target on
    // the line from it, its yaw eased to look from the target at it (`faceRate`/s), and its look lifted toward it below
    // (`faceMix` of the way, `faceH` m over its feet): the foe looms over the target, whichever way the target turns.
    // Absent, or the foe down: the chase as it was.
    const fc = r.face ? world.byId[r.face] : null, faced = !!(fc && !fc.gone && !fc.downed);
    if (faced) {
      const want = Math.atan2(fc.transform.pos[1] - tgt.transform.pos[1], fc.transform.pos[0] - tgt.transform.pos[0]);
      if (e.faceYaw == null) e.faceYaw = want;
      e.faceYaw += Math.atan2(Math.sin(want - e.faceYaw), Math.cos(want - e.faceYaw)) * smooth(r.faceRate ?? 3, dt);
      h = e.faceYaw;
    }
    const f = fwdXY(h), rt = rightXY(h);
    // the height followed: the target's, or under a steered chase its ground's through a jump (the deadzone)
    let tz = tgt.transform.pos[2];
    if (steer) {
      const band = r.band ?? [1, 2.5];
      if (e.camZ == null) e.camZ = tz;
      if (tgt.grounded !== false || tz < e.camZ - band[0] || tz > e.camZ + band[1]) e.camZ += (tz - e.camZ) * smooth(r.zLerp ?? 5, dt);
      tz = e.camZ;
    }
    // pitch: flip negates it so the reverse (face-on) cam tilts to keep the unit framed the same way.
    const pf = r.pitchFollow == null ? 1 : r.pitchFollow;
    const p = steer ? pSteer : (tgt.transform.pitch || 0) * pf * (e.flipMix > 0.5 ? -1 : 1);
    const cp = Math.cos(p), sp = Math.sin(p);
    // chase offset behind the target, rotated by pitch: pull in by cos(p) horizontally, drop the camera
    // by dist·sin(p) and raise the look point by lead·sin(p) — the view tilts up when you look up.
    const want = [
      tgt.transform.pos[0] - f[0] * dist * cp + rt[0] * shoulder,
      tgt.transform.pos[1] - f[1] * dist * cp + rt[1] * shoulder,
      tz + height - dist * sp,
    ];
    // THE FIRST LOOK (opt-in `vista: { at, secs?, rise? }`, a level's opening, gameworld/levels.js): for its first `secs`
    // of play the chase stands `rise` metres higher and looks at `at`, the place the level is about, over what grows round
    // the start; eased back down into the chase over its last third. Absent → the chase as it was.
    const vT = r.vista && Array.isArray(r.vista.at) ? r.vista.secs ?? 6 : 0, vq = vT && world.time < vT ? 1 - Math.max(0, (world.time - vT * 2 / 3) / (vT / 3)) : 0, vs = vq * vq * (3 - 2 * vq);
    if (vs) want[2] += (r.vista.rise ?? 16) * vs;
    if (tlMix && want[2] > tlCeil) want[2] = Math.max(tz + 1, tlCeil);
    const k = fresh ? 1 : smooth(lerp, dt);
    e.transform.pos = add(e.transform.pos, scl(sub(want, e.transform.pos), k));
    // (the LOOK EASED, opt-in `lookEase`, a car's chase, gameworld/cars.js: the point ahead it aims at led along a heading
    // eased after the target's, so a steering key's tap swings the aim no faster than the chase swings the eye; a fresh
    // ride's starts where the car points. Absent → the look along the target's own heading, as it was)
    let fl = f;
    if (r.lookEase) {
      const wrapA = (a) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      if (e.lookHd == null || !(world.time - (e.lookHdT ?? -1e9) < 0.5)) e.lookHd = h;
      e.lookHd = wrapA(e.lookHd + wrapA(h - e.lookHd) * smooth(r.lookEase, dt)); e.lookHdT = world.time;
      fl = fwdXY(e.lookHd);
    }
    e.lookAt = [
      tgt.transform.pos[0] + fl[0] * lead * cp,
      tgt.transform.pos[1] + fl[1] * lead * cp,
      tz + lookH + lead * sp,
    ];
    if (vs) { const a = r.vista.at; e.lookAt = [e.lookAt[0] + (a[0] - e.lookAt[0]) * vs, e.lookAt[1] + (a[1] - e.lookAt[1]) * vs, e.lookAt[2] + (a[2] - e.lookAt[2]) * vs]; }
    // ROLL (skyscape, opt-in `rollFollow` 0..1): the chase banks with a target that rolls (the fly rule's tilt.roll),
    // eased on the same lerp, so a turn reads as a bank and the horizon tilts. Absent, `e.roll` is never set.
    if (r.rollFollow) { const want = ((tgt.tilt && tgt.tilt.roll) || 0) * r.rollFollow; e.roll = (e.roll || 0) + (want - (e.roll || 0)) * k; }
    if (faced) { const m = r.faceMix ?? 0.5, q = fc.transform.pos; e.lookAt = [e.lookAt[0] + (q[0] - e.lookAt[0]) * m, e.lookAt[1] + (q[1] - e.lookAt[1]) * m, e.lookAt[2] + (q[2] + (r.faceH ?? 4) - e.lookAt[2]) * m]; }
    if (lkMix) {   // blend the look point toward the locked target (its own lookH above its pos)
      const m = e._lkLook * lkMix, tp = lkTgt.transform.pos;
      e.lookAt = [e.lookAt[0] + (tp[0] - e.lookAt[0]) * m, e.lookAt[1] + (tp[1] - e.lookAt[1]) * m, e.lookAt[2] + (tp[2] + lookH - e.lookAt[2]) * m];
    }
  }

  // eye — the first-person camera: it rides the target `height` above its position (a person's eye over a hero whose
  // position is its feet; 0 over a walker already held at the eye) and looks down the target's own heading and pitch.
  // `lookAt` stays null, so the page aims along heading and pitch. No easing: the view never lags the head. The page
  // hides the target's body when the camera says `hideTarget`.
  function eye(e, input, dt, world) {
    const r = e.rule, tgt = world.byId[r.target];
    if (!tgt) return;
    const p = tgt.transform.pos;
    e.transform.pos = [p[0], p[1], p[2] + (r.height ?? 0)];
    e.transform.heading = tgt.transform.heading;
    e.transform.pitch = tgt.transform.pitch || 0;
    e.lookAt = null;
  }

  // THE GROUP FRAME (a world with seats, docs/local-multiplayer-principles.md principle 2): a shared camera
  // (side, overhead) holds the centre of every seated pilot that is playing, and stands back until their spread fits its
  // `fov` (50°) with `margin` (2 m) round it: never nearer than the rule's own distance, never past `maxDist` (2.2 × it).
  // Past that, the group leash below holds the leader back and brings the straggler in. One playing pilot, or a world
  // with no seats: null, and the camera frames its target as it always did.
  const playing = (world) => E.pilotsOf(world).filter((p) => !p.downed && !p.gone && p.rule === p.pilotRule);
  function groupFrame(r, world, dist) {
    if (!world.seatOf || world.splitView) return null;   // (split: a view a seat, each its own)
    // (one playing seat frames itself only when it is not the camera's own target: seat 1 out, seat 2 still in)
    const P = playing(world);
    if (!P.length || (P.length === 1 && P[0].id === r.target)) return null;
    const c = [0, 0, 0];
    for (const p of P) for (let k = 0; k < 3; k++) c[k] += p.transform.pos[k] / P.length;
    let span = 0;
    for (const a of P) for (const b of P) span = Math.max(span, Math.hypot(a.transform.pos[0] - b.transform.pos[0], a.transform.pos[1] - b.transform.pos[1]));
    const half = Math.tan(((r.fov ?? 50) * Math.PI) / 360), margin = r.margin ?? 2, maxDist = r.maxDist ?? dist * 2.2;
    return { p: c, dist: clamp((span / 2 + margin) / half, dist, maxDist), reach: Math.max(0, maxDist * half - margin) };
  }
  E.groupFrame = groupFrame;

  // overhead — the ¾ top-down camera: it eases to a pose `dist` back from the target along a FIXED `yaw` (the way the
  // screen's up points; π/2 is north, +y) and raised by `tilt` (radians below the horizon, 60° by default), looking at
  // the target `lookH` above its position. The yaw never follows the target, so north stays up the screen, and the
  // tilt stays short of straight down, where a +Z up vector has no meaning. A pilot moving with `move: 'world'` and the
  // same `moveYaw` reads W as up the screen.
  function overhead(e, input, dt, world) {
    const r = e.rule, tgt = world.byId[r.target];
    if (!tgt) return;
    const yaw = r.yaw ?? HALF_PI, tilt = clamp(r.tilt ?? Math.PI / 3, 0.2, 1.45), lookH = r.lookH ?? 1, G = groupFrame(r, world, r.dist ?? 14);
    const dist = G ? G.dist : r.dist ?? 14;
    const f = fwdXY(yaw), c = Math.cos(tilt), s = Math.sin(tilt), p = G ? G.p : tgt.transform.pos;
    const want = [p[0] - f[0] * dist * c, p[1] - f[1] * dist * c, p[2] + lookH + dist * s];
    e.transform.pos = add(e.transform.pos, scl(sub(want, e.transform.pos), smooth(r.lerp ?? 8, dt)));
    e.transform.heading = yaw;
    e.lookAt = [p[0], p[1], p[2] + lookH];
  }

  // a lane's ENDS (side `ends`): its chord, the line from its first point to its last, which a level's start and end edges
  // stand square to. `along` the point's place on it; `hold` the point held `m` metres in from either end on it; `square`
  // how near an end the point is, 1 at an end down to 0 at twice `m` in (the camera turns square to the chord there)
  function laneChord(lane) {
    const a = lane[0], b = lane[lane.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { a, L, ux: (b[0] - a[0]) / L, uy: (b[1] - a[1]) / L };
  }
  function laneEnds(C, p, m) {
    const u = (p[0] - C.a[0]) * C.ux + (p[1] - C.a[1]) * C.uy, k = u < m ? m - u : u > C.L - m ? C.L - m - u : 0;
    return k ? [p[0] + k * C.ux, p[1] + k * C.uy, p[2]] : p;
  }
  const laneSquare = (C, p, m) => { const u = (p[0] - C.a[0]) * C.ux + (p[1] - C.a[1]) * C.uy; return clamp(1 - (Math.min(u, C.L - u) - m) / m, 0, 1); };

  // side — the side-scroller's camera: it stands `dist` off the target's lane, square to it on the right of the way the
  // lane was drawn, so running forward along the lane (D) runs right across the screen. Raised by `tilt` (radians,
  // 0.2 by default) and looking at the target `lookH` above its position. On a bending lane it swings round with the
  // bend at `turnLerp`/s, never snapping; a target with no lane is watched from a fixed `yaw`; `band` settles its height,
  // `ends` holds the frame in from the lane's ends.
  function side(e, input, dt, world) {
    const r = e.rule, tgt = world.byId[r.target];
    if (!tgt) return;
    const G = groupFrame(r, world, r.dist ?? 11), lane = tgt.rule && tgt.rule.lane;
    let p = G ? G.p : tgt.transform.pos;
    // (`ends`: metres — the frame stops that far in from either end of the lane (along its chord), the target walking on
    // to the screen's edge, and turns square to the chord near them, so the camera never looks past the lane's ends;
    // absent, it centres the target everywhere)
    const ends = r.ends > 0 && Array.isArray(lane) && lane.length >= 2 ? laneChord(lane) : null;
    if (ends) p = laneEnds(ends, p, r.ends);
    let want = r.yaw ?? HALF_PI;
    if (Array.isArray(lane) && lane.length >= 2) {
      const L = laneNear(lane, p[0], p[1]);
      want = Math.atan2(L.ty, L.tx) + HALF_PI;
      // (near an end, square to the chord: the level's edge seen edge-on at the frame's border, not across)
      if (ends) { const w = laneSquare(ends, p, r.ends), c = Math.atan2(ends.uy, ends.ux) + HALF_PI, d = ((c - want + Math.PI) % TAU + TAU) % TAU - Math.PI; want += d * w; }
    }
    if (e._sideYaw == null) e._sideYaw = want;   // start square on: no swing on load
    const d = ((want - e._sideYaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    e._sideYaw += d * smooth(r.turnLerp ?? 2.5, dt);
    const yaw = e._sideYaw, tilt = clamp(r.tilt ?? 0.2, 0, 1.2), dist = G ? G.dist : r.dist ?? 11, lookH = r.lookH ?? 1.2;
    const f = fwdXY(yaw), c = Math.cos(tilt), s = Math.sin(tilt);
    // (`band`: [below, above] metres — the height eased at `zLerp`/s while the target stands and held through a jump
    // inside the band, so a stair's risers and a hop do not bob the frame; absent, the height is followed as the rest)
    let z = p[2];
    if (Array.isArray(r.band)) {
      if (e._sideZ == null) e._sideZ = z;
      if (tgt.grounded !== false || z < e._sideZ - r.band[0] || z > e._sideZ + r.band[1]) e._sideZ += (z - e._sideZ) * smooth(r.zLerp ?? 3, dt);
      z = e._sideZ;
    }
    const pos = [p[0] - f[0] * dist * c, p[1] - f[1] * dist * c, z + lookH + dist * s];
    e.transform.pos = add(e.transform.pos, scl(sub(pos, e.transform.pos), smooth(r.lerp ?? 8, dt)));
    e.transform.heading = yaw;
    e.lookAt = [p[0], p[1], z + lookH];
  }

  // fixed — the survival-horror camera: STATIONS, each a camera standing `at` and watching the floor round its `focus`.
  // The station whose focus is nearest the target holds the shot, kept until another is nearer by `hold` (1.5 m), so
  // a figure on the line between two does not flicker them; the change is a CUT, never a pan. Its look leans from the
  // focus toward the target by `track` (0.6; 0: a locked frame) at `lookH` above it.
  function fixed(e, input, dt, world) {
    const r = e.rule, tgt = world.byId[r.target], S = r.stations;
    if (!tgt || !Array.isArray(S) || !S.length) return;
    const p = tgt.transform.pos, d = (s) => Math.hypot(s.focus[0] - p[0], s.focus[1] - p[1]);
    let k = e._fixedAt != null && S[e._fixedAt] ? e._fixedAt : 0;
    for (let i = 0; i < S.length; i++) if (d(S[i]) < d(S[k]) - (i === k ? 0 : r.hold ?? 1.5)) k = i;
    if (e._fixedAt == null) { k = 0; for (let i = 1; i < S.length; i++) if (d(S[i]) < d(S[k])) k = i; }
    e._fixedAt = k;
    const st = S[k], u = r.track ?? 0.6, lookH = r.lookH ?? 1, f = st.focus;
    const fz = Number.isFinite(f[2]) ? f[2] : p[2];
    e.lookAt = [f[0] + (p[0] - f[0]) * u, f[1] + (p[1] - f[1]) * u, fz + (p[2] - fz) * u + lookH];
    e.transform.pos = st.at.slice();
    e.transform.heading = Math.atan2(e.lookAt[1] - st.at[1], e.lookAt[0] - st.at[0]);
  }

  // shot — the DIRECTING camera (the scene layer): a scene sets the player's camera rule aside for this one (the cast op
  // `shot`) and hands it back (`unshot`). It frames the entities `on`, and the places `at` (points), by a word, `frame`:
  // wide | low | profile | corner | overhead | two | close (FRAMES: room round the subjects in metres, height over the
  // look point, yaw off the facing in quarter turns), or over (the first seen past the second's shoulder). The facing is
  // across the line of two subjects (`side` ±1 picks the side; else the side the camera stands on as it cuts), else in
  // front of the one; a lone place is the pilot's
  // view of it, from just behind and above them. The distance opens until the spread and the room fill a `fov`
  // (degrees, 50), and the camera never goes under the ground. `move`: hold (stands where it cut, turning with them),
  // track (keeps its place beside them), push (closes in over `for` seconds), pull (opens out from them over `for`
  // seconds, the place round them coming into the frame), orbit (circles at `rate` rad/s). A new
  // shot cuts; `cut: false` eases in at `lerp`. `from` [x, y, z?]: a SET camera, standing there whatever the frame and
  // turning with them (for what no frame holds: a ship longer than the hall, a walker walking off); with no z it stands
  // a person's eye over the ground there.
  const FRAMES = { wide: [5, 2.2, 0], low: [1.6, -0.8, 0], profile: [1.2, 0.2, 1], corner: [3, 3.5, 0.5], overhead: [2.5, 0, 0], two: [0.8, 0.35, 0], close: [0.35, 0.1, 0.25] };
  // a place as a subject: a point (`at`), on the ground under it when it gives no height
  const placeOf = (p, world) => {
    let z = p[2];
    if (z == null) { const g = world.ground ? world.ground([p[0], p[1], 1e4]) : null; z = g == null ? 0 : g; }
    return { transform: { pos: [p[0], p[1], z], heading: null }, place: true };
  };
  function shot(e, input, dt, world) {
    const r = e.rule, subs = (r.on || []).map((id) => world.byId[id]).filter((s) => s && !s.gone);
    for (const p of r.at || []) subs.push(placeOf(p, world));
    if (!subs.length) return;
    let cx = 0, cy = 0, cz = 0, spread = 0;
    for (const s of subs) { cx += s.transform.pos[0]; cy += s.transform.pos[1]; cz += s.transform.pos[2]; }
    // (a subject bigger than a person, a frame or a tower: framed by its size, room round it by its radius past a
    // person's, looked at by its height; a person's shot as it was)
    const big = Math.max(0, ...subs.map((s) => ((s.body && s.body.radius) || 0) - 1)), tall = Math.max(0, ...subs.map((s) => (s.body && (s.body.aimH || s.body.radius)) || 0));
    cx /= subs.length; cy /= subs.length; cz = cz / subs.length + (r.lookH ?? (big > 0 ? Math.max(1.4, tall) : 1.4));
    for (const s of subs) spread = Math.max(spread, Math.hypot(s.transform.pos[0] - cx, s.transform.pos[1] - cy));
    e._shotT = (e._shotT || 0) + dt;
    if (Array.isArray(r.from)) {
      let z = r.from[2];
      if (!Number.isFinite(z)) { const g = world.ground ? world.ground([r.from[0], r.from[1], 1e4]) : null; z = (g == null ? 0 : g) + 1.6; }
      e.transform.pos = [r.from[0], r.from[1], z]; e._shotCut = false;
      e.transform.heading = Math.atan2(cy - r.from[1], cx - r.from[0]);
      e.lookAt = [cx, cy, big > 0 && r.lookH == null ? cz - tall * 0.5 : cz];
      return;
    }
    // over the shoulder: the first framed past the second's shoulder (the listener's back to the camera, a little aside)
    if (r.frame === 'over' && subs.length >= 2) {
      const A = subs[0].transform.pos, B = subs[1].transform.pos, side = r.side ?? 1, lh = r.lookH ?? 1.4;
      const yaw = Math.atan2(B[1] - A[1], B[0] - A[0]), f = fwdXY(yaw), rt = rightXY(yaw);
      const at = [B[0] + f[0] * 1.1 + rt[0] * 0.45 * side, B[1] + f[1] * 1.1 + rt[1] * 0.45 * side, B[2] + lh + 0.15];
      if (e._shotCut || !e._shotAt) { e.transform.pos = at.slice(); e._shotCut = false; }
      else e.transform.pos = add(e.transform.pos, scl(sub(at, e.transform.pos), smooth(r.lerp ?? 3, dt)));
      e._shotAt = at;
      e.transform.heading = yaw + Math.PI;
      e.lookAt = [A[0], A[1], A[2] + lh];
      return;
    }
    const [room0, rise0, off] = FRAMES[r.frame] || FRAMES.wide, room = room0 + big * 1.6, rise = rise0 * (1 + big * 0.5);
    // the side of the line: the one asked, else (as a cut is made) the one nearer where the camera stands, so a cut
    // keeps the player's side of the action; kept for the shot
    if (r.side == null && e._shotSide == null && subs.length >= 2) {
      const a = subs[0].transform.pos, b = subs[1].transform.pos, u = Math.atan2(b[1] - a[1], b[0] - a[0]) - HALF_PI;
      const toCam = (e.transform.pos[0] - cx) * Math.cos(u) + (e.transform.pos[1] - cy) * Math.sin(u);
      e._shotSide = toCam >= 0 ? 1 : -1;
    }
    const side = r.side ?? e._shotSide ?? 1;
    let face;
    if (subs.length >= 2) { const a = subs[0].transform.pos, b = subs[1].transform.pos; face = Math.atan2(b[1] - a[1], b[0] - a[0]) - HALF_PI * side; }
    else if (subs[0].place) {
      // a lone place: the pilot's view of it, from just behind and above the pilot (the pilot stands where a camera can)
      const P = world.byId[world.pilotId], a = subs[0].transform.pos;
      if (P && r.frame !== 'overhead') {
        const p = P.transform.pos, yaw = Math.atan2(a[1] - p[1], a[0] - p[0]), f = fwdXY(yaw);
        const at = [p[0] - f[0] * 3, p[1] - f[1] * 3, p[2] + 2.4];
        if (e._shotCut || !e._shotAt) { e.transform.pos = at.slice(); e._shotCut = false; }
        else e.transform.pos = add(e.transform.pos, scl(sub(at, e.transform.pos), smooth(r.lerp ?? 3, dt)));
        e._shotAt = at;
        e.transform.heading = yaw;
        e.lookAt = [a[0], a[1], a[2] + (r.lookH ?? 1.4)];
        return;
      }
      face = 0;
    } else face = subs[0].transform.heading || 0;
    // (away: a body kept out of the shot, the camera stood past the subjects well off the line from it to them)
    const A = r.away ? world.byId[r.away] : null;
    if (A && !A.gone) face = Math.atan2(cy - A.transform.pos[1], cx - A.transform.pos[0]) + 1.2 * side;
    let yaw = (r.yaw ?? face) + off * HALF_PI * side;
    if (r.move === 'orbit') yaw += (r.rate ?? 0.25) * e._shotT;
    // (far: the camera stood that many times as far off, the place round them in the frame; a corner stands high by an
    // angle, never a few metres over a look point a hundred off, which from there is level)
    let dist = Math.max(1.2, (spread + room) / Math.tan(((r.fov ?? 50) * Math.PI) / 360)) * (r.far ?? 1);
    if (r.move === 'push') dist *= 1 + 0.35 * (1 - Math.min(1, e._shotT / (r.for ?? 3)));
    // (pull: opening out from them over `for` seconds, eased, to some two and a half times as far and higher: the place they
    // stand in coming into the frame round them)
    if (r.move === 'pull') { const u = Math.min(1, e._shotT / (r.for ?? 6)), k = u * u * (3 - 2 * u); dist *= 1 + 1.5 * k; }
    const place = (y, lift) => {
      const f = fwdXY(y);
      const at = r.frame === 'overhead' ? [cx + f[0] * dist * 0.3, cy + f[1] * dist * 0.3, cz + dist] : [cx + f[0] * dist, cy + f[1] * dist, cz + (r.frame === 'corner' ? Math.max(rise, dist * 0.55) : rise) + lift];
      // never under the ground: a framing that lands in a hillside is lifted onto it; under a roof (what the ground is
      // read as from the sky stands well over the subjects: a building's roof, a deck overhead) the floor it stands on
      // is the one just under it, so a shot in a hall is not lifted onto its roof (inside a hill nothing is under it,
      // and the hill's top stands)
      if (world.ground) { let g = world.ground([at[0], at[1], 1e4]); if (g != null && g > cz + 2.5) { const u = world.ground([at[0], at[1], at[2] + 1]); if (u != null) g = u; } if (g != null && at[2] < g + 0.8) at[2] = g + 0.8; }
      return at;
    };
    // a CLEAR view: as the shot cuts, the ground (rocks, a bank) sampled along the line to the subjects must stay under
    // it, and no body but the subjects stand in it (the pilot's own frame between the lens and what it frames); else the
    // next of a few places round the framing, a little aside and then higher (by the shot's distance), kept for the shot
    // (a tracking shot looks again each second: the ground it moves over rises and falls, and what was clear may not be)
    // (under a roof the ground along the line is the floor under it, as the framing's is: the roof is not in the way)
    if (r.move === 'track' && e._shotTry != null && e._shotT - (e._shotChk || 0) >= 1) { e._shotChk = e._shotT; e._shotTry = null; }
    if (e._shotTry == null) {
      e._shotTry = [0, 0];
      const subIds = new Set(subs.map((s) => s.id).filter(Boolean));
      const bodies = Object.values(world.byId || {}).filter((b) => b && !b.isCamera && !b.gone && !b.dormant && !subIds.has(b.id) && b.body && b.body.radius > 0);
      const blocked = (at) => bodies.some((b) => {
        const R = b.body.radius, q = b.transform.pos, c = [q[0], q[1], q[2] + R * 0.8], v = [cx - at[0], cy - at[1], cz - at[2]], L2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] || 1;
        const u = Math.max(0, Math.min(1, ((c[0] - at[0]) * v[0] + (c[1] - at[1]) * v[1] + (c[2] - at[2]) * v[2]) / L2));
        return Math.hypot(at[0] + v[0] * u - c[0], at[1] + v[1] * u - c[1], at[2] + v[2] * u - c[2]) < R;
      });
      if (world.ground || bodies.length) {
        const clear = (at) => { if (blocked(at)) return false; if (!world.ground) return true; for (let k = 1; k < 8; k++) { const u = k / 8, x = at[0] + (cx - at[0]) * u, y = at[1] + (cy - at[1]) * u, z = at[2] + (cz - at[2]) * u; let g = world.ground([x, y, 1e4]); if (g != null && g > cz + 2.5) { const f = world.ground([x, y, z + 1]); if (f != null) g = f; } if (g != null && g > z - 0.3) return false; } return true; };
        search: for (const lift of big > 0 ? [0, 0.15 * dist, 0.35 * dist] : [0, 1.5, 3.5]) for (const dy of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) if (clear(place(yaw + dy, lift))) { e._shotTry = [dy, lift]; break search; }
      }
    }
    const at = place(yaw + e._shotTry[0], e._shotTry[1]);
    if (!e._shotAt || (r.move && r.move !== 'hold')) e._shotAt = at;
    if (e._shotCut) { e.transform.pos = e._shotAt.slice(); e._shotCut = false; }
    else e.transform.pos = add(e.transform.pos, scl(sub(e._shotAt, e.transform.pos), smooth(r.lerp ?? 3, dt)));
    e.transform.heading = Math.atan2(cy - e.transform.pos[1], cx - e.transform.pos[0]);
    // (big subjects ride above a scene's talk box, its lower third: the aim set under them by a share of the distance, never
    // more than half their height, so a wide shot from far off still looks at them, not at the ground before them)
    e.lookAt = [cx, cy, big > 0 ? cz - Math.min(dist * 0.12, tall * 0.5) : cz];
  }

  // clock — autonomous frame playback: advance the gait/anim phase by time, no input. Turns a
  // figure-frames body into a self-playing loop (a turntable / ambient walker). `rate` = cycles/sec.
  function clock(e, input, dt) {
    e.gaitPhase = (e.gaitPhase || 0) + dt * (e.rule.rate ?? 1);
    e.moving = true;
  }

  // mover — a scripted moving PLATFORM / lift: the carrier a platform-rule rider rides. No input; the
  // entity ping-pongs between `from` and `to` over `period` seconds on a smoothstepped triangle wave,
  // fully deterministic + dt-driven (replay-safe — no wall clock, no dice). `from`/`to` default to the
  // authored start pose (→ a static platform). A grounded platform/walk rider resting on this entity's
  // top inherits its per-tick HORIZONTAL motion via the carry post-pass in stepWorld; vertical carry
  // comes free from re-grounding on the moving top. Mark the entity `body.carrier:true` (+ a footprint:
  // `body.carryHalf:[hx,hy]` AABB or `body.carryRadius`; `body.deck` offsets the ride surface off pos-z).
  // A RAIL (`path`: two or more points, round if `loop`) moves the carrier by DISTANCE along the polyline, so it runs at
  // one pace; `mode: 'loop'` runs t as a saw (one way round), else the smoothed ping-pong below. A RIDE drive
  // (`drive: 'ride'`, `speed` t/s, `dwell` s) waits at the path's start until a rider stands on it (the carry pass
  // marks `e._ridden`), runs to the end, waits `dwell` empty, and comes home. A mover with neither runs as before.
  function railPoint(path, loop, t) {
    const pts = loop ? path.concat([path[0]]) : path;
    let total = 0; const seg = [];
    for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(L); total += L; }
    let s = Math.min(1, Math.max(0, t)) * total, i = 0;
    while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
    const f = seg[i] ? s / seg[i] : 0, a = pts[i], b = pts[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  function mover(e, input, dt) {
    const r = e.rule;
    if (Array.isArray(r.path) && r.path.length >= 2) {
      let t;
      if (r.drive === 'ride') {
        const st = e._ride || (e._ride = { t: 0, target: 0, wait: 0 });
        const atEnd = st.t >= 1 - 1e-9, atHome = st.t <= 1e-9;
        if (e._ridden && atHome) st.target = 1;
        if (atEnd && !e._ridden) { st.wait += dt; if (st.wait >= (r.dwell ?? 2)) { st.target = 0; st.wait = 0; } } else if (!atEnd) st.wait = 0;
        const step = (r.speed > 0 ? r.speed : 0.25) * dt;
        st.t = st.t < st.target ? Math.min(st.target, st.t + step) : Math.max(st.target, st.t - step);
        t = st.t;
      } else {
        const period = r.period > 0 ? r.period : 4;
        e._mt = (e._mt || 0) + dt;
        const s = ((e._mt / period + (r.phase || 0)) % 1 + 1) % 1;
        const tri = 1 - Math.abs(s * 2 - 1);
        t = r.mode === 'loop' ? s : tri * tri * (3 - 2 * tri);
      }
      const p = railPoint(r.path, !!r.loop, t);
      e.transform.pos[0] = p[0]; e.transform.pos[1] = p[1]; e.transform.pos[2] = p[2];
      e.moving = true;
      return;
    }
    const from = Array.isArray(r.from) ? r.from : (e.spawn ? e.spawn.pos : e.transform.pos);
    const to = Array.isArray(r.to) ? r.to : from;
    const period = r.period > 0 ? r.period : 4;
    e._mt = (e._mt || 0) + dt;
    const s = ((e._mt / period + (r.phase || 0)) % 1 + 1) % 1;   // 0..1 saw (phase-shiftable, always ≥0)
    const tri = 1 - Math.abs(s * 2 - 1);                         // triangle: 0→1→0 ping-pong
    const u = tri * tri * (3 - 2 * tri);                         // smoothstep → soft turnaround at the ends
    e.transform.pos[0] = from[0] + (to[0] - from[0]) * u;
    e.transform.pos[1] = from[1] + (to[1] - from[1]) * u;
    e.transform.pos[2] = from[2] + (to[2] - from[2]) * u;
    e.moving = true;
  }
  // launcher — a pad that stays put and throws a platform-rule rider who comes onto it. It ticks its own reload (`_cool`)
  // and the throw's t (`_arm`, 0 → 1 fast, back over `reload`, for the renderer); the launch itself is the world pass
  // below, after the rules, where it can read how the rider came in. Rule fields: `mode` fixed | redirect | bounce,
  // `dir` [x, y] (the throw's heading), `angle` deg, `power` m/s, `gain` (how much of the approach carries), `cap` m/s,
  // `restitution` (bounce), `cone` deg (the approaches it takes, absent = any), `half` [hx, hy] and `top` (the pad's
  // face, off pos-z), `reload` s, `locked` (the rider cannot steer until it lands: a scenic route).
  function launcher(e, input, dt) {
    e._cool = Math.max(0, (e._cool || 0) - dt);
    const reload = e.rule.reload ?? 0.6;
    e._arm = e._cool > 0 ? Math.min(1, (reload - e._cool) / 0.08, e._cool / Math.max(1e-6, reload - 0.08)) : 0;
  }
  Object.assign(RULES, { glide, walk, follow, eye, overhead, side, fixed, shot, clock, mover, launcher });

  // the launch: each rider's last tick (where it stood, how fast it fell) is kept on the pad, so a rider arriving this
  // tick is read by its approach: its run across the ground and its fall. Fixed throws one arc whatever the approach;
  // redirect keeps the run's speed (× gain) and sends it along the pad; bounce returns the fall (× restitution) and
  // keeps the run. The throw is the platform rule's own momentum: vel z, and `dashVel` (the carry that ends on touchdown).
  const LAUNCH_EPS = 0.05;
  // THE GROUP LEASH: on a shared camera (side, overhead) a playing pilot more than the frame's reach from the group's
  // centre is held there, the leader held back and the straggler brought in, so nobody leaves the shot. Nothing without
  // seats, or with one pilot playing.
  const GROUP_DIST = { side: 11, overhead: 14 };
  // SEAT FALLS (a world with seats): a seated body below the floor is brought back beside the others,
  // just above a playing seat (seat 1's pilot first), else where it started. With lives (state.seatLives) each fall costs
  // its seat one, or the shared count one; a seat with none left is out (its body gone), and when no seat is left
  // playing the seats are over (state.seatsOver: the page ends the level, failed). Without lives seat 1's fall is the
  // level's catch, as before.
  // A SEAT DOWNED (its body's hp spent, combat-hit's `downed`, or felled by the cast: a seat's level hp spent, mechanics.js
  // seatedDeath) is taken as a fall once its collapse has played (SEAT_DOWN_HOLD s): a life, then up again beside the
  // others with its hp whole, or out. Seat 1's down is the level's own (fail-on-death's), unless the seats count lives.
  const SEAT_DOWN_HOLD = 1.5;
  // TURNS (core.js state.turnOf): the next seat with lives left takes the body; none, the seats are over
  const passTurn = (state) => {
    const T = state.turnOf, L = state.seatLives, out = state.seatOut || {};
    for (let k = 1; k <= T.max; k++) {
      const n = ((T.n - 1 + k) % T.max) + 1;
      if (!out[n] && (!L || (L[n] ?? 0) > 0)) { T.n = n; T.t = 0; return; }
    }
    state.seatsOver = true;
  };
  E.registerWorldPass('seat-falls', (state, input, dt) => {
    if (!state.seatOf) return;
    const all = E.pilotsOf(state), seatN = (e) => (e.id === state.pilotId ? (state.turnOf ? state.turnOf.n : 1) : state.seatOf[e.id]);
    // (a turn on the clock: it passes, no life spent)
    if (state.turnOf && state.turnOf.seconds && !state.seatsOver) { state.turnOf.t += dt || 0; if (state.turnOf.t >= state.turnOf.seconds) passTurn(state); }
    for (const e of all) {
      if (e.gone) continue;
      const n = seatN(e);
      let down = false;
      if ((n > 1 || state.seatLives || state.turnOf) && e.downed && !state.seatDownsLevel) {
        if (e.seatDownAt == null) e.seatDownAt = state.time;
        down = state.time - e.seatDownAt >= SEAT_DOWN_HOLD;
      }
      if (!down && e.transform.pos[2] >= state.seatFloor) continue;
      if (n === 1 && !state.seatLives && !state.turnOf) continue;
      const turn = !!state.turnOf && e.id === state.pilotId;
      if (state.seatLives) {
        const k = state.seatPool === 'shared' ? 'shared' : n;
        state.seatLives[k] = Math.max(0, (state.seatLives[k] ?? 0) - 1);
        if (!state.seatLives[k] && turn) state.seatOut[n] = true;   // (turns: the seat is out, the body goes on to the next)
        else if (!state.seatLives[k]) {
          for (const o of state.seatPool === 'shared' ? all : [e]) { state.seatOut[seatN(o)] = true; o.gone = true; }
          if (!all.some((o) => !o.gone && o.rule === o.pilotRule)) state.seatsOver = true;
          continue;
        }
      }
      const to = all.find((p) => p !== e && !p.gone && (p.id === state.pilotId || p.rule === p.pilotRule));
      const at = to ? to.transform.pos : null, home = state.seatHome && state.seatHome[e.id];
      e.transform.pos = at ? [at[0], at[1], at[2] + 1] : home ? home.slice() : [e.transform.pos[0], e.transform.pos[1], 0];
      if (e.vel) e.vel = [0, 0, 0];
      if (down) {
        // up again: its hp whole, the collapse let go (combat-match.js respawnEntity's reset, where it stands)
        if (Number.isFinite(e.hpMax)) e.body.hp = e.hpMax;
        if (Number.isFinite(e.poiseMax)) e.poise = e.poiseMax;
        e.downed = false; e.castDown = false; e.seatDownAt = null; e.staggerT = null; e.downPauseT = null; e.reactionEnded = false;
        e.locomotion = 'forward'; e.moving = false; e.gaitPhase = 0;
      }
      if (turn) passTurn(state);   // (turns: the body back, the next seat's turn)
    }
  });

  E.registerWorldPass('group-leash', (state) => {
    const cam = state.camera, r = cam && cam.rule;
    if (!state.seatOf || state.splitView || !r || !GROUP_DIST[r.type]) return;
    const world = { byId: state.byId, seatOf: state.seatOf, pilotId: state.pilotId };
    const G = groupFrame(r, world, r.dist ?? GROUP_DIST[r.type]);
    if (!G) return;
    for (const p of playing(world)) {
      const t = p.transform.pos, dx = t[0] - G.p[0], dy = t[1] - G.p[1], d = Math.hypot(dx, dy);
      if (d > G.reach && d > 0) { t[0] = G.p[0] + (dx * G.reach) / d; t[1] = G.p[1] + (dy * G.reach) / d; }
    }
  });

  E.registerWorldPass('launch', (state, input, dt) => {
    const pads = state.entities.filter((p) => p.rule && p.rule.type === 'launcher' && !p.gone);
    if (!pads.length) return;
    const riders = state.entities.filter((e) => !e.isCamera && !e.downed && !e.gone && e.rule && e.rule.type === 'platform' && !e.rule.space && e.vel);
    for (const e of riders) if (e.launchedBy && e.grounded && e._launchAt !== state.time) { e.launchLock = false; e.launchedBy = null; }   // landed
    for (const p of pads) {
      const r = p.rule, seen = p._seen || (p._seen = {}), half = r.half || [0.75, 0.75], top = p.transform.pos[2] + (r.top ?? 0);
      for (const e of riders) {
        const foot = e.transform.pos[2] - (e.rule.eye ?? 0), rr = e.rule.collideRadius ?? 0;
        const on = e.grounded && Math.abs(foot - top) <= (e.rule.snap ?? 0.15) + LAUNCH_EPS
          && Math.abs(e.transform.pos[0] - p.transform.pos[0]) <= half[0] + rr && Math.abs(e.transform.pos[1] - p.transform.pos[1]) <= half[1] + rr;
        const last = seen[e.id];
        seen[e.id] = { pos: [e.transform.pos[0], e.transform.pos[1]], vz: e.vel[2], on };
        if (!on || (last && last.on) || p._cool > 0) continue;
        const run = last ? [(e.transform.pos[0] - last.pos[0]) / dt, (e.transform.pos[1] - last.pos[1]) / dt] : [0, 0], fall = last ? Math.max(0, -last.vz) : 0;
        const dn = Math.hypot(r.dir ? r.dir[0] : 1, r.dir ? r.dir[1] : 0) || 1, d = [(r.dir ? r.dir[0] : 1) / dn, (r.dir ? r.dir[1] : 0) / dn];
        const runSpeed = Math.hypot(run[0], run[1]);
        if (r.cone != null && !(runSpeed > 0.5 && (run[0] * d[0] + run[1] * d[1]) / runSpeed >= Math.cos((r.cone / 2) * Math.PI / 180))) continue;
        const a = (r.angle ?? 60) * Math.PI / 180, cap = r.cap ?? 40, gain = r.gain ?? 1;
        let v;
        if (r.mode === 'bounce') {
          const vz = Math.min(cap, Math.max(r.power ?? 12, (r.restitution ?? 0.8) * fall));
          v = [run[0] * gain, run[1] * gain, vz];
        } else {
          const s = Math.min(cap, (r.power ?? 12) + (r.mode === 'redirect' ? gain * runSpeed : 0));
          v = [d[0] * s * Math.cos(a), d[1] * s * Math.cos(a), s * Math.sin(a)];
        }
        e.vel[2] = v[2]; e.dashVel = [v[0], v[1]]; e.grounded = false; e.coyote = 1; e.jumpBuf = 0;
        e.launchedBy = p.id; e.launchLock = !!r.locked; e._launchAt = state.time;
        seen[e.id].on = true;
        p._cool = r.reload ?? 0.6;
        p.lastLaunch = { t: state.time, rider: e.id, vel: v, mode: r.mode || 'fixed' };
      }
    }
  }, 25);

  // a LOCKED launch takes the pilot's steering until it lands (look still turns the camera): the scenic route
  E.registerPreStep('launch-lock', (state, input) => {
    const me = state.pilotId ? state.byId[state.pilotId] : null;
    if (!me || !me.launchLock) return null;
    return { ...input, forward: 0, strafe: 0, turn: 0, jump: 0, jumpHeld: 0, boost: 0 };
  }, 60);

  // the CLIMB: a `climbable` entity (a ladder, fixed rungs, a rope, a net) is a surface the platform rule's body can
  // take hold of. While it climbs, the climb OWNS the body (the rule and its gravity are suppressed): forward goes up
  // the surface and back down it, strafe goes across a net, jump kicks off it. Up at the lip it MOUNTS onto the level
  // (`top`, when the surface has one); down at the foot it lets go. It takes hold walking into the surface's face, falling
  // past it pressing toward it, or walking off the lip above it toward its climb side. Rule fields: `base` (the surface's
  // foot), `axis` (unit, up it), `length` (along the axis to the lip's height), `N` (its normal, the climber's side),
  // `Nh` (that side, level), `U` (across), `half` (how far across a body moves: 0 is a line), `speed` m/s, `standoff`
  // (the body's distance off it), `pitch` (rung spacing, the gait's step), `omni` (a rope: taken from any side), `top`.
  // `hold` (opt-in: a ladder between a map's stacked floors): it is also climbed by PRESSING AND HOLDING JUMP. Stood
  // under it (within `holdReach` of its face, facing any way), holding jump takes hold of it and goes up it rung by rung
  // while it is held; let go of the key and the body hangs where it is; back goes down. On such a surface jump is the
  // climb, so it does not kick off. Absent: as it was.
  const CLIMB_REACH = 0.75, CLIMB_COOL = 0.3;
  const dotv = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const climbPoint = (r, u, lat, N) => add(add(add(r.base, scl(r.axis, u)), scl(r.U, lat)), scl(N, r.standoff ?? 0.35));
  // where a body may take hold of a surface: from its face (climbing up), or from the lip above it (climbing down)
  function climbGrab(L, e, input, eye) {
    const r = L.rule, t = e.transform, foot = [t.pos[0], t.pos[1], t.pos[2] - eye], f = fwdXY(t.heading);
    const rel = sub(foot, r.base), u = dotv(rel, r.axis), lat = dotv(rel, r.U), across = Math.abs(lat) <= (r.half || 0) + 0.25;
    let Nside = r.N;
    if (r.omni) { const h = [rel[0], rel[1], 0], l = Math.hypot(h[0], h[1]); if (l > 1e-6) Nside = [h[0] / l, h[1] / l, 0]; }
    const d = r.omni ? Math.hypot(rel[0], rel[1]) : dotv(rel, r.N);
    const toward = r.omni ? -dotv(f, Nside) : -dotv(f, r.Nh);
    if (input.forward > 0 && toward >= 0.5 && across && d >= -0.05 && d <= CLIMB_REACH && u >= -0.4 && u <= r.length - 0.3) {
      return { u: clamp(u, 0, r.length - 0.3), lat: clamp(lat, -(r.half || 0), r.half || 0), N: Nside };
    }
    // (`hold`: stood under it, whichever way the body faces, holding jump takes hold with no step forward; `holdReach`
    // is how far off its face that is, a ladder's own foot)
    const hr = r.hold ? (Number.isFinite(r.holdReach) ? r.holdReach : CLIMB_REACH) : 0;
    if (r.hold && input.jumpHeld && Math.abs(lat) <= (r.half || 0) + Math.max(0.25, hr * 0.6) && d >= -0.05 && d <= hr && u >= -0.4 && u <= r.length - 0.3) {
      return { u: clamp(u, 0, r.length - 0.3), lat: clamp(lat, -(r.half || 0), r.half || 0), N: Nside };
    }
    // from above: on the level at the lip, past it toward the climb side, walking out over it
    if (r.top && e.grounded && input.forward > 0) {
      const lip = add(r.base, scl(r.axis, r.length)), back = sub(foot, lip), out = dotv([back[0], back[1], 0], r.Nh);
      if (Math.abs(back[2]) <= 0.4 && out >= -0.8 && out <= 0.15 && Math.abs(dotv(back, r.U)) <= (r.half || 0) + 0.25 && dotv(f, r.Nh) >= 0.5) {
        return { u: Math.max(0, r.length - 1.2), lat: clamp(dotv(back, r.U), -(r.half || 0), r.half || 0), N: r.omni ? r.Nh : r.N };
      }
    }
    return null;
  }
  E.registerBodyOwner('climb', (e, input, dt, state) => {
    if (e.isCamera || !e.rule || e.rule.type !== 'platform' || e.rule.space || !e.vel) return false;
    e._climbCool = Math.max(0, (e._climbCool || 0) - dt);
    // a hit, a drop or a dormant body lets go
    if (e.staggerT != null || e.dropping || e.dormant || e.downed) { e.climbing = null; return false; }
    const me = !state.pilotId || state.pilotId === e.id || E.seated(state, e), inp = me ? input : { forward: 0, strafe: 0, turn: 0, jump: 0, jumpHeld: 0 };
    const eye = e.rule.eye ?? 0, t = e.transform;
    if (!e.climbing) {
      if (e._climbCool > 0) return false;
      for (const L of state.entities) {
        if (!L.rule || L.rule.type !== 'climbable' || L.gone) continue;
        const g = climbGrab(L, e, inp, eye);
        if (g) { e.climbing = { on: L.id, ...g }; e.launchedBy = null; e.launchLock = false; break; }
      }
      if (!e.climbing) return false;
    }
    const L = state.byId[e.climbing.on];
    if (!L || L.gone) { e.climbing = null; return false; }
    const r = L.rule, c = e.climbing, speed = r.speed ?? 2;
    const letGo = (vz, kick) => {
      e.climbing = null; e._climbCool = CLIMB_COOL; e.vel = [0, 0, vz]; e.dashVel = kick; e.grounded = false; e.coyote = 1; e.jumpBuf = 0;
    };
    // jump: kick off the surface, out and up
    if (inp.jump && !r.hold) { letGo((e.rule.jumpSpeed ?? 8.5) * 0.55, [c.N[0] * 3, c.N[1] * 3]); e.jumped = true; e.locomotion = 'leap'; return true; }
    // (`hold`: jump held is up, as forward is)
    const du = clamp((inp.forward || 0) + (r.hold && inp.jumpHeld ? 1 : 0), -1, 1) * speed * dt, side = clamp((inp.strafe || 0) + (e.rule.turnMode && e.rule.turnMode !== 'tank' ? inp.turn || 0 : 0), -1, 1);
    c.u += du;
    if (r.half > 0) c.lat = clamp(c.lat + side * speed * 0.7 * dt, -r.half, r.half);
    // at the lip: mount onto the level, or hold at the top of a surface with nowhere to step
    if (c.u >= r.length) {
      if (r.top && du > 0) {
        t.pos = [r.top[0] + r.U[0] * c.lat, r.top[1] + r.U[1] * c.lat, r.top[2] + eye];
        e.climbing = null; e._climbCool = CLIMB_COOL; e.vel = [0, 0, 0]; e.dashVel = null; e.grounded = true; e.coyote = 0;
        if (r.hold) e.jumpBuf = 0;   // (the key that climbed it is not a jump off its top)
        e.locomotion = 'forward'; e.moving = true; e.climbed = { on: L.id, end: 'top' };
        return true;
      }
      c.u = r.length;
    }
    // at the foot: let go (the platform rule lands it on what is under it)
    if (c.u <= 0 && du < 0) { letGo(0, null); e.climbed = { on: L.id, end: 'bottom' }; return false; }
    c.u = Math.max(0, c.u);
    const at = climbPoint(r, c.u, c.lat, c.N);
    t.pos = [at[0], at[1], at[2] + eye];
    t.heading = Math.atan2(-c.N[1], -c.N[0]);
    e.vel = [0, 0, 0]; e.dashVel = null; e.grounded = false; e.coyote = 1; e.jumpBuf = 0;
    e.locomotion = 'climb'; e.gaitPhase = (e.gaitPhase || 0) + (Math.abs(du) + Math.abs(side * speed * 0.7 * dt)) / (2 * (r.pitch || 0.28));
    e.moving = Math.abs(du) > 1e-9 || (r.half > 0 && Math.abs(side) > 1e-3);
    return true;
  }, 50);

  // ── BREAKABLE terrain (playscape/terrain.js) — blocks that stand in the colliders until their hp is gone ──
  // `spec.breakables: [{ id, min, max, hp?, bond? }]`: each block is a collider like any wall (it blocks the walk, the
  // sight, the shot, and the ground hook stands on it) until it is BROKEN, when it leaves `state.colliders` and
  // blocks nothing. What hits a block is read off this tick's own records, after every weapon has fired: a hitscan
  // that stopped on it (`lastShot.to`), a round that burst on or near it (`state.bursts`, its splash radius), a
  // swing whose reach and cone take it in. Each hit is one damage. A break leaves a record on `state.breaks`
  // (seq-keyed like the bursts) for the page to swap the block for its pieces. Absent → no state, no pass work.
  //
  // GRAVITY: a block stands only while it is HELD: it rests on the floor (`spec.breakFloor`, 0), on a collider that is
  // not a block (scapeshift's own), or on a held block; a `bond: 'lateral'` block (a slab's tile, a lintel) is also
  // held by any held block it shares a side face with. Whenever something breaks or lands, the held set is worked out
  // again; a block no longer held FALLS (`spec.fallGravity`, 18 m/s²), staying a collider as it goes, and lands on the
  // highest top under it that is not falling. A landing faster than `spec.fallBreak` (7 m/s, a drop of about 1.4 m) is one damage to the
  // block and to the block it lands on (`how: 'fall'`, `'crush'`). A block's min/max are its collider's: they move.
  const BREAK_EPS = 0.05, TOUCH = 0.02;
  const boxDist = (b, p) => Math.hypot(...[0, 1, 2].map((k) => Math.max(b.min[k] - p[k], 0, p[k] - b.max[k])));
  const boxNear = (b, p) => [0, 1, 2].map((k) => clamp(p[k], b.min[k], b.max[k]));
  const ovl = (a, b, k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]);
  const restsOn = (a, s) => Math.abs(a.min[2] - s.max[2]) <= TOUCH && ovl(a, s, 0) > 1e-3 && ovl(a, s, 1) > 1e-3;
  const sideBy = (a, s) => ovl(a, s, 2) > 1e-3 && [0, 1].some((k) => ovl(a, s, 1 - k) > 1e-3 && (Math.abs(a.max[k] - s.min[k]) <= TOUCH || Math.abs(s.max[k] - a.min[k]) <= TOUCH));
  E.registerStateInit((state, spec) => {
    if (!Array.isArray(spec.breakables) || !spec.breakables.length) return;
    if (!state.colliders) state.colliders = [];
    state.breakables = spec.breakables.map((b, i) => {
      const c = { min: [...b.min], max: [...b.max], of: b.id, blk: i };
      state.colliders.push(c);
      return { id: b.id, min: c.min, max: c.max, hp: b.hp ?? 1, bond: b.bond || null, broken: null, falling: null, landed: null, collider: c };
    });
    state.breaks = []; state.breakSeq = 0;
    state.breakFloor = spec.breakFloor ?? 0; state.fallGravity = spec.fallGravity ?? 18; state.fallBreak = spec.fallBreak ?? 7;
    state.settleDirty = true;
  });
  // which blocks are held, from the floor and the fixed colliders up; the rest start to fall
  function settle(state) {
    state.settleDirty = false;
    const live = state.breakables.filter((b) => !b.broken), fixed = state.colliders.filter((c) => c.blk == null);
    const held = new Set(live.filter((b) => !b.falling && (b.min[2] <= state.breakFloor + TOUCH || fixed.some((c) => restsOn(b, c)))));
    const queue = [...held];
    while (queue.length) {
      const s = queue.pop();
      for (const b of live) {
        if (held.has(b) || b.falling) continue;
        if (restsOn(b, s) || (b.bond === 'lateral' && sideBy(b, s))) { held.add(b); queue.push(b); }
      }
    }
    for (const b of live) if (!held.has(b) && !b.falling) { b.falling = { vz: 0, from: b.min[2], t: state.time }; b.landed = null; }
  }
  function fall(state, dt) {
    const falling = state.breakables.filter((b) => !b.broken && b.falling).sort((a, b) => a.min[2] - b.min[2]);
    for (const b of falling) {
      if (b.broken || !b.falling) continue;
      b.falling.vz -= state.fallGravity * dt;
      let dz = b.falling.vz * dt, land = state.breakFloor, on = null;
      for (const c of state.colliders) {
        if (c === b.collider || (c.blk != null && state.breakables[c.blk].falling)) continue;
        if (ovl(b, c, 0) > 1e-3 && ovl(b, c, 1) > 1e-3 && c.max[2] <= b.min[2] + TOUCH && c.max[2] > land) { land = c.max[2]; on = c; }
      }
      if (b.min[2] + dz > land) { b.min[2] += dz; b.max[2] += dz; continue; }
      const h = b.max[2] - b.min[2];
      b.min[2] = land; b.max[2] = Math.round((land + h) * 1e6) / 1e6;   // landed: snapped, so a stack stays a stack
      const speed = -b.falling.vz, under = on && on.blk != null ? state.breakables[on.blk] : null;
      b.landed = { t: state.time, speed, drop: b.falling.from - b.min[2], on: on ? on.of : null };
      b.falling = null; state.settleDirty = true;
      if (speed > state.fallBreak) {
        hitBlock(state, b, 1, null, 'fall');
        if (under) hitBlock(state, under, 1, b.id, 'crush');
      }
    }
  }
  function hitBlock(state, b, dmg, by, how) {
    if (b.broken) return false;
    b.hp = Math.max(0, b.hp - dmg);
    if (b.hp > 0) return false;
    b.broken = { t: state.time, by: by ?? null, how };
    const k = state.colliders.indexOf(b.collider);
    if (k >= 0) state.colliders.splice(k, 1);
    state.breaks.push({ seq: state.breakSeq++, id: b.id, t: state.time, at: [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2), by: by ?? null, how });
    state.settleDirty = true;
    return true;
  }
  // break (or chip) a block by id: a trigger, a script, a test
  E.breakBlock = (state, id, dmg = 1, by = null) => { const b = state.breakables && state.breakables.find((q) => q.id === id); return b ? hitBlock(state, b, dmg, by, 'call') : false; };
  // a block that broke on an earlier visit (an aftermath carried in): gone from the start, how 'restore' (no shatter)
  E.restoreBlock = (state, id) => { const b = state.breakables && state.breakables.find((q) => q.id === id); return b ? hitBlock(state, b, Infinity, null, 'restore') : false; };
  E.registerWorldPass('break', (state, input, dt) => {
    const live = state.breakables && state.breakables.filter((b) => !b.broken);
    if (!live || !live.length) return;
    // the hitscan: a shot stops on the first box it meets, so the block under its end is the one it hit
    for (const e of state.entities) {
      const s = e.lastShot;
      if (!s || s.t !== state.time || s.mode !== 'miss') continue;
      const b = live.find((q) => !q.broken && boxDist(q, s.to) <= BREAK_EPS);
      if (b) hitBlock(state, b, 1, e.id, 'shot');
    }
    // the bursts: every block within the splash
    for (const u of state.bursts || []) {
      if (u.t !== state.time) continue;
      for (const b of live) if (boxDist(b, u.pos) <= (u.radius || 0) + BREAK_EPS) hitBlock(state, b, 1, null, 'burst');
    }
    // the swings: each block once per swing, within reach and in front, as stepMelee takes a body
    for (const e of state.entities) {
      const P = e.strikeParams;
      if (e.swingT == null || !P || e.swingT < P.from || e.swingT > P.to) continue;
      const t = e.transform, aim = fwdXY(t.heading + (P.aimYaw || 0)), o = [t.pos[0], t.pos[1], t.pos[2] + P.eye];
      const struck = e.struckThisSwing || (e.struckThisSwing = {});
      for (const b of live) {
        if (b.broken || struck['block:' + b.id] || boxDist(b, o) > P.reach) continue;
        const q = boxNear(b, o), v = [q[0] - o[0], q[1] - o[1]], flat = Math.hypot(v[0], v[1]);
        if (flat > 1e-3 && (v[0] * aim[0] + v[1] * aim[1]) / flat < P.cosCone) continue;
        struck['block:' + b.id] = true;
        hitBlock(state, b, 1, e.id, 'swing');
      }
    }
    // gravity: what lost its hold falls; what lands may break, and what it lands on
    if (state.settleDirty) settle(state);
    fall(state, dt);
    if (state.settleDirty) settle(state);
  }, 35);   // after the projectiles (30): this tick's bursts are on the list
}
