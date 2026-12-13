/**
 * combat-ranged.js — the ranged weapon subsystem (controllable-split.plan.md, S2). initWeapon's
 * normalized config (hitscan sight/area cones, lob projectiles, magazines/reload, burst, energy
 * heat, charge shots, dual-wield muzzles), tickWeapon (the autoloader — passive timers tick for
 * every carried weapon, stowed or not), stepWeapon (fire gates + the shot ray vs the egg /
 * legacy-sphere cone, cover occlusion, shields, damage + poise chip), stepProjectiles (swept
 * lob rounds, proximity fuzes, walls), and burstProjectile (the AoE poise-break).
 *
 * BUILDER CONTRACT (compose.js): import-free inside the function; combat-hit + combat-match
 * precede this in EMISSION (armReaction / absorbShield / boostStunFactor / breakGuards /
 * matchStat destructured at build time). Field ownership: the weapon-state records themselves
 * (w.*), state.projectiles/bursts + seqs, e.lastShot.
 */

export function buildCombatRanged(E) {
  const {
    sub, clamp, lerp3, fwdXY, rightXY, fwd3,
    sightBlocked, nearestWallT, landT, hitEgg, pointInEgg, latR,
    armReaction, comboDamage, absorbShield, boostStunFactor, breakGuards, matchStat,
    registerEntityAssert, registerWorldPass,
  } = E;
  // (what cuts a line, a shot's or a round's: the nearer of a wall (a collider) and the land (core.js landT), its t or null)
  const cutT = (a, b, colliders) => { const w = colliders ? nearestWallT(a, b, colliders) : null, l = landT(a, b); return w == null ? l : l == null ? w : Math.min(w, l); };

  // ── the WEAPON subsystem: fire, ammo, cooldown/ROF, auto-reload, hit resolution ──
  // A controlled entity can carry a `weapon`; each frame stepWeapon reads input.fire
  // and adjudicates a shot against the world's HITTABLE entities (a target is just an
  // entity with body.hittable). This is the targeting computer (mobile-suit R6-C): a
  // two-ring reticle (coreAngle / assistAngle, degrees) about the aim axis, gated by
  // the weapon's fireClass — 'sight' weapons land only in the core, 'area' weapons
  // (machine guns) also land the outer assist ring (area auto-aim). Pure + deterministic
  // (fixed input+dt → identical shots), so it tests in Node and replays byte-identical.
  //
  // Ammo model: a magazine of `magazine` rounds; auto weapons fire at `rof` rounds/sec,
  // semi weapons every `cooldown` sec; hitting 0 AUTO-RELOADS over `reload` sec (the HUD
  // shows the circular wait). All numbers are weapon-tunable.
  // the gun at the shoulder of the hand that holds it: HAND.r off the eye's line to that side, HAND.f ahead, HAND.drop
  // under the eye
  const HAND = { f: 0.35, r: 0.28, drop: 0.15 };
  // a run for spread: the pace at which a weapon's `move` spread is all there (m/s); degrees to radians
  const MOVE_REF = 4, DEG = Math.PI / 180;
  // hash01(id, n) — a seeded uniform in [0, 1) from a body's id and a count (FNV-style, as the mind's): where a round
  // falls in its cone, the same every run
  function hash01(id, n) {
    const str = String(id) + ':' + n;
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  // the head: the top of a body's egg above its centre by this share of its half-height; and an overdrive's multiplier
  const HEAD_BAND = 0.55, OVERDRIVE = 1.5;
  const handMuzzle = (w) => ({ f: HAND.f, r: w.hand === 'left' ? -HAND.r : HAND.r, u: (w.eye ?? 0) - HAND.drop });
  // muzzleAt(e, w) — the world point a shot leaves from: the gun tip (its body-frame offset), else the eye
  function muzzleAt(e, w) {
    const t = e.transform, mo = w && w.muzzleOffset, eye = (w && w.eye) || 0;
    if (!mo) return [t.pos[0], t.pos[1], t.pos[2] + eye];
    const hf = fwdXY(t.heading), hr = rightXY(t.heading);
    return [t.pos[0] + hf[0] * (mo.f || 0) + hr[0] * (mo.r || 0), t.pos[1] + hf[1] * (mo.f || 0) + hr[1] * (mo.r || 0), t.pos[2] + (mo.u != null ? mo.u : eye)];
  }
  // bodyExposure(e, at, from, colliders) — how much of a body standing at `at` (feet, facing as it faces) a watcher's eye
  // `from` sees: of five points across its chest and three across its head, the share a clear line reaches (0 to 1).
  // The measure a peek is chosen by, and a law reads.
  function bodyExposure(e, at, from, colliders) {
    const egg = e.body && e.body.egg, a = egg ? egg.a : (e.body && e.body.radius) || 0.4, cz = egg ? (Number.isFinite(egg.cz) ? egg.cz : egg.c) : 1;
    const top = egg ? cz + egg.c * 0.75 : cz + 0.5, hr = rightXY(e.transform.heading);
    const pts = [];
    for (const k of [-1, -0.5, 0, 0.5, 1]) pts.push([at[0] + hr[0] * a * k, at[1] + hr[1] * a * k, at[2] + cz]);
    for (const k of [-0.5, 0, 0.5]) pts.push([at[0] + hr[0] * a * k, at[1] + hr[1] * a * k, at[2] + top]);
    let seen = 0;
    for (const p of pts) if (!sightBlocked(from, p, colliders)) seen++;
    return seen / pts.length;
  }
  // crosshairPoint(e, state, range) — where an over-the-shoulder camera's crosshair (the centre of its view: a follow
  // camera on `e`, looking from where it is at its look point) falls: the first wall, body (not e's own) or the ground
  // plane (z = 0) on that ray, else `range` out. null when no such camera follows e. `peek`: written nowhere (the page's reticle asks every frame).
  function crosshairPoint(e, state, range, peek = false) {
    const cam = state.camera;
    if (!cam || !cam.rule || cam.rule.type !== 'follow' || cam.rule.target !== e.id || !cam.lookAt) return null;
    const C = cam.transform.pos, v = [cam.lookAt[0] - C[0], cam.lookAt[1] - C[1], cam.lookAt[2] - C[2]], L = Math.hypot(v[0], v[1], v[2]);
    if (!(L > 1e-6)) return null;
    const d = [v[0] / L, v[1] / L, v[2] / L], reach = range + Math.hypot(e.transform.pos[0] - C[0], e.transform.pos[1] - C[1]);
    const far = [C[0] + d[0] * reach, C[1] + d[1] * reach, C[2] + d[2] * reach];
    // (searched from the shooter's depth along the ray: what stands between the camera and the shooter, a wall at its
    // back the page's camera is pulled in front of, is never what the crosshair is on; the round would fly backwards)
    const q = e.transform.pos, t0 = Math.max(0, (q[0] - C[0]) * d[0] + (q[1] - C[1]) * d[1] + (q[2] - C[2]) * d[2]);
    const S = [C[0] + d[0] * t0, C[1] + d[1] * t0, C[2] + d[2] * t0];
    let best = reach;
    const wt = cutT(S, far, state.colliders);
    if (wt != null) best = t0 + wt * (reach - t0);
    // (and the ground under it, the plane a travelling round bursts on: a crosshair on open ground is on the ground, not
    // under it at the range, so a lobbed round aimed there comes down there)
    if (d[2] < -1e-6) { const tg = -C[2] / d[2]; if (tg > t0 && tg < best) best = tg; }
    for (const tg of state.entities) {
      if (tg === e || tg.isCamera || !(tg.body && tg.body.hittable && tg.body.egg)) continue;
      const te = hitEgg(C, d, tg);
      if (te != null && te > t0 && te < best) best = te;
    }
    const at = [C[0] + d[0] * best, C[1] + d[1] * best, C[2] + d[2] * best];
    if (peek) return at;
    // (the ray itself, from the shooter's depth on it: a converging round is resolved along it, stepWeapon)
    e.crosshairAt = at; e.crosshairRay = { S, d };
    return at;
  }
  // shotBlocked(e, state) — where an over-the-shoulder shooter's round would stop short of the point under its crosshair:
  // the first cover on the muzzle's line to it (a low wall under the camera's eye, a corner beside it, which the camera
  // sees past and the gun does not), or null when that line is clear, no such camera follows e, or its gun does not
  // converge. For the page's reticle (it says so before the trigger is pulled); nothing is written.
  function shotBlocked(e, state) {
    const w = e.weapon;
    if (!w || !w.converge || w.fireClass === 'lob') return null;
    const P = crosshairPoint(e, state, w.range ?? 80, true);
    if (!P) return null;
    const M = muzzleAt(e, w), L = Math.hypot(P[0] - M[0], P[1] - M[1], P[2] - M[2]);
    if (!(L > 0.05)) return null;
    // (a hair short of the point: a wall the crosshair is on is what it is on, not cover in front of it)
    const k = 1 - 0.02 / L, Pn = [M[0] + (P[0] - M[0]) * k, M[1] + (P[1] - M[1]) * k, M[2] + (P[2] - M[2]) * k];
    const t = cutT(M, Pn, state.colliders);
    return t != null ? lerp3(M, Pn, t) : null;
  }
  // jammedAt(state, pos) → whether a chaff cloud jams `pos` now (state.jams: its place, its reach, its seconds)
  function jammedAt(state, pos) {
    const J = state.jams, t = state.time || 0;
    if (!J || !J.length || !pos) return false;
    for (const j of J) if (j.until > t && Math.hypot(pos[0] - j.at[0], pos[1] - j.at[1]) <= j.r) return true;
    return false;
  }
  // lobAim(from, to, speed, gravity) → [heading, pitch]: the launch that carries a round from `from` through `to` at
  // `speed` under `gravity` (the low arc, the flatter of the two; straight at it without gravity), or, where `to` is past
  // its reach, the farthest arc (45°) toward it
  function lobAim(from, to, speed, gravity) {
    const dx = to[0] - from[0], dy = to[1] - from[1], h = to[2] - from[2], d = Math.hypot(dx, dy), H = Math.atan2(dy, dx);
    if (!(gravity > 0)) return [H, Math.atan2(h, d)];
    if (d < 1e-3) return [H, h >= 0 ? Math.PI / 2 : -Math.PI / 2];
    const v2 = speed * speed, disc = v2 * v2 - gravity * (gravity * d * d + 2 * h * v2);
    return [H, disc >= 0 ? Math.atan((v2 - Math.sqrt(disc)) / (gravity * d)) : Math.PI / 4];
  }
  // lobPath(e, state, step?) — an over-the-shoulder launcher's round as it would fly now (its launch through the
  // crosshair, its climb, no cone), integrated as stepProjectiles flies it: { pts (every few steps' place), at (where
  // it bursts), hit (the body it meets, else null), radius (its burst's reach; a chaff's cloud's), effect? }, or null when no such camera follows e or
  // its gun is no launcher. For the page's arc and landing mark; nothing is written.
  function lobPath(e, state, step = 1 / 60) {
    const w = e.weapon;
    if (!w || w.fireClass !== 'lob' || !w.converge) return null;
    const P = crosshairPoint(e, state, w.range ?? 80, true);
    if (!P) return null;
    const from = muzzleAt(e, w), sp = w.projectileSpeed || 60, g = w.projectileGravity || 0, L = lobAim(from, P, sp, g);
    const dir = fwd3(L[0], L[1] + (w.kickNow || 0) * DEG);
    let pos = from.slice(), vel = [dir[0] * sp, dir[1] * sp, dir[2] * sp], age = 0, hit = null;
    const pts = [pos.slice()], fuse = w.fuse || 4;
    for (let k = 0; age < fuse && k < 2400; k++) {
      const prev = pos;
      vel = [vel[0], vel[1], vel[2] - g * step]; pos = [pos[0] + vel[0] * step, pos[1] + vel[1] * step, pos[2] + vel[2] * step]; age += step;
      if (age >= (w.armTime || 0)) {
        for (const tg of state.entities) {
          if (tg === e || !(tg.body && tg.body.hittable && tg.body.egg) || tg.downed || tg.gone) continue;
          if (pointInEgg(pos, tg, w.projRadius || 0)) { hit = tg.id; break; }
        }
        const wt = cutT(prev, pos, state.colliders);
        if (wt != null) pos = lerp3(prev, pos, wt);
        if (hit || wt != null || pos[2] <= 0) { if (pos[2] < 0) pos[2] = 0; pts.push(pos.slice()); break; }
      }
      if (k % 3 === 2) pts.push(pos.slice());
    }
    return { pts, at: pos, hit, radius: w.jam ? w.jam.r : Math.max(w.splashRadius || 0, w.projRadius || 0), ...(w.effect ? { effect: w.effect } : {}) };
  }
  function initWeapon(w) {
    if (!w || typeof w !== 'object') return null;
    const area = w.fireClass === 'area';
    const lob = w.fireClass === 'lob';   // R14: a TRAVELLING round (grenade/bazooka) that bursts later — not a hitscan cone
    const magazine = w.magazine ?? w.clip ?? w.pack ?? 30;
    return {
      fireClass: lob ? 'lob' : area ? 'area' : 'sight',
      auto: w.auto ?? (area && !lob),     // machine guns hold-to-fire; beams + launchers are per-click
      rof: w.rof ?? 10,                   // rounds/sec when auto
      cooldown: w.cooldown ?? 0.5,        // sec between shots when semi
      // BURST (semi only): one trigger pull fires `burst` rounds at `burstRof` rounds/sec,
      // then the full `cooldown` gates the next pull. burst 1 (the default) is the plain
      // semi shot — byte-identical behavior for every existing weapon. The burst COMMITS:
      // releasing the trigger mid-burst does not stop it (that is what a burst is), and a
      // reload cancels whatever remained.
      burst: Math.max(1, Math.round(w.burst ?? 1)),
      burstRof: w.burstRof ?? 8,          // in-burst rounds/sec (burst > 1 only)
      magazine,
      reload: w.reload ?? 2,              // sec to refill on empty
      // the RESERVE: spare rounds a reload draws from (a shooter's ammo economy; `rearm` adds to it). Absent: the
      // reload is endless, as it always was. Out of both, the weapon is dry and does not reload.
      reserve: Number.isFinite(w.reserve) && w.reserve >= 0 ? w.reserve : null,
      coreAngle: w.coreAngle ?? 1.5,      // precise center half-angle (deg) — every weapon lands here
      assistAngle: w.assistAngle ?? (area ? 7 : (w.coreAngle ?? 1.5)),   // outer ring (deg) — area only
      range: w.range ?? 400,
      damage: w.damage ?? 0,              // hp subtracted from a hittable per landed shot / burst (the "numbers")
      impact: w.impact ?? 0,             // poise chipped per landed shot; a hittable's poise breaks -> it STAGGERS
      chargedImpact: Number.isFinite(w.chargedImpact) ? w.chargedImpact : null,
      // charged-shot AMMO COST (taisa charge): a charged bolt spends this many rounds, CLAMPED to
      // what's left — one bullet in the magazine still fires the charge (it just empties it).
      chargedAmmoCost: Number.isFinite(w.chargedAmmoCost) && w.chargedAmmoCost > 0 ? Math.round(w.chargedAmmoCost) : null,
      // charged-shot DAMAGE (operator 2026-08-10, taisa): the charged bolt's own hp chip —
      // taisa's stun bolt lands 3.5 bullets' worth (42 vs 12/round). null → the base damage,
      // byte-identical (the mk2 V78 charge keeps its plain-round numbers).
      chargedDamage: Number.isFinite(w.chargedDamage) ? w.chargedDamage : null,
      // charged-shot RANGE (operator 2026-08-10, mk2 + taisa beam rifles): a FULL charge carries
      // 20% further than the base sight range — the held bolt rewards the commit with reach.
      // A property of the charge mechanic itself (the only charging weapons are the two beam
      // rifles), so 1.2 is the default; a weapon opts out / retunes via `chargedRangeMul`.
      // Uncharged shots always fire at plain `range` — a chargeTime:0 weapon never reads this.
      chargedRangeMul: Number.isFinite(w.chargedRangeMul) && w.chargedRangeMul > 0 ? w.chargedRangeMul : 1.2,
      eye: w.eye ?? 0,                    // fire-origin height above the entity's pos
      headshot: Number.isFinite(w.headshot) && w.headshot > 1 ? w.headshot : null,   // a head hit's multiplier (opt-in)
      // SPREAD (opt-in, degrees): a shot leaves inside a cone of `base`, wider by `move` at a run (MOVE_REF m/s) and by
      // the BLOOM a spray builds (`bloom` a shot, `recover` a second back, `max` the cone's widest); where in the cone is
      // a seeded hash of the shooter and its shot count (deterministic). RECOIL (opt-in, degrees): each shot climbs the
      // aim `kick` (to `max`), settling `recover` a second. Without them a shot goes where it is aimed, as before.
      // `wait` (opt-in, seconds, either): the settling starts only once the trigger has rested that long, so a held
      // spray builds its bloom and its climb at any rate of fire; absent, it settles every frame, as before.
      spread: w.spread && typeof w.spread === 'object' ? { base: w.spread.base ?? 0, move: w.spread.move ?? 0, bloom: w.spread.bloom ?? 0, recover: w.spread.recover ?? 4, max: w.spread.max ?? 6, ...(w.spread.wait > 0 ? { wait: w.spread.wait } : {}) } : null,
      recoil: w.recoil && typeof w.recoil === 'object' ? { kick: w.recoil.kick ?? 0, recover: w.recoil.recover ?? 6, max: w.recoil.max ?? 6, ...(w.recoil.wait > 0 ? { wait: w.recoil.wait } : {}) } : null,
      bloomNow: 0, kickNow: 0,
      // FALLOFF (opt-in, metres): a round's damage holds to `from`, then thins in a line to `min` of itself at `to` and
      // past it (a burst for a corner hurts little across a hall). Without it a round deals the same at any range.
      falloff: w.falloff && typeof w.falloff === 'object' ? { from: w.falloff.from ?? 0, to: Math.max(w.falloff.to ?? 0, (w.falloff.from ?? 0) + 1e-3), min: w.falloff.min ?? 0.5 } : null,
      muzzleOffset: w.muzzleOffset || (w.hand === 'right' || w.hand === 'left' ? handMuzzle(w) : null),   // { f, r, u } body-frame gun tip (tracer/flash/launch origin; the cover check starts here)
      // HAND (opt-in `hand: 'right' | 'left'`): the gun held to that side of the body, its muzzle a shoulder's width off
      // the eye's line (handMuzzle) unless `muzzleOffset` says where. A shot clears a corner from the muzzle, so past an
      // edge on the gun's side the shooter fires with less of its body out (the right-hand peeker's advantage).
      hand: w.hand === 'right' || w.hand === 'left' ? w.hand : null,
      converge: w.converge === true,      // CONVERGE (opt-in): the round goes from the muzzle to the crosshair's point (an over-the-shoulder camera's)
      muzzleAlt: w.muzzleAlt || false,        // DUAL WIELD (alternate): flip the lateral muzzle each shot (two guns take turns)
      muzzleDual: w.muzzleDual || false,      // DUAL WIELD (simultaneous): fire BOTH guns each shot — the renderer mirrors the muzzle flash
      // A ROUND'S BLOW (opt-in): `blow` the joules a round carries (its gun's: arms-kit.js), `pellets` the shot it parts
      // into (a shotgun's); the shot's record carries them to what it stops on (rupa.js: the blows and the scars). Absent,
      // a round spends the world's own (rupa.shot), as before
      ...(w.blow > 0 ? { blow: w.blow } : {}), ...(w.pellets > 1 ? { pellets: Math.round(w.pellets) } : {}),
      // NO-FIRE-WHILE-BOOSTING (operator): heavy launchers (lob) + precise semi beams (the beam-rifle
      // class) can't be fired mid-thrust; auto suppression weapons (MG/vulcan) still stream. null →
      // the class default (w.auto — true for area autos, false for lob + semi beams); set explicitly
      // to override a single weapon either way.
      boostFire: w.boostFire ?? null,
      fxColor: w.fxColor ?? null,         // tracer/flash tint (renderer)
      fxScale: w.fxScale ?? null,         // effect base size (renderer)
      // A ROUND (opt-in, gameworld/rounds.js): a small arm's look on the page, `speed` (m/s) its streak's and `flash` (m) its
      // muzzle flash's length; absent, the renderer's bolt and burst at fxScale, as before
      ...(w.round && typeof w.round === 'object' ? { round: { speed: w.round.speed > 0 ? w.round.speed : 800, flash: w.round.flash > 0 ? w.round.flash : 0.12, ...(typeof w.round.look === 'string' ? { look: w.round.look } : {}) } } : {}),
      smokeTrail: w.smokeTrail ?? true,    // lob projectile smoke trail toggle (grenades opt out; bazookas keep it)
      // (`hitGap` s: a body its rounds hurt is spared them that long, a stream one hit; absent, not a byte)
      ...(w.hitGap > 0 ? { hitGap: w.hitGap } : {}),
      // A THROWN WEAPON (opt-in, throw.js: a hand grenade's { dur, release, clip? }; `ai`, a foe's throw, mind.js: its mind
      // winds the throw before the round leaves, as a pilot's press does) and what its round does where it goes off
      // (opt-in `effect`: 'frag' hurts, the default; 'stun' knocks out what sees it; 'chaff' jams radios and radars round
      // it, its `jam` { r (m), for (s) }); absent, a lob as before
      ...(w.throw && typeof w.throw === 'object' ? { throw: { dur: w.throw.dur > 0 ? w.throw.dur : 1, release: Math.min(0.95, Math.max(0, w.throw.release ?? 0.5)), ...(w.throw.clip ? { clip: true } : {}), ...(w.throw.ai ? { ai: true } : {}) } } : {}),
      ...(w.effect === 'stun' || w.effect === 'chaff' || w.effect === 'frag' ? { effect: w.effect } : {}),
      ...(w.jam && typeof w.jam === 'object' ? { jam: { r: w.jam.r > 0 ? w.jam.r : 15, for: w.jam.for > 0 ? w.jam.for : 15 } } : {}),
      reticleDist: w.reticleDist ?? null, // how far ahead the crosshair marks the aim point (renderer)
      sfx: w.sfx && typeof w.sfx === 'object' ? w.sfx : null,   // per-weapon SFX cues { shot?, hit?, reload? } — the audio channel prefers these over the world-level ones (a beam rifle and a machine gun sound different)
      // ENERGY weapons (V78 beam-rifle spike): an ammo-like heat budget that passively recovers. A
      // shot spends energyCost; if that spend empties the pool the weapon overheat-locks until the
      // pool refills to energyUnlockFrac (default full). This rides tickWeapon so it cools while stowed.
      energyMax: Number.isFinite(w.energyMax ?? w.energy) && (w.energyMax ?? w.energy) > 0 ? (w.energyMax ?? w.energy) : 0,
      energyCost: Number.isFinite(w.energyCost) ? w.energyCost : 0,
      energyRegen: Number.isFinite(w.energyRegen) ? w.energyRegen : 0,
      energyOverheatRegen: Number.isFinite(w.energyOverheatRegen) ? w.energyOverheatRegen : null,
      energyUnlockFrac: Number.isFinite(w.energyUnlockFrac) ? w.energyUnlockFrac : 1,
      chargeTime: Number.isFinite(w.chargeTime) && w.chargeTime > 0 ? w.chargeTime : 0,
      chargedEnergyCost: Number.isFinite(w.chargedEnergyCost) ? w.chargedEnergyCost : null,
      // R14 projectile params (lob only): a round spawned into state.projectiles, integrated + burst
      // by stepProjectiles. A grenade is a high lobAngle + high gravity arc; a bazooka is lobAngle 0 +
      // low gravity + high speed (fast, nearly flat). splashRadius drives the burst's poise-break reach.
      projectileSpeed: w.projectileSpeed ?? 60,   // launch speed along the (lob-tilted) aim, world u/s
      projectileGravity: w.projectileGravity ?? 30,   // downward accel, u/s^2 (high = arcs; low = flat)
      lobAngle: w.lobAngle ?? 0,          // deg the launch aim tilts UP from the look direction (the lob)
      splashRadius: w.splashRadius ?? 0,  // burst poise-break/damage reach; the direct hit is the d~0 case
      projRadius: w.projRadius ?? 0.5,    // the round's own collision radius (added to a target's radius)
      // (opt-in: a round that flies on over and under z = 0, `noGround`, as a buster's does: a side map's floors are its
      // colliders, below z = 0 as often as above; and one that passes through its own team's bodies, `passTeam`: a foe's
      // round flies through the foes before it. Absent, as every round always was)
      ...(w.noGround ? { noGround: true } : {}), ...(w.passTeam ? { passTeam: true } : {}),
      armTime: w.armTime ?? 0.06,         // sec before the round can burst (so it clears the muzzle/owner)
      fuse: w.fuse ?? 4,                  // sec max flight before it bursts wherever it is
      // DRAG (opt-in, 1/m): a shell's quadratic drag constant (½ρ·Cd·A / m): dv/dt = −k·|v|·v, a round slowing along its
      // flight (a long rod hardly, a fat shell more); absent, a round flies on gravity alone, as before
      ...(w.projectileDrag > 0 ? { projectileDrag: w.projectileDrag } : {}),
      // PROXIMITY FUZE (bazooka QoL, 2026-08-06): the round DETONATES when it passes within this
      // distance of a hittable body — a near-miss bursts beside the target and the splash catches
      // it, instead of sailing past. 0 (default) = contact-only, byte-identical.
      proximity: Number.isFinite(w.proximityRadius) && w.proximityRadius > 0 ? w.proximityRadius : 0,
      // (`loaded`: a weapon carried with fewer rounds in it than it holds, a gun bought empty; absent, full)
      ammo: Number.isFinite(w.loaded) ? Math.max(0, Math.min(magazine, Math.round(w.loaded))) : magazine, cooldownT: 0, reloading: false, reloadT: 0, prevFire: false, shots: 0,
      burstLeft: 0,                       // rounds still owed to the current trigger pull
      // WIND-UP (opt-in, a foe's gun: `windup` s): how long its trigger has been meant (`windT`); see stepWeapon
      ...(w.windup > 0 ? { windup: w.windup, windT: 0 } : {}),
      energy: Number.isFinite(w.energyMax ?? w.energy) && (w.energyMax ?? w.energy) > 0 ? (w.energyMax ?? w.energy) : 0,
      energyLock: false,
      charging: false, chargeT: 0, chargeFrac: 0, chargeReady: false, chargeCount: 0, chargedShots: 0,
      ...(w.knock ? { knock: w.knock } : {}),   // its kinetic and impact energy (knock.js: knockback apart from damage)
      // a DRAW (a bow's: `early: 'none'`): a charge let go before it is ready looses nothing, where a charge shot's tap
      // fires its pellet; INFINITE (`infinite: true`, a stylish game's pistols): its rounds never run out. Absent, no field
      ...(w.early === 'none' ? { early: 'none' } : {}), ...(w.infinite === true ? { infinite: true } : {}),
    };
  }

  function cancelWeaponCharge(w) {
    if (!w || !w.charging) return;
    w.charging = false; w.chargeT = 0; w.chargeFrac = 0; w.chargeReady = false;
  }

  // tickWeapon(w, dt) — advance a weapon's PASSIVE timers: the shot cooldown and the reload.
  // R20.3 (operator: "reloading is ongoing even if the weapon is not being used"): stepWorld runs
  // this for EVERY weapon an entity carries — all loadout slots, not just the active fist — every
  // frame, staggered or not. The autoloader is machinery, not attention: a magazine keeps
  // refilling and a bazooka's 5s cooldown keeps draining while the weapon is stowed on a switch,
  // while a melee slot has the fist, and while the suit is reeling. (Supersedes the R7 "mid-reload
  // state freezes while switched away" behavior.) Also arms the auto-reload on an empty stowed
  // magazine, so a weapon emptied and immediately switched away still refills.
  function tickWeapon(w, dt) {
    if (!w) return;
    if (w.cooldownT > 0) w.cooldownT = Math.max(0, w.cooldownT - dt);
    // (a `wait`: the time since the last round, `restT`, kept only for a weapon that has one)
    if (w.restT != null) w.restT += dt;
    if (w.spread && w.bloomNow > 0 && !(w.spread.wait > 0 && w.restT < w.spread.wait)) w.bloomNow = Math.max(0, w.bloomNow - w.spread.recover * dt);
    if (w.recoil && w.kickNow > 0 && !(w.recoil.wait > 0 && w.restT < w.recoil.wait)) w.kickNow = Math.max(0, w.kickNow - w.recoil.recover * dt);
    if (w.energyMax > 0) {
      const rr = w.energyLock ? (w.energyOverheatRegen ?? w.energyRegen) : w.energyRegen;
      if (rr > 0) w.energy = Math.min(w.energyMax, (w.energy ?? w.energyMax) + rr * dt);
      if (w.energyLock && w.energy >= w.energyMax * Math.max(0, Math.min(1, w.energyUnlockFrac))) {
        w.energy = Math.min(w.energyMax, w.energy);
        w.energyLock = false;
      }
    }
    if (w.ammo <= 0 && !w.reloading && w.reserve !== 0) { w.reloading = true; w.reloadT = w.reload; w.burstLeft = 0; }
    if (w.reloading) {
      w.reloadT -= dt;
      if (w.reloadT <= 0) {
        const take = w.reserve == null ? w.magazine : Math.min(w.magazine, w.reserve);
        w.ammo = take; w.reloading = false; w.reloadT = 0;
        if (w.reserve != null) w.reserve -= take;
      }
    }
  }

  // Resolve one shot: ray from the eye along heading/pitch, cone test against every
  // hittable target (nearest wins). A target's own angular radius widens the ring, so
  // "the reticle sits on the target" reads as a hit. Returns 'core' | 'assist' | 'miss'.
  // Passive timers (cooldownT / reload) tick in tickWeapon, world-side — this only READS them.
  function stepWeapon(e, input, dt, state) {
    if (e.weapon && e.weapon.spread) { const lp = e.weapon._lpNext; e.weapon._lp = lp; e.weapon._lpNext = [e.transform.pos[0], e.transform.pos[1]]; }
    const w = e.weapon;
    if (!w) return;
    if (w.reloading) {
      cancelWeaponCharge(w);
      w.prevFire = !!input.fire;
      return;                              // no firing mid-reload
    }
    if (w.energyMax > 0 && w.energyLock) {
      cancelWeaponCharge(w);
      w.prevFire = !!input.fire;
      return;                              // overheat lock: no firing until the energy pool refills
    }
    // SWITCH READY-TIME (2026-07-28): a freshly-switched weapon holds fire for ~1s (armSwitchReady).
    // Checked AFTER the reload guard, so it "doesn't count when reloading" — a reload already blocks,
    // and the two windows just overlap; it's the ACT of switching, not the reload, that arms this.
    if ((e.readyT || 0) > 0) {
      cancelWeaponCharge(w);
      w.prevFire = !!input.fire;
      return;
    }
    // NO-FIRE-WHILE-BOOSTING (operator): a thrusting suit can't line up a bazooka or beam-rifle shot.
    // `e.boosting` is settled by the movement rule earlier this frame (pilot + ai). Auto suppression
    // weapons (MG / vulcan, fireClass 'area') keep streaming; lob + semi beams hold fire until the
    // thrust ends. A committed burst simply pauses and resumes off-boost (cooldownT still ticks).
    // WIND-UP (opt-in, `windup` s: a foe's gun, so every shot is SEEN coming): the trigger must be meant that long (held,
    // or pulled on alternate frames as a foe's move works it) before a round leaves, its tell rising the while (tell.js);
    // meant no longer, the wind-up starts again; a volley in flight is never held. The frame it is wound, the trigger
    // counts as pulled afresh. Absent, every shot as before
    if (w.windup > 0 && !(w.burstLeft > 0)) {
      const meant = !!input.fire || !!w.prevFire, was = w.windT || 0;
      w.windT = meant ? was + dt : 0;
      if (w.windT < w.windup) { w.prevFire = !!input.fire; return; }
      if (was < w.windup) w.prevFire = false;
    }
    const fireHeld = !!input.fire;
    const edge = fireHeld && !w.prevFire;
    const release = !fireHeld && !!w.prevFire;
    const energyReady = !(w.energyMax > 0) || w.energy > 0;
    const canBoostFire = w.boostFire != null ? w.boostFire : w.auto;
    if (e.boosting && !canBoostFire) {
      // CHARGE-THROUGH-BOOST (operator 2026-08-06, taisa + mk2 rifles): thrust no longer wipes a
      // charge. While boosting, a held charge keeps ACCUMULATING and a fresh press still STARTS
      // one — both flows fall to the charge block below, whose hold/start branches return before
      // any round leaves. A COMPLETED charge released mid-boost fires its stun bolt — that one
      // deliberate shot is exempt from the doctrine. Anything else (an uncharged release, a
      // plain semi/lob pull, a paused burst) still can't fire while thrusting; the uncharged
      // mid-boost release drops its partial charge like any interrupted tap.
      const chargeFlow = w.chargeTime > 0 && !w.auto
        && ((w.charging && fireHeld)
          || (edge && w.cooldownT <= 0 && w.burstLeft <= 0 && w.ammo > 0 && energyReady)
          || (w.charging && release && w.chargeReady));
      if (!chargeFlow) {
        cancelWeaponCharge(w);
        w.prevFire = fireHeld;
        return;
      }
    }
    let forcedShot = false, chargedShot = false;
    if (w.chargeTime > 0 && !w.auto) {
      if (w.charging && fireHeld) {
        w.chargeT = Math.min(w.chargeTime, (w.chargeT || 0) + dt);
        w.chargeFrac = Math.max(0, Math.min(1, w.chargeT / w.chargeTime));
        w.chargeReady = w.chargeFrac >= 1;
        w.prevFire = true;
        return;
      }
      if (w.charging && release) {
        chargedShot = !!w.chargeReady;
        cancelWeaponCharge(w);
        // A COMPLETED charge fires the single charged bolt (forced). An UNCHARGED release is an
        // ordinary trigger pull: open the volley below, so a tap on a BURST rifle (taisa 3-burst)
        // still rips its full string — charge only rides a full hold. Burst-1 weapons behave
        // exactly as the old forced single (same gates, one round, same cooldown arm).
        if (chargedShot) forcedShot = true;
        else if (w.early === 'none') { w.prevFire = fireHeld; return; }   // (a draw let go too soon: nothing loosed)
        else if (w.cooldownT <= 0 && w.burstLeft <= 0 && w.ammo > 0 && energyReady) w.burstLeft = w.burst;
      } else if (edge && w.cooldownT <= 0 && w.burstLeft <= 0 && w.ammo > 0 && energyReady) {
        w.charging = true; w.chargeT = 0; w.chargeFrac = 0; w.chargeReady = false; w.chargeCount = (w.chargeCount || 0) + 1;
        w.prevFire = true;
        return;
      } else if (w.burstLeft <= 0) {
        // idle (not charging, no pending rounds) → nothing to do. A LIVE volley falls through
        // instead: the burst a tap opened keeps self-firing on the frames after the release.
        w.prevFire = fireHeld;
        return;
      }
    }
    w.prevFire = fireHeld;
    const shotImpact = chargedShot ? (w.chargedImpact ?? w.impact ?? 0) : (w.impact || 0);
    const shotRange = chargedShot ? w.range * (w.chargedRangeMul || 1) : w.range;   // the charged bolt reaches further
    // OVERDRIVE (a status, the cast's `status { is: 'overdrive' }`: an ultimate's): its rounds hit `OVERDRIVE` times as hard
    const shotDamage = (chargedShot ? (w.chargedDamage ?? w.damage ?? 0) : (w.damage || 0)) * (e.statuses && e.statuses.overdrive ? OVERDRIVE : 1);
    // a semi trigger pull OPENS a burst of `burst` rounds; the pending rounds then fire
    // themselves at burstRof regardless of the trigger (a burst commits — see initWeapon).
    if (!w.auto && !forcedShot && edge && w.cooldownT <= 0 && w.burstLeft <= 0 && w.ammo > 0) w.burstLeft = w.burst;
    const want = energyReady && w.ammo > 0 && w.cooldownT <= 0 && (forcedShot || (w.auto ? !!input.fire : w.burstLeft > 0));
    if (want) {
      if (!w.infinite) w.ammo -= (chargedShot && w.chargedAmmoCost) ? Math.min(w.chargedAmmoCost, w.ammo) : 1;
      w.shots += 1;
      if ((w.spread && w.spread.wait > 0) || (w.recoil && w.recoil.wait > 0)) w.restT = 0;   // the trigger's rest starts again (a weapon with a `wait`)
      if (w.energyMax > 0) {
        const ec = chargedShot ? (w.chargedEnergyCost ?? w.energyCost ?? 0) : (w.energyCost || 0);
        w.energy = Math.max(0, (w.energy ?? w.energyMax) - ec);
        if (w.energy <= 0) { w.energy = 0; w.energyLock = true; w.burstLeft = 0; }
      }
      if (chargedShot) w.chargedShots = (w.chargedShots || 0) + 1;
      const mst = matchStat(state, e.id);
      if (mst) mst.shots += 1;   // score screen: every ranged round fired (accuracy denominator)
      breakGuards(e);   // a round leaving spends any protection (spawn shield / wake guard / dodge i-frames)
      if (!w.auto && !forcedShot) w.burstLeft -= 1;
      if (w.windup > 0 && !(w.burstLeft > 0)) w.windT = 0;   // (the volley out: the next is wound up again)
      w.cooldownT = w.auto ? 1 / (w.rof || 10)
        : (w.burstLeft > 0 ? 1 / (w.burstRof || 8) : (w.cooldown || 0.5));
      const t = e.transform;
      let origin = [t.pos[0], t.pos[1], t.pos[2] + w.eye];
      // muzzle world point: the gun tip (body-frame offset), else the eye — the launch/tracer origin.
      // DUAL WIELD (muzzleAlt): a two-pistol slot shares one magazine but the two guns TAKE TURNS —
      // the lateral (right) offset flips sign each shot, so the tracer/flash alternates left↔right hand.
      const mo = w.muzzleOffset, hf = fwdXY(t.heading), hr = rightXY(t.heading);
      const rMul = (mo && w.muzzleAlt && (w.shots % 2 === 0)) ? -1 : 1;
      // AIM IN HAND (opt-in `input.aim`: { from, dir }, a headset's held muzzle or its controller's ray, channels/xr.js): the
      // round leaves from there along it, the body's heading and pitch aside. Absent ⇒ the muzzle and the aim below
      const held = input.aim && Array.isArray(input.aim.from) && Array.isArray(input.aim.dir) ? input.aim : null;
      const from = held ? held.from.slice() : mo
        ? [t.pos[0] + hf[0] * (mo.f || 0) + hr[0] * (mo.r || 0) * rMul, t.pos[1] + hf[1] * (mo.f || 0) + hr[1] * (mo.r || 0) * rMul, t.pos[2] + (mo.u != null ? mo.u : w.eye)]
        : origin.slice();
      // the aim's base: the body's heading and pitch, or (CONVERGE, opt-in `weapon.converge`: an over-the-shoulder
      // camera's) the line from the muzzle to the point under the crosshair, the round leaving from the muzzle
      let baseH = t.heading, baseP = t.pitch || 0;
      const conv = w.converge && !held ? crosshairPoint(e, state, shotRange) : null;
      if (held) {
        const d = held.dir, L = Math.hypot(d[0], d[1], d[2]) || 1e-6;
        baseH = Math.atan2(d[1], d[0]); baseP = Math.asin(clamp(d[2] / L, -1, 1)); origin = from.slice();
      } else if (conv && w.fireClass === 'lob') {
        // A LAUNCHED ROUND THROUGH THE CROSSHAIR: from the muzzle at its speed, the low arc that passes the point under
        // the crosshair (straight at it without gravity); past its reach, the farthest arc (45°) toward it
        const L = lobAim(from, conv, w.projectileSpeed || 60, w.projectileGravity || 0);
        baseH = L[0]; baseP = L[1]; origin = from.slice();
      } else if (conv) {
        // WHAT IS SEEN IS HIT: the round is resolved along the crosshair's own ray, from the shooter's depth on it (its
        // cone and its climb round that ray), so it lands under the crosshair at every range, and the muzzle's line to
        // what the ray meets is what cover is read on (below). Down the muzzle's own line to the crosshair's point, a
        // body beside the crosshair was hit and the round struck off it, by the camera's offset from the hand.
        const R = e.crosshairRay;
        baseH = Math.atan2(R.d[1], R.d[0]); baseP = Math.asin(clamp(R.d[2], -1, 1)); origin = R.S.slice();
      }
      let aim = fwd3(baseH, baseP);
      // SPREAD and RECOIL: the round's own direction off the aim (the cone it leaves in, the climb of a spray)
      if (w.spread || w.recoil) {
        const run = w._lp ? Math.min(1, Math.hypot(t.pos[0] - w._lp[0], t.pos[1] - w._lp[1]) / Math.max(dt, 1e-6) / MOVE_REF) : 0;
        const cone = w.spread ? Math.min(w.spread.max, w.spread.base + w.spread.move * run + w.bloomNow) : 0;
        const u1 = hash01(e.id, 2 * w.shots), u2 = hash01(e.id, 2 * w.shots + 1), rr = cone * Math.sqrt(u2), th = u1 * 2 * Math.PI;
        aim = fwd3(baseH + rr * Math.cos(th) * DEG, baseP + (rr * Math.sin(th) + w.kickNow) * DEG);
        w.lastCone = cone;
        if (w.spread) w.bloomNow = Math.min(w.spread.max, w.bloomNow + w.spread.bloom);
        if (w.recoil) w.kickNow = Math.min(w.recoil.max, w.kickNow + w.recoil.kick);
      }
      if (w.fireClass === 'lob') {
        // LAUNCH a travelling round (R14) instead of resolving a hitscan cone. The launch aim tilts
        // UP by lobAngle° (the arc); velocity = that direction · projectileSpeed. stepProjectiles
        // integrates it under gravity and adjudicates the burst. lastShot carries to:null so the
        // hitscan fx channel draws nothing — the projectile channel owns lob visuals.
        const la = conv ? 0 : (w.lobAngle || 0) * Math.PI / 180;
        // (a gun's dispersion: the seeded cone above, when the weapon has one, carried by the round; absent, as aimed)
        const dir = w.spread ? fwd3(Math.atan2(aim[1], aim[0]), Math.asin(clamp(aim[2], -1, 1)) + la) : fwd3(baseH, baseP + la);
        const sp = w.projectileSpeed || 60;
        state.projectiles.push({
          id: 'proj-' + (state.projSeq++), owner: e.id,
          pos: from.slice(), vel: [dir[0] * sp, dir[1] * sp, dir[2] * sp],
          gravity: w.projectileGravity || 0, splashRadius: w.splashRadius || 0, projRadius: w.projRadius || 0.5, prox: w.proximity || 0,
          // (a charged round carries the charge's damage, a bow's arrow drawn full; any other the weapon's own)
          damage: chargedShot ? shotDamage : (w.damage || 0), impact: shotImpact, born: state.time, age: 0, armTime: w.armTime || 0, fuse: w.fuse || 4, ...(w.projectileDrag ? { drag: w.projectileDrag } : {}),
          fxColor: w.fxColor ?? null, fxScale: w.fxScale ?? null, smokeTrail: w.smokeTrail !== false, ...(w.knock ? { knock: w.knock } : {}), ...(w.hitGap > 0 ? { hitGap: w.hitGap } : {}),
          ...(w.round && w.round.look ? { look: w.round.look } : {}), ...(w.effect ? { effect: w.effect } : {}), ...(w.jam ? { jam: { ...w.jam } } : {}),          ...(w.noGround ? { noGround: true } : {}), ...(w.passTeam ? { passTeam: true } : {}),
        });
        e.lastShot = { mode: 'launch', t: state.time, from, to: null, charged: chargedShot };
      } else {
        const coreR = w.coreAngle * Math.PI / 180, assistR = w.assistAngle * Math.PI / 180;
        let best = null, friendHit = null;   // friendHit = nearest ALLY the ray passes through (staggered, never a damage target)
        for (const tg of state.entities) {
          if (tg === e || tg.invincible || !(tg.body && tg.body.hittable)) continue;   // i-frames (dodge / getup) take no hits
          const friendly = e.team && tg.team && tg.team === e.team;   // TEAM: friendly fire off — allies pass through, but stagger
          const v = sub(tg.transform.pos, origin);
          const d = Math.hypot(v[0], v[1], v[2]);
          if (d < 1e-3 || d > shotRange) continue;
          let mode = null, hd = d;
          if (tg.body.egg) {
            // R19 CORE = the aim ray actually passing THROUGH the tilted egg (fair — aim at the body).
            const te = hitEgg(origin, aim, tg);
            if (te != null && te <= shotRange) { mode = 'core'; hd = te; }
            else if (w.fireClass === 'area') {
              // the MG assist ring stays ITS OWN thing: the outer angular ring, sized off the egg's width.
              const ang = Math.acos(clamp((v[0] * aim[0] + v[1] * aim[1] + v[2] * aim[2]) / d, -1, 1));
              if (ang <= assistR + Math.atan(tg.body.egg.a / d)) mode = 'assist';
            }
          } else {
            // legacy isotropic sphere (unchanged for any body without an egg → byte-identical).
            const ang = Math.acos(clamp((v[0] * aim[0] + v[1] * aim[1] + v[2] * aim[2]) / d, -1, 1));
            const subtend = Math.atan((tg.body.radius || 0.5) / d);   // the target's angular size widens the ring
            if (ang <= coreR + subtend) mode = 'core';
            else if (w.fireClass === 'area' && ang <= assistR + subtend) mode = 'assist';
          }
          if (friendly) {
            // an ally is never a damage candidate, but the beam PASSES THROUGH it — record the nearest
            // ally on the ray (clear of cover) so it can be STAGGERED after the scan (no block, no hurt).
            if (mode && !sightBlocked(from, tg.transform.pos, state.colliders) && (!friendHit || hd < friendHit.d)) friendHit = { d: hd, tg };
            continue;
          }
          // COVER: a solid box on the muzzle→target sightline eats the shot (the same colliders that
          // block movement). Checked only for a would-be hit, so it costs nothing on a clean lane. An egg is
          // traced to where the ray enters it (a head over a low wall is hit; the legs behind it are not); a
          // legacy sphere to its centre.
          const hitAt = tg.body.egg && mode === 'core' ? [origin[0] + aim[0] * hd, origin[1] + aim[1] * hd, origin[2] + aim[2] * hd] : tg.transform.pos;
          if (mode && (sightBlocked(from, hitAt, state.colliders) || (conv && sightBlocked(origin, hitAt, state.colliders)))) mode = null;
          if (mode && (!best || hd < best.d)) best = { mode, d: hd, id: tg.id, tg };
        }
        // TEAM friendly stagger: rock the nearest ally the beam passed through (no damage), provided the
        // beam reached them before whatever it actually hit — a strong round staggers, a light one chips.
        if (friendHit && (!best || friendHit.d <= best.d) && shotImpact > 0 && Number.isFinite(friendHit.tg.poise) && friendHit.tg.staggerT == null) {
          friendHit.tg.poise -= shotImpact * boostStunFactor(friendHit.tg);
          if (friendHit.tg.poise <= 0) armReaction(friendHit.tg, 'stagger');
        }
        if (best) {
          const tg = best.tg;
          // ANATOMICAL impact point (2026-08-13): the hit lands where the aim ray meets the target,
          // `best.d` along the ray — the egg-entry point for a core hit (chest/torso for center-mass),
          // NOT the target's FEET origin (`transform.pos`, z≈0), which made every impact fx + beam bolt
          // terminate at the legs. Purely the visual/impact anchor (damage/poise are unchanged below).
          const hitPt = [origin[0] + aim[0] * best.d, origin[1] + aim[1] * best.d, origin[2] + aim[2] * best.d];
          e.lastShot = { mode: best.mode, targetId: best.id, t: state.time, from, to: hitPt, charged: chargedShot, ...(w.blow ? { blow: w.blow } : {}), ...(w.pellets ? { pellets: w.pellets } : {}) };
          tg.hitFlash = state.time; tg.hits = (tg.hits || 0) + 1;
          tg.lastHitBy = e.id;   // match-layer attribution: the most recent hitter takes the kill credit
          // HEADSHOT (opt-in `weapon.headshot`, a multiplier): a core hit that enters the egg in its top HEAD_BAND is to the
          // head. What a hit dealt is kept for the cast's hit fact (`dmg`, `head`), so the bus can take it from an hp of its own
          const egg = tg.body.egg, head = !!(w.headshot > 1 && egg && best.mode === 'core' && hitPt[2] >= tg.transform.pos[2] + (Number.isFinite(egg.cz) ? egg.cz : egg.c) + egg.c * HEAD_BAND);
          const fo = w.falloff, far = fo ? (best.d <= fo.from ? 1 : best.d >= fo.to ? fo.min : 1 - ((1 - fo.min) * (best.d - fo.from)) / (fo.to - fo.from)) : 1;
          const dealt = shotDamage * (head ? w.headshot : 1) * far;
          tg.lastHitDmg = dealt; tg.lastHitHead = head; tg.lastHitDmgN = tg.hits;   // whose hit it was: the count it was dealt at
          // a kit's ultimate charges on the hits its holder lands (mind.js kitStep)
          if (e.rule && e.rule.kit && e.rule.kit.ultimate) e.kitCharge = Math.min(100, (e.kitCharge || 0) + (e.rule.kit.ultimate.per ?? 5));
          if (mst) mst.hits += 1;   // score screen: the round connected (a shield catch still counts on-target)
          // R19: a frontal shield EATS the shot (drains its HP by the shot's damage, no hp/poise; a
          // break staggers). Shield HP is in hp points, so a 100-hp shield takes ~5 damage-20 rifle hits.
          if (absorbShield(tg, origin, dealt, state)) {
            /* absorbed by the shield */
          } else {
          // damage is just numbers: chip hp (floored at 0; the target survives at 0 for this spike).
          if (tg.body && Number.isFinite(tg.body.hp)) {
            const hp0 = tg.body.hp;
            tg.body.hp = Math.max(0, tg.body.hp - comboDamage(tg, dealt));
            if (mst) mst.dmg += hp0 - tg.body.hp;   // hull damage actually dealt (overkill clamped away)
          }
          // poise is the mechanic: chip it, and when it BREAKS (<=0) the target STAGGERS — a rooted
          // lurch (stepReaction plays the `stagger` clip and blocks its verbs until it recovers). Poise
          // refills to max on the break so it is a threshold, not a drain; hits mid-stagger don't re-trigger.
          // A killing shot (hp floored) floors it regardless (armReaction's kill override → downed)
          // — checked SEPARATELY from the poise chip (arena M1 fix): a low-impact round can kill
          // without breaking poise, and the old else-if left such a target standing at 0 hp.
          if (Number.isFinite(tg.poise) && tg.staggerT == null && shotImpact > 0) {
            tg.poise -= shotImpact * boostStunFactor(tg);   // R23 boost armor halves the chip while boosting
            if (tg.poise <= 0) armReaction(tg, 'stagger');
          }
          if (tg.body && Number.isFinite(tg.body.hp) && tg.body.hp <= 0) {
            armReaction(tg, 'stagger');   // kill → downed even without a poise break
          }
          if (w.knock && E.knockHit) E.knockHit(state, tg, e, w.knock, aim);   // its kinetic along the shot (knock.js)
          }
        } else {
          // miss (or blocked by cover): stop the tracer AT the wall if the aim ray hits one, else fly to range.
          const far = [origin[0] + aim[0] * shotRange, origin[1] + aim[1] * shotRange, origin[2] + aim[2] * shotRange];
          let to;
          if (conv) {
            // (converged: where the crosshair's ray meets a wall, else its range; and short of it where the muzzle's line
            // to that point meets cover first)
            const wc = cutT(origin, far, state.colliders), P = wc != null ? lerp3(origin, far, wc) : far, L = Math.hypot(P[0] - from[0], P[1] - from[1], P[2] - from[2]) || 1;
            const Pn = [P[0] - (P[0] - from[0]) * 0.02 / L, P[1] - (P[1] - from[1]) * 0.02 / L, P[2] - (P[2] - from[2]) * 0.02 / L], wm = cutT(from, Pn, state.colliders);
            to = wm != null ? lerp3(from, Pn, wm) : P;
          } else { const wt = cutT(from, far, state.colliders); to = wt != null ? lerp3(from, far, wt) : far; }
          e.lastShot = { mode: 'miss', t: state.time, from, to, charged: chargedShot, ...(w.blow ? { blow: w.blow } : {}), ...(w.pellets ? { pellets: w.pellets } : {}) };
        }
      }
    }
    if (w.ammo <= 0 && !w.reloading && w.reserve !== 0) { w.reloading = true; w.reloadT = w.reload; }   // auto-reload on empty
  }

  // stepProjectiles(state, dt) — advance every in-flight round (R14) and adjudicate its BURST. A round
  // is a plain record in state.projectiles (spawned by stepWeapon's lob branch); this integrates it
  // under gravity and bursts it on the FIRST of: a hittable contact (after armTime, so it clears the
  // owner's own muzzle), the ground plane (z<=0), or its fuse. A burst is an UNCONDITIONAL poise-break
  // on every hittable within splashRadius (owner excluded) — the direct hit is just the d~0 splash case,
  // so "staggers on hit AND on splash" is one path. Pure + deterministic (fixed dt Euler → identical
  // arcs/bursts), so it replays byte-identical and tests headless. Bursts push an fx record the renderer
  // reads; the list is trimmed to the last ~1s so it never grows unbounded.
  function stepProjectiles(state, dt) {
    const ps = state.projectiles;
    if (ps && ps.length) {
      for (let i = ps.length - 1; i >= 0; i -= 1) {
        const p = ps[i];
        p.age += dt;
        const prev = [p.pos[0], p.pos[1], p.pos[2]];   // travel segment start (for the wall-hit test)
        if (p.homing) steerHoming(state, p, dt);   // a missile (stepMissiles) turns toward its target
        // (a shell's drag, opt-in: the speed shed along the velocity this step, v / (1 + k·|v|·dt), stable at any step)
        if (p.drag) { const f = 1 / (1 + p.drag * Math.hypot(p.vel[0], p.vel[1], p.vel[2]) * dt); p.vel[0] *= f; p.vel[1] *= f; p.vel[2] *= f; }
        p.vel[2] -= (p.gravity || 0) * dt;
        p.pos[0] += p.vel[0] * dt; p.pos[1] += p.vel[1] * dt; p.pos[2] += p.vel[2] * dt;
        let hitId = null;
        if (p.age >= (p.armTime || 0)) {
          // CONTACT vs the tall EGG column (not a feet-point ball — a flat shell flies at body
          // height), SWEPT along this tick's whole travel segment: a fast bazooka round crosses a
          // suit's egg width in ONE fixed step, so a single end-point sample can tunnel straight
          // through a target that walked onto the line (real since the R20 ai hunters move).
          // Deterministic sub-sampling at half the target's lateral radius, capped; the burst
          // centers on the CONTACT sample, not the overshot step end.
          // PROXIMITY FUZE (p.prox > 0): the detection radius is padded by the fuze distance, so
          // the round bursts as it PASSES a body — the burst point is the near-miss sample and
          // the (larger) splash reaches the target. Contact rounds keep the bare radius.
          const segLen = Math.hypot(p.pos[0] - prev[0], p.pos[1] - prev[1], p.pos[2] - prev[2]);
          const detR = (p.projRadius || 0) + (p.prox || 0);
          const passT = p.passTeam && state.byId && state.byId[p.owner] ? state.byId[p.owner].team : null;   // (a round through its own team)
          // (a WARD, an asset defended (body.ward): the foes' to hit; a round of the pilot's side, teamless, goes through it)
          const sideW = !(state.byId && state.byId[p.owner] && state.byId[p.owner].team);
          for (const tg of state.entities) {
            if (tg.id === p.owner || tg.invincible || !(tg.body && tg.body.hittable)) continue;   // i-frames take no hits
            if (passT && tg.team === passT) continue;
            if (sideW && tg.body.ward) continue;
            if (p.pierced && p.pierced[tg.id]) continue;   // (a PIERCING round strikes a body once and flies on: buster.js)
            const stepLen = Math.max(latR(tg) * 0.5, 1e-3);
            const n = Math.min(24, Math.max(1, Math.ceil(segLen / stepLen)));
            let hitPt = null;
            for (let k2 = 1; k2 <= n && !hitPt; k2++) {
              const pt = lerp3(prev, p.pos, k2 / n);
              let hit;
              if (tg.body.egg) hit = pointInEgg(pt, tg, detR);
              else { const v = sub(tg.transform.pos, pt); hit = Math.hypot(v[0], v[1], v[2]) <= (tg.body.radius || 0.5) + detR; }
              if (hit) hitPt = pt;
            }
            if (hitPt) { hitId = tg.id; p.pos[0] = hitPt[0]; p.pos[1] = hitPt[1]; p.pos[2] = hitPt[2]; break; }
          }
        }
        // COVER: the round bursts where its travel segment first crosses a solid box (a shell into a
        // wall detonates on the wall — its splash still catches anything hugging the far side within range),
        // or goes under the land (a rise between the gun and its mark: the world's ground, core.js landT; every
        // round, a `noGround` one too, which flies on over and under the flat plane z = 0 alone).
        let wall = false;
        if (p.age >= (p.armTime || 0)) {
          const wt = cutT(prev, p.pos, state.colliders);
          if (wt != null) { const hp = lerp3(prev, p.pos, wt); p.pos[0] = hp[0]; p.pos[1] = hp[1]; p.pos[2] = hp[2]; wall = true; }
        }
        const ground = !p.noGround && p.pos[2] <= 0;   // a missile (noGround) flies on over and under z = 0
        // (a PIERCING round, `pierced` its struck: a body met is struck and the round flies on; a wall, the ground or its
        // fuse ends it as any other's)
        if (hitId != null && p.pierced && !ground && !wall && p.age < (p.fuse || 4)) burstProjectile(state, p);
        else if (hitId != null || ground || wall || p.age >= (p.fuse || 4)) {
          if (ground) p.pos[2] = 0;
          burstProjectile(state, p);
          ps.splice(i, 1);
        }
      }
    }
    // trim spent burst fx records (renderer reads new ones each frame; they live ~1s)
    const bs = state.bursts;
    if (bs && bs.length) {
      for (let i = bs.length - 1; i >= 0; i -= 1) if (state.time - bs[i].t > 1) bs.splice(i, 1);
    }
    // melee clash records (the spark seam) trim on the same clock
    const cl = state.clashes;
    if (cl && cl.length) {
      for (let i = cl.length - 1; i >= 0; i -= 1) if (state.time - cl[i].t > 1) cl.splice(i, 1);
    }
  }

  // burstProjectile(state, p) — the AoE poise-break. Every hittable within splashRadius (owner excluded)
  // takes an unconditional stagger (refill poise + arm the lurch, like a melee connect) and `damage` off
  // hp. Emits a burst fx record for the renderer.
  function burstProjectile(state, p) {
    const R = Math.max(p.splashRadius || 0, p.projRadius || 0);
    // A STUN GRENADE: every body inside its reach with a clear line from it to the eyes is knocked out (knockout.js; a
    // world without it, staggered), nothing hurt. A CHAFF GRENADE: nothing hurt or knocked; its cloud jams round it for its
    // seconds (state.jams, E.jammedAt: no radio gets through from inside it, no radar reads inside it)
    if (p.effect === 'stun' || p.effect === 'chaff') {
      if (p.effect === 'stun') {
        const owner = state.byId && p.owner ? state.byId[p.owner] : null, at = [p.pos[0], p.pos[1], p.pos[2] + 0.3];
        for (const tg of state.entities) {
          if (tg.id === p.owner || tg.isCamera || tg.downed || tg.gone || tg.ko || !(tg.body && tg.body.hittable)) continue;
          if (owner && owner.team && tg.team && tg.team === owner.team) continue;
          const q = tg.transform.pos, eyes = [q[0], q[1], q[2] + (tg.body.egg ? (Number.isFinite(tg.body.egg.cz) ? tg.body.egg.cz : tg.body.egg.c) * 1.75 : 1.6)];
          if (Math.hypot(eyes[0] - at[0], eyes[1] - at[1], eyes[2] - at[2]) > R) continue;
          if (state.colliders && sightBlocked(at, eyes, state.colliders)) continue;
          tg.lastHitBy = p.owner; tg.hitFlash = state.time; tg.stunAt = state.time;
          if (E.knockOut) E.knockOut(state, tg, owner, 'stun'); else armReaction(tg, 'stagger');
        }
      } else {
        const t = state.time || 0, J = p.jam || { r: 15, for: 15 };
        state.jams = (state.jams || []).filter((j) => j.until > t).concat([{ at: p.pos.slice(), r: J.r, t0: t, until: t + J.for }]);
      }
      state.bursts.push({ seq: state.burstSeq++, pos: p.pos.slice(), t: state.time, radius: R, effect: p.effect, ...(p.look ? { look: p.look } : {}), ...(p.jam ? { jam: { ...p.jam } } : {}) });
      return;
    }
    const ownerTeam = state.byId && p.owner ? (state.byId[p.owner] && state.byId[p.owner].team) : null;   // TEAM: friendly-fire read
    for (const tg of state.entities) {
      if (tg.id === p.owner || tg.invincible || !(tg.body && tg.body.hittable)) continue;   // i-frames take no hits
      if (!ownerTeam && tg.body.ward) continue;   // (a ward: no blast of the pilot's side touches it)
      if (p.pierced && p.pierced[tg.id]) continue;
      // SPLASH catches a target whose EGG is within R of the burst (a direct hit is trivially inside).
      if (tg.body.egg) { if (!pointInEgg(p.pos, tg, R)) continue; }
      else { const v = sub(tg.transform.pos, p.pos); if (Math.hypot(v[0], v[1], v[2]) > R + (tg.body.radius || 0.5)) continue; }
      if (p.pierced) p.pierced[tg.id] = true;
      // (in a level with knockback the splash falls off with proximity, knock.js splashNear; else it is whole)
      const near = E.splashNear ? E.splashNear(state, p, tg, R) : 1, dmg = (p.damage || 0) * near, imp = (p.impact || 0) * near;
      // TEAM friendly stagger: an ally caught in the blast is ROCKED, not hurt — no hp/shield/attribution,
      // just the poise break (if not already reacting). Careless explosives cost tempo, never a team-kill.
      if (ownerTeam && tg.team && tg.team === ownerTeam) {
        if (Number.isFinite(tg.poise) && tg.staggerT == null) armReaction(tg, 'stagger');
        continue;
      }
      // (a round with a HIT GAP, `weapon.hitGap` s, a foe's breath: a body its owner's rounds hurt is spared them that long,
      // so a stream lands as one hit, not one a round; absent, every round as it always was)
      if (p.hitGap > 0) { const G = tg.roundGap || (tg.roundGap = {}); if (G[p.owner] != null && state.time - G[p.owner] < p.hitGap) continue; G[p.owner] = state.time; }
      tg.hitFlash = state.time; tg.hits = (tg.hits || 0) + (p.hitsAs || 1);   // a missile (hitsAs) counts as that many hits (what hp-pools and fail-on-death charge)
      // Count a direct hit or splash from this exact throw, never a stray shot.
      if (p.rock && tg.id === state.pilotId && state.byId[p.owner]?.conduitShot === p.id)
        state.byId[p.owner].conduitShot = null;
      tg.burstHitAt = state.time;   // (a burst's hurt, not a blow's: knockout.js leaves it a hurt)
      tg.lastHitBy = p.owner;   // match-layer attribution (the round remembers its shooter)
      tg.lastHitDmg = dmg; tg.lastHitHead = false; tg.lastHitDmgN = tg.hits;   // what the burst dealt, for the hit fact
      const mst = matchStat(state, p.owner);
      if (mst && !p.statHit) { p.statHit = true; mst.hits += 1; }   // one on-target credit per round, however wide the splash (accuracy stays ≤ 100%)
      // R19: a frontal shield eats the burst too (drains + a break staggers); a flank/rear burst bypasses.
      if (absorbShield(tg, p.pos, dmg, state)) continue;
      if (tg.body && Number.isFinite(tg.body.hp)) {
        const hp0 = tg.body.hp;
        tg.body.hp = Math.max(0, tg.body.hp - comboDamage(tg, dmg));
        if (mst) mst.dmg += hp0 - tg.body.hp;   // splash hull damage per caught target
      }
      // R23 BOOST ARMOR: a splash is a 100%-stun (worth a full poise bar) — normally an
      // UNCONDITIONAL stagger. Against a boosting suit with boost armor it becomes a scaled poise
      // CHIP instead (poiseMax × factor), so one bazooka shell no longer floors a boosting suit in
      // a single hit; a killing burst still floors (armReaction's kill override), and a suit with
      // no armor / not boosting keeps the classic unconditional break.
      // IMPACT-BURST (opt-in `weapon.impact` on a lob — the grenade): the burst is a poise CHIP of
      // `impact` (still scaled by boost armor), NOT a guaranteed break — so a lone grenade no longer
      // staggers; it softens poise and only floors an already-hit target. Bazookas carry no impact →
      // the classic unconditional break. A killing burst floors either way.
      const f = boostStunFactor(tg);
      const killed = tg.body && Number.isFinite(tg.body.hp) && tg.body.hp <= 0;
      if (killed) {
        armReaction(tg, 'stagger');
      } else if (p.impact > 0) {
        if (Number.isFinite(tg.poise) && tg.staggerT == null) {
          tg.poise -= imp * f;
          if (tg.poise <= 0) armReaction(tg, 'stagger');
        }
      } else if (f >= 1 || !(Number.isFinite(tg.poise) && tg.staggerT == null)) {
        armReaction(tg, 'stagger');   // ranged/splash always STAGGERS; only the back cleave topples
      } else {
        tg.poise -= tg.poiseMax * f;
        if (tg.poise <= 0) armReaction(tg, 'stagger');
      }
    }
    state.bursts.push({ seq: state.burstSeq++, pos: p.pos.slice(), t: state.time, radius: R, fxColor: p.fxColor, fxScale: p.fxScale, ...(p.knock ? { knock: p.knock, by: p.owner } : {}), ...(p.look ? { look: p.look } : {}) });
  }

  // R20.3: passive weapon timers tick for EVERY carried weapon, every frame — stowed loadout
  // slots keep reloading / cooling down, and a stagger doesn't pause the autoloader. (With a
  // loadout, e.weapon aliases a loadoutWeapons entry, so only one of the two paths runs.)
  // R20.5: the melee swing cooldown is the same kind of machinery — drains between swings,
  // through staggers, stows, and pilot transfers alike; so are the dodge recovery (2026-07-27)
  // and the switch ready-time (2026-07-28 — ticks even mid-reload, the windows overlap).
  E.registerEntityTimer('weapon-and-cooldowns', (e, dt) => {
    if (e.loadoutWeapons) { for (const lw of e.loadoutWeapons) tickWeapon(lw, dt); }
    else if (e.weapon) tickWeapon(e.weapon, dt);
    if (e.swingT == null && e.strikeCdT > 0) e.strikeCdT = Math.max(0, e.strikeCdT - dt);
    if (e.dodgeT == null && e.dodgeCdT > 0) e.dodgeCdT = Math.max(0, e.dodgeCdT - dt);
    if (e.readyT > 0) e.readyT = Math.max(0, e.readyT - dt);
  }, 10);

  // fire AFTER the rule (aim reads the updated heading/pitch). Input is GLOBAL, so an armed
  // pilotable suit only consumes the trigger while it IS the pilot — the vacated suit must
  // not drain its magazine (or land hits) every time the piloted one fires. An AI-ruled
  // entity fires from its OWN trigger (`e.aiFire`, the ai rule's decision) and NEVER from
  // the global input — the no-ghost-fire invariant kept in both directions. A DROPPING suit
  // can't fire (control is suppressed mid-air), so its spawn guard can't break until it lands.
  E.registerEntityAction('weapon', (e, input, dt, state, world, owns) => {
    const suppressed = owns.reaction || owns.drop;
    const firesForPilot = !e.pilotable || state.pilotId === e.id || E.seated(state, e);
    if (e.weapon && !suppressed && e.rule && e.rule.type === 'ai') stepWeapon(e, { fire: e.aiFire ? 1 : 0 }, dt, state);
    // (a moveset's hero, gameworld/combos.js: its sidearm on S, never mid-swing; L and H are its blades; a holster's
    // (`rule.holster`, combat-melee.js) only while drawn, on the click too)
    else if (e.weapon && !suppressed && e.tackleT == null && firesForPilot) stepWeapon(e, e.rule && e.rule.moveset ? { ...input, fire: (e.rule.holster ? e.gunOut && (input.special || input.fire) : input.special) && !input.mod && e.swingT == null && !e.guarding ? 1 : 0, ...(e.mvAim ? { aim: e.mvAim } : {}) } : input, dt, state);   // a tackle owns the body — no firing mid-charge
  }, 10);
  // MISSILES (opt-in `rule.missiles`: skyscape/dogfight.js): { count?, lockTime?, cone?, range?, speed?, turn?, damage?,
  // splash?, prox?, fuse?, cooldown?, flares?, flareTime?, flareAt?, hitsAs? } (`hitsAs`: the hits a burst counts). Each step the body's LOCK builds on the hittable foe nearest
  // its aim axis (within `cone`° and `range`; a teamless pilot locks only a teamed body, a team never its own), held
  // for `lockTime` s to lock. The trigger (the pilot's input.missile press edge; a mind's: locked and cooled) launches a
  // projectile at its own speed plus `speed`, `noGround`, homing on the locked foe at `turn` rad/s (unlocked, it flies
  // straight). FLARES (`flares` of them): the pilot's input.flare press; a mind's when a missile homing on it is near.
  // A flare burning (`flareTime` s) breaks every lock on the body (steerHoming). Facts: mlock { target, t, locked },
  // missilesLeft, flaresLeft, flareT, incoming (the nearest homing round's distance, else null).
  function stepMissiles(e, input, dt, state) {
    const m = e.rule && e.rule.missiles; if (!m) return;
    if (!state.projectiles) { state.projectiles = []; state.bursts = []; state.projSeq = 0; state.burstSeq = 0; }
    if (e.missilesLeft == null) { e.missilesLeft = m.count ?? 4; e.flaresLeft = m.flares ?? 0; e.missileCd = 0; e.flareT = 0; e.mlock = null; }
    e.missileCd = Math.max(0, e.missileCd - dt); e.flareT = Math.max(0, e.flareT - dt);
    const t = e.transform, aim = fwd3(t.heading, t.pitch || 0), cone = (m.cone ?? 12) * Math.PI / 180, range = m.range ?? 1200;
    let best = null, bestA = cone;
    if (!e.downed && !e.gone) for (const tg of state.entities) {
      if (tg === e || tg.gone || tg.downed || !(tg.body && tg.body.hittable)) continue;
      if (e.team ? tg.team === e.team : !tg.team) continue;
      const v = sub(tg.transform.pos, t.pos), d = Math.hypot(v[0], v[1], v[2]);
      if (d < 1 || d > range) continue;
      const a = Math.acos(clamp((v[0] * aim[0] + v[1] * aim[1] + v[2] * aim[2]) / d, -1, 1));
      if (a < bestA) { bestA = a; best = tg; }
    }
    if (best && e.mlock && e.mlock.target === best.id) e.mlock.t += dt; else e.mlock = best ? { target: best.id, t: 0 } : null;
    const locked = !!(e.mlock && e.mlock.t >= (m.lockTime ?? 1.2));
    if (e.mlock) e.mlock.locked = locked;
    const ai = e.rule.type === 'ai';
    const press = ai ? locked : (!!input.missile && !e.missilePrev);
    e.missilePrev = !!input.missile;
    if (press && e.missileCd <= 0 && e.missilesLeft > 0) {
      const sp = (e.airspeed || 0) + (m.speed ?? 200);
      state.projectiles.push({
        id: 'proj-' + (state.projSeq++), owner: e.id, pos: [t.pos[0] + aim[0] * 4, t.pos[1] + aim[1] * 4, t.pos[2] + aim[2] * 4], vel: [aim[0] * sp, aim[1] * sp, aim[2] * sp],
        gravity: 0, splashRadius: m.splash ?? 10, projRadius: 1.5, prox: m.prox ?? 8, damage: m.damage ?? 3, impact: 0, born: state.time, age: 0, armTime: 0.25,
        fuse: m.fuse ?? 8, noGround: true, hitsAs: m.hitsAs ?? 1, homing: locked ? { target: e.mlock.target, turn: m.turn ?? 2.2 } : null, missile: true,
        fxColor: m.fxColor ?? null, fxScale: null, smokeTrail: true,
      });
      e.missilesLeft -= 1; e.missileCd = m.cooldown ?? (ai ? 8 : 0.6); e.lastMissile = state.time;
      if (locked) e.mlock.t = 0;   // the next one locks afresh
    }
    // what is coming for this body
    let near = null;
    for (const p of state.projectiles) if (p.homing && p.homing.target === e.id) { const d = Math.hypot(p.pos[0] - t.pos[0], p.pos[1] - t.pos[1], p.pos[2] - t.pos[2]); if (near == null || d < near) near = d; }
    e.incoming = near;
    const flare = ai ? (near != null && near < (m.flareAt ?? 400)) : (!!input.flare && !e.flarePrev);
    e.flarePrev = !!input.flare;
    if (flare && e.flaresLeft > 0 && !(e.flareT > 0)) { e.flaresLeft -= 1; e.flareT = m.flareTime ?? 1.2; e.lastFlare = state.time; }
  }
  // a homing round: turned toward its target's centre at its turn rate (its speed kept), until the target is gone or
  // burns a flare (the lock broken: it flies on straight)
  function steerHoming(state, p, dt) {
    const tg = state.byId && state.byId[p.homing.target];
    if (!tg || tg.gone || tg.downed) { p.homing = null; return; }
    if (tg.flareT > 0) { p.homing = null; p.decoyed = true; return; }
    const sp = Math.hypot(p.vel[0], p.vel[1], p.vel[2]) || 1, v = sub(tg.transform.pos, p.pos), d = Math.hypot(v[0], v[1], v[2]) || 1;
    const c = [p.vel[0] / sp, p.vel[1] / sp, p.vel[2] / sp], w = [v[0] / d, v[1] / d, v[2] / d];
    const ang = Math.acos(clamp(c[0] * w[0] + c[1] * w[1] + c[2] * w[2], -1, 1)), k = ang > 1e-6 ? Math.min(1, (p.homing.turn * dt) / ang) : 1;
    const n = [c[0] + (w[0] - c[0]) * k, c[1] + (w[1] - c[1]) * k, c[2] + (w[2] - c[2]) * k], nl = Math.hypot(n[0], n[1], n[2]) || 1;
    p.vel[0] = (n[0] / nl) * sp; p.vel[1] = (n[1] / nl) * sp; p.vel[2] = (n[2] / nl) * sp;
  }
  E.registerEntityAction('missiles', (e, input, dt, state, world, owns) => {
    if (!(e.rule && e.rule.missiles) || owns.reaction || owns.drop) return;
    const firesForPilot = !e.pilotable || state.pilotId === e.id || E.seated(state, e);
    stepMissiles(e, e.rule.type === 'ai' ? {} : firesForPilot ? input : {}, dt, state);
  }, 11);
  // a body owner (reaction / drop) interrupts a held weapon charge.
  registerEntityAssert('charge-cancel', (e, dt, owns) => {
    if (e.weapon && (owns.reaction || owns.drop)) cancelWeaponCharge(e.weapon);
  }, 10);
  // R14: advance in-flight projectiles + adjudicate bursts (after all entities move, before cameras).
  // Also lazily seeds the fx pools on legacy states (projectiles/bursts here, clashes for melee).
  registerWorldPass('projectiles', (state, input, dt) => {
    if (!state.projectiles) { state.projectiles = []; state.bursts = []; state.projSeq = 0; state.burstSeq = 0; }
    if (!state.clashes) { state.clashes = []; state.clashSeq = 0; }   // melee-clash-fx pool (legacy states)
    if (state.shieldBreaks == null) state.shieldBreaks = 0;
    stepProjectiles(state, dt);
  }, 30);

  Object.assign(E, { initWeapon, cancelWeaponCharge, tickWeapon, stepWeapon, stepProjectiles, burstProjectile, muzzleAt, bodyExposure, crosshairPoint, shotBlocked, lobAim, lobPath, jammedAt, HAND, HEAD_BAND, OVERDRIVE, stepMissiles });
}
