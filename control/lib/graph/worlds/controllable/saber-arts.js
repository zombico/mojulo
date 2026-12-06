/**
 * saber-arts.js — THE STAR SABER's ARTS (gameworld/star-saber.js): Astro Girl's abilities, on the body whose rule carries
 * `starSaber` (the pilot's). It reads what the moveset does not (a press held and let go, a motion with a press, the jump
 * and the dash in the air) and hands the moveset the beat (`input.beat`, combat-melee.js), then moves her through the
 * moves that move her:
 *
 *   charge     ASTRO MASTERY: the attack held `charge.at` seconds and let go hands in L+ (the charged cut);
 *              `e.saberCharge` 0 … 1 while it is held past `charge.show` (the page's glow); the charged cut's contact
 *              throws its WAVE (`charge.wave`): a crescent round of the blade's light ahead (`slashWave`), through every foe
 *              it meets once (`pierced`), `range` m
 *   rise       MOONDRAGON: special pressed on the ground with down and forward held: she leaves the ground at `rise.speed`,
 *              invincible `rise.guard` seconds, and dS hands in the rising cut
 *   spin       CRESCENT CUTTER: the jump taken in the air hands in J (the spinning cut) and turns her end over end
 *              `spin.turns` times through it (`e.tumble`, about her side-to-side axis: the pizza cutter's wheel)
 *   dive       LIGHTNING STEP: an air dash taken with down held is a DASH ACROSS THE SCREEN instead: a short wind-up
 *              (`dive.wind` seconds held still in the air, coiled, leaning into it), then ONE STRAIGHT LINE at `dive.speed`:
 *              the diagonal of the rectangle from where she is to the ground `dive.span` metres ahead (its angle her height
 *              over the span, held within `dive.angle` degrees), her body pitched along it head first (`e.tumble`); the
 *              ground, a wall or the line's end ends it; then a RECOVERY (`dive.recover` seconds: righted to the stand, the
 *              saber still out); every foe she passes within `dive.reach` is cut once for
 *              `dive.damage` × her blow; the saber out and its trail behind her the whole way (`e.saberOut`, the page's);
 *              a wall stops it. Its pose its own (`dive.pose`, hero-jump.js saberDive: coiled, then the dash's)
 *   moonsault  MOONSAULT: an air dash taken, a jump after it (her air jumps spent or none), at `moonsault.jump` × the jump,
 *              a backflip over `moonsault.flip` seconds; the double jump taken, her air dash given back; each once an airtime
 *   deflect    STARDUST CRUSADE: a cut's contact window turns back a foe's round that meets the blade (not a blast, not a
 *              beam), hers now, at `deflect.speed` × its own
 *
 * "Down" is the stick held down (input.forward < −½ where the world is a side map's lane, its W / S); "forward" the stick
 * toward her facing. Wraps stepWorld (as buster.js does); import-free (the page runs this source, compose.js); emitted only
 * into a page whose world has a body with a Star Saber, so every other page keeps every byte. Field ownership:
 * e.saberCharge, e.saberOut, e.ssWaved, e.ssHold, e.ssPend, e.ssRise, e.ssTumble, e.ssDash, e.ssRecover, e.ssAir (the airtime's own: dashed, jumped, moonsault taken).
 */
export function buildSaberArts(E) {
  const step = E.stepWorld, fwdXY = E.fwdXY, resolveBlocking = E.resolveBlocking;
  const down = (input) => (input && input.forward || 0) < -0.5;
  // (forward: the stick's lane-wise push toward her facing; the side map's lane runs along +y, its push the strafe and the
  // turn together, as the platform rule reads them where it moves in the world's frame (the keyboard's A / D are the turn))
  const forward = (e, input) => { const f = fwdXY(e.transform.heading), s = ((input && input.strafe) || 0) + ((input && input.turn) || 0); return Math.abs(s) > 0.3 && s * f[1] > 0; };
  E.stepWorld = function stepWithSaberArts(state, input, dt, hooks) {
    const d = dt || 1 / 60, e = state.byId && state.pilotId ? state.byId[state.pilotId] : null, A = e && e.rule && e.rule.starSaber;
    if (!A || e.gone || e.downed) return step(state, input, dt, hooks);
    const R = e.rule, air0 = !e.grounded;
    // (a beat made ready last step, the body now where its move lives: the air's)
    let beat = e.ssPend || null; e.ssPend = null;
    if (!e.ssAir || e.grounded) e.ssAir = { dashed: false, jumped: false, ms: false, msD: false };
    // ASTRO MASTERY: held, then let go full
    if (A.charge) {
      const held = !!(input && input.fire);
      if (held) e.ssHold = (e.ssHold || 0) + d;
      else { if ((e.ssHold || 0) >= A.charge.at - 1e-9 && !beat) beat = 'L+'; e.ssHold = 0; }
      e.saberCharge = held && e.ssHold > A.charge.show ? Math.min(1, (e.ssHold - A.charge.show) / Math.max(1e-3, A.charge.at - A.charge.show)) : 0;
    }
    // MOONDRAGON: special, down and forward, on the ground
    const sp = !!(input && input.special), spEdge = sp && !e.ssSpecial; e.ssSpecial = sp;
    if (A.rise && spEdge && e.grounded && e.swingT == null && down(input) && forward(e, input)) {
      e.vel[2] = A.rise.speed; e.grounded = false; e.coyote = 1; e.launchedBy = 'rise'; e.ssRise = A.rise.guard; e.ssPend = 'dS';   // (the blow's lift, not the legs': no jump let go cuts it)
    }
    // MOONSAULT's jump: after an air dash, the jump pressed with no air jump left: a backflip up. Where the air jumps
    // are one an airtime (`airJumpsGround`: Crescent Cutter's), it is that one jump instead: only before the double
    // jump, and spending it (no double jump after it, none after the double jump)
    const jEdge = !!(input && input.jump) && !e.ssJump; e.ssJump = !!(input && input.jump);
    const msOk = R.airJumpsGround ? (e.airJumpsUsed ?? 0) === 0 : (e.airJumpsUsed ?? 0) >= (R.airJumps ?? 0);
    if (A.moonsault && air0 && jEdge && e.ssAir.dashed && !e.ssAir.ms && msOk) {
      e.ssAir.ms = true; e.vel[2] = (R.jumpSpeed ?? 8.5) * A.moonsault.jump; e.ssTumble = { t: 0, of: A.moonsault.flip, turns: -1 };
      if (R.airJumpsGround) e.airJumpsUsed = R.airJumps ?? 0;
    }
    const used0 = e.airJumpsUsed ?? 0, dashes0 = e.airDashes ?? 0, dashT0 = e.dashT || 0;
    const out = step(state, beat ? { ...input, beat } : input, dt, hooks);
    const f = fwdXY(e.transform.heading);
    // the JUMP taken in the air: Crescent Cutter's spin (next step's beat), Moonsault's dash given back
    if ((e.airJumpsUsed ?? 0) > used0 && !e.grounded) {
      e.ssAir.jumped = true;
      if (A.spin) { e.ssPend = 'J'; e.ssTumble = { t: 0, of: (R.moveset.moves['saber-spin'] || { dur: 0.5 }).dur, turns: A.spin.turns }; }
      if (A.moonsault && !e.ssAir.msD && (e.airDashes ?? 0) <= 0 && R.dash && R.dash.air) { e.ssAir.msD = true; e.airDashes = 1; }
    }
    // an AIR DASH taken: Lightning Step's dive where down is held, else Moonsault's jump made ready
    if (!e.grounded && (e.airDashes ?? 0) < dashes0 && (e.dashT || 0) > dashT0) {
      if (A.dive && down(input)) { e.dashT = 0; e.carry = 0; e.ssDash = { t: 0, at: e.transform.pos.slice(), hit: {} }; e.saberOut = true; }
      else e.ssAir.dashed = true;
    }
    // the DASH: its wind-up held still, then ONE STRAIGHT LINE, the diagonal of the rectangle from where she is to the ground
    // `dive.span` metres ahead (its angle her height over that span, held within `dive.angle` [least, most] degrees), her
    // body pitched along it head first; a wall or the ground ends it; then its RECOVERY, righting her to the stand
    if (e.ssDash) {
      const D = e.ssDash, p = e.transform.pos, H = R.collideHeight || 1.7; D.t += d;
      const gz = (q) => { const g = hooks && typeof hooks.ground === 'function' ? hooks.ground([q[0], q[1], q[2] + 0.5]) : 0; return g == null || !Number.isFinite(g) ? 0 : g; };
      // (the line, fixed as it starts: its angle off her height over the span)
      if (!D.dir) {
        const h = Math.max(0, D.at[2] - gz(D.at)), lo = A.dive.angle[0] * Math.PI / 180, hi = A.dive.angle[1] * Math.PI / 180;
        const a = Math.max(lo, Math.min(hi, Math.atan2(h, A.dive.span)));
        D.angle = a; D.dir = [f[0] * Math.cos(a), f[1] * Math.cos(a), -Math.sin(a)]; D.left = A.dive.span / Math.cos(a);
      }
      if (D.t <= A.dive.wind) { p[0] = D.at[0]; p[1] = D.at[1]; p[2] = D.at[2]; }
      else {
        // (placed ON the line from where it began, by how far it has run: the engine's own step between, its gravity's
        // frame, never drifts her off it)
        // (the frame's run taken in slices no longer than `dive.slice` m, each pushed out of any wall: a fast dash never
        // passes through a thin one; a slice a wall holds back ends the line there)
        const was = (D.was || D.at).slice(), go = Math.min(D.left, A.dive.speed * d), n = Math.max(1, Math.ceil(go / (A.dive.slice || 0.12)));
        let blocked = false, g1 = 0, landed = false;
        for (let k = 1; k <= n && !blocked && !landed; k++) {
          const run = (D.run || 0) + go * k / n, q = [D.at[0] + D.dir[0] * run, D.at[1] + D.dir[1] * run, D.at[2] + D.dir[2] * run], free = q.slice();
          if (resolveBlocking && state.colliders) resolveBlocking(q, q[2], H, R.collideRadius || 0.3, state.colliders, R.step || 0.3);
          blocked = Math.hypot(q[0] - free[0], q[1] - free[1]) > 1e-4;
          p[0] = q[0]; p[1] = q[1]; p[2] = q[2];
          g1 = gz(p); landed = p[2] <= g1 + 1e-4; if (p[2] < g1) p[2] = g1;
        }
        D.run = (D.run || 0) + go;
        // (a wall held her: the line stops there)
        if (blocked) D.left = 0; else { D.left -= go; D.was = p.slice(); }
        // (its CUT: every foe it passes, once)
        for (const t of state.entities) {
          if (!t || t === e || t.team !== 'foes' || t.downed || t.gone || t.invincible || !t.body || !t.transform || D.hit[t.id]) continue;
          const q = t.transform.pos, dx = q[0] - p[0], dy = q[1] - p[1], dz = (q[2] + (t.rule && t.rule.collideHeight || 1.4) * 0.5) - (p[2] + H * 0.5);
          if (Math.hypot(dx, dy, dz) > A.dive.reach + (t.body.radius || 0.4)) continue;
          D.hit[t.id] = true; const dmg = (R.strikeDamage || 18) * A.dive.damage;
          t.hitFlash = state.time; t.hits = (t.hits || 0) + 1; t.lastHitBy = e.id; t.lastHitDmg = dmg; t.lastHitDmgN = t.hits;
          if (Number.isFinite(t.body.hp)) t.body.hp = Math.max(0, t.body.hp - (E.comboDamage ? E.comboDamage(t, dmg) : dmg));
          if (E.armReaction) E.armReaction(t, 'stagger', true);
        }
        // (the line run, the ground met, or a wall: into its recovery, her fall her own again)
        if (D.left <= 1e-6 || landed) { e.ssDash = null; e.ssRecover = { t: 0, tilt: D.tilt || 0 }; }   // (`was`: kept for a reader of the last frame's place)
      }
      // (its PITCH: the body along the line, head first; eased in through the wind-up)
      const want = Math.PI / 2 - D.angle, k = D.t <= A.dive.wind ? Math.min(1, D.t / A.dive.wind) * 0.6 : 1;
      D.tilt = (D.tilt || 0) + (want * k - (D.tilt || 0)) * Math.min(1, d * 18);
      if (e.ssDash) { e.vel[0] = 0; e.vel[1] = 0; e.vel[2] = 0; if (e.drive) { e.drive[0] = 0; e.drive[1] = 0; } e.grounded = false;
        // (its pose: coiled through the wind-up, then the dash's, held)
        const T = A.dive.wind + (D.left0 || (D.left0 = D.left)) / A.dive.speed, q = D.t <= A.dive.wind ? 0.26 * D.t / A.dive.wind : 0.42 + 0.3 * Math.min(1, (D.t - A.dive.wind) / Math.max(1e-3, T - A.dive.wind));
        e.locomotion = A.dive.pose; e.gaitPhase = Math.min(0.999, q); e.moving = true; e.swingT = null; e.tumble = { axis: [f[1], -f[0], 0], angle: -D.tilt }; }
    }
    // the dash's RECOVERY: the pose back to the stand and the body righted over `dive.recover` seconds, the saber still out
    if (e.ssRecover) {
      const Q = e.ssRecover; Q.t += d; const u = Math.min(1, Q.t / A.dive.recover);
      if (u >= 1) { e.ssRecover = null; e.saberOut = false; e.tumble = null; }
      else { e.locomotion = A.dive.pose; e.gaitPhase = Math.min(0.999, 0.72 + 0.28 * u); e.moving = true; e.tumble = { axis: [f[1], -f[0], 0], angle: -Q.tilt * (1 - u * u * (3 - 2 * u)) }; }
    }
    // the RISE's guard: invincible as it rises
    if (e.ssRise > 0) { e.ssRise -= d; e.invincible = e.ssRise > 0; }
    // the TUMBLE: end over end about her side-to-side axis (a spin forward, a moonsault's backflip)
    if (e.ssTumble) {
      const T = e.ssTumble; T.t += d;
      if (T.t >= T.of || e.grounded) { e.ssTumble = null; e.tumble = null; }
      else { const q = T.t / T.of; e.tumble = { axis: [f[1], -f[0], 0], angle: 2 * Math.PI * T.turns * q * q * (3 - 2 * q) }; }
    }
    // THE POSES (rule.starSaber.poses: a move → its own clip, Moondragon's uppercut, Crescent Cutter's tuck) played through
    // the move in place of its swing, on the move's own time
    if (A.poses && e.swingT != null && A.poses[e.mvMove]) { e.locomotion = A.poses[e.mvMove]; e.gaitPhase = Math.min(0.999, Math.max(0, e.swingT)); e.moving = true; }
    // ASTRO MASTERY's WAVE: the charged cut's contact thrown ahead as a crescent of its light, once a cut
    if (A.charge && A.charge.wave) {
      const W = A.charge.wave;
      if (e.swingT == null || !W.moves.includes(e.mvMove)) e.ssWaved = false;
      else if (!e.ssWaved && e.swingT >= ((e.strikeParams && e.strikeParams.from) ?? 0.3)) {
        e.ssWaved = true;
        const H = R.collideHeight || 1.7, q = e.transform.pos, from = [q[0], q[1], q[2] + H * 0.5];   // (from her body, never past a wall she stands against: its first step meets it)
        if (!state.projectiles) state.projectiles = []; if (!state.bursts) state.bursts = []; state.projSeq = state.projSeq || 0; state.burstSeq = state.burstSeq || 0;
        const col = R.strikeFx && Number.isInteger(R.strikeFx.color) ? R.strikeFx.color : 0xffffff;
        state.projectiles.push({ id: 'proj-' + (state.projSeq++), owner: e.id, pos: from, vel: [f[0] * W.speed, f[1] * W.speed, 0], gravity: 0, splashRadius: 0, projRadius: W.size, prox: 0,
          damage: (R.strikeDamage || 18) * W.damage, impact: W.impact, born: state.time, age: 0, armTime: 0, fuse: W.range / W.speed, noGround: true,
          fxColor: col, fxScale: W.size, smokeTrail: false, pierced: {}, slashWave: true });
      }
    }
    // STARDUST CRUSADE: the blade's window turns back a foe's round it meets
    if (A.deflect && e.swingT != null && e.strikeParams && state.projectiles) {
      const P = e.strikeParams, live = e.swingT >= (P.from ?? 0.3) - 0.05 && e.swingT <= (P.to ?? 0.62) + 0.05, reach = (P.reach || R.strikeReach || 2) * 0.9, H = R.collideHeight || 1.7;
      if (live) for (const p of state.projectiles) {
        const ow = state.byId[p.owner];
        if (!ow || ow === e || ow.team !== 'foes' || p.deflected || p.beam || (p.splashRadius || 0) > 1) continue;
        const dx = p.pos[0] - e.transform.pos[0], dy = p.pos[1] - e.transform.pos[1], dz = p.pos[2] - (e.transform.pos[2] + H * 0.55), dist = Math.hypot(dx, dy, dz);
        if (dist > reach || (dx * f[0] + dy * f[1]) < -0.3 * dist) continue;
        const k = A.deflect.speed; p.vel = [-p.vel[0] * k, -p.vel[1] * k, -p.vel[2] * k]; p.owner = e.id; p.deflected = true; p.fxColor = R.strikeFx && Number.isInteger(R.strikeFx.color) ? R.strikeFx.color : 0xb26bff; p.age = 0;
        if (state.bursts) state.bursts.push({ seq: state.burstSeq++, pos: p.pos.slice(), t: state.time, radius: 0.35, fxColor: p.fxColor, fxScale: 0.3 });
        e.deflects = (e.deflects || 0) + 1;
      }
    }
    return out;
  };
}
