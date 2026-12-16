/**
 * core.js — shared engine substrate (controllable-split.plan.md, S1): the vec/heading math, the
 * frame-rate-independent smoothing, analytic collision (2D footprint + 3D sphere vs AABB), shot
 * occlusion over the same collider boxes, and the RULE registry every rule builder registers into
 * (stepWorld — still in all.js until S3 — looks rules up here at runtime).
 *
 * BUILDER CONTRACT (compose.js): import-free inside the function; FIRST in EMISSION, so every
 * later builder may destructure these helpers at build time. Attaches pure helpers only — no
 * entity/world state lives here.
 */

export function buildCore(E) {
  // ── vec helpers (inlined so the closure is self-contained for browser emission) ──
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const vcopy = (a) => [a[0], a[1], a[2]];

  // headed basis on the XY plane (z-up). forward = facing; right = forward × up.
  const fwdXY = (h) => [Math.cos(h), Math.sin(h), 0];
  const rightXY = (h) => [Math.sin(h), -Math.cos(h), 0];
  // the nearest point on a ground-plane polyline [[x, y], …] (a side-scroller's lane) and the line's unit direction there,
  // the way it was drawn: { px, py, tx, ty }. A point past an end holds at that end. At a corner both segments are
  // equally near: `bias` > 0 (running forward) takes the later one and < 0 (running back) the earlier, so a runner
  // turns the corner instead of being held on it.
  const laneNear = (lane, x, y, bias = 0) => {
    let best = Infinity, px = lane[0][0], py = lane[0][1], tx = 1, ty = 0;
    for (let i = 1; i < lane.length; i++) {
      const ax = lane[i - 1][0], ay = lane[i - 1][1], dx = lane[i][0] - ax, dy = lane[i][1] - ay, L2 = dx * dx + dy * dy;
      if (L2 < 1e-12) continue;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)), qx = ax + dx * u, qy = ay + dy * u;
      const d2 = (x - qx) * (x - qx) + (y - qy) * (y - qy);
      if (d2 < best - 1e-12 || (bias > 0 && d2 <= best + 1e-12)) { const L = Math.sqrt(L2); best = d2; px = qx; py = qy; tx = dx / L; ty = dy / L; }
    }
    return { px, py, tx, ty };
  };
  // full forward including pitch (for free-flight / look-driven rules).
  const fwd3 = (h, p) => [Math.cos(p) * Math.cos(h), Math.cos(p) * Math.sin(h), Math.sin(p)];

  // frame-rate-independent smoothing factor for a given rate (1/sec): approaches target without
  // depending on dt size. factor → 1 as dt grows, → rate·dt for small dt.
  const smooth = (rate, dt) => 1 - Math.exp(-Math.max(0, rate) * dt);

  const TAU = Math.PI * 2;
  const HALF_PI = Math.PI / 2;

  // ── LATERAL BLOCKING (the "blocker under the skin") ──
  // A world may carry `colliders` — analytic AABB boxes `{min:[x,y,z], max:[x,y,z]}` that ride
  // UNDER the visual `faces` skin. Vertical footing stays on the ground-raycast hook
  // (rooftops / walk-under); this pushes a moving entity's FOOTPRINT CIRCLE (radius `cr`, a
  // suit's shoulder half-width — NOT the fat hittable `radius`) out of any box whose z-span the
  // body overlaps. Pure + analytic, so headless capture blocks identically. Called after ALL
  // horizontal position writes, before the vertical integrate. No colliders / cr<=0 → no-op, so
  // every pre-collider world moves byte-identically.
  //
  // The z-band gate is what lets blocking coexist with walk-under and stand-on-top:
  //   • skip if footZ >= box.top - step        → on top / above (the ground hook owns standing)
  //   • skip if footZ + height <= box.bottom    → the whole body clears under a raised slab
  // so a hangar ROOF (high box) is walked under while its PILLARS (ground boxes) stay solid.
  function resolveBlocking(pos, footZ, height, cr, colliders, step) {
    if (!colliders || !colliders.length || !(cr > 0)) return;
    for (let k = 0; k < colliders.length; k++) {
      const c = colliders[k];
      const mn = c.min, mx = c.max;
      if (!mn || !mx) continue;
      if (footZ >= mx[2] - step) continue;        // standing on / above the box top
      if (footZ + height <= mn[2]) continue;      // body clears under the box (walk-under)
      const px = pos[0], py = pos[1];
      const insideX = px > mn[0] && px < mx[0];
      const insideY = py > mn[1] && py < mx[1];
      if (insideX && insideY) {
        // center inside the footprint → eject through the nearest wall (least penetration)
        const dL = px - mn[0], dR = mx[0] - px, dD = py - mn[1], dU = mx[1] - py;
        const m = Math.min(dL, dR, dD, dU);
        if (m === dL) pos[0] = mn[0] - cr;
        else if (m === dR) pos[0] = mx[0] + cr;
        else if (m === dD) pos[1] = mn[1] - cr;
        else pos[1] = mx[1] + cr;
      } else {
        // outside → clamp to the nearest edge point; if the circle overlaps it, slide out along
        // the contact normal (proper wall-slide: only the penetrating axis is corrected).
        const nx = px < mn[0] ? mn[0] : px > mx[0] ? mx[0] : px;
        const ny = py < mn[1] ? mn[1] : py > mx[1] ? mx[1] : py;
        const dx = px - nx, dy = py - ny, d2 = dx * dx + dy * dy;
        if (d2 < cr * cr && d2 > 1e-9) {
          const d = Math.sqrt(d2);
          pos[0] = nx + (dx / d) * cr;
          pos[1] = ny + (dy / d) * cr;
        }
      }
    }
  }

  // ── 3D SOLID COLLISION (space) — the SPHERE-vs-AABB eject a floating suit needs ──
  // The ground `resolveBlocking` is an XY footprint with a z-band gate (walk-under / stand-on) — wrong
  // for a suit that floats in 3D. In SPACE the suit is a SPHERE (radius cr); this ejects it out of any
  // solid AABB in FULL 3D and kills the velocity component pointing INTO the box, so it rests against
  // the wall and slides along it instead of tunnelling or jittering. Opt-in via `world.colliders` +
  // `r.collideRadius`; no colliders / cr<=0 → no-op. Pure — headless capture blocks identically.
  function resolveBlocking3D(pos, vel, cr, colliders) {
    if (!colliders || !colliders.length || !(cr > 0)) return;
    for (let k = 0; k < colliders.length; k++) {
      const c = colliders[k];
      const mn = c.min, mx = c.max;
      if (!mn || !mx) continue;
      const px = pos[0], py = pos[1], pz = pos[2];
      const inX = px > mn[0] && px < mx[0], inY = py > mn[1] && py < mx[1], inZ = pz > mn[2] && pz < mx[2];
      if (inX && inY && inZ) {
        // center inside the box → eject along the least-penetration face (6 candidates), zero the
        // velocity into that face.
        const dL = px - mn[0], dR = mx[0] - px, dD = py - mn[1], dU = mx[1] - py, dB = pz - mn[2], dT = mx[2] - pz;
        const m = Math.min(dL, dR, dD, dU, dB, dT);
        if (m === dL) { pos[0] = mn[0] - cr; if (vel[0] > 0) vel[0] = 0; }
        else if (m === dR) { pos[0] = mx[0] + cr; if (vel[0] < 0) vel[0] = 0; }
        else if (m === dD) { pos[1] = mn[1] - cr; if (vel[1] > 0) vel[1] = 0; }
        else if (m === dU) { pos[1] = mx[1] + cr; if (vel[1] < 0) vel[1] = 0; }
        else if (m === dB) { pos[2] = mn[2] - cr; if (vel[2] > 0) vel[2] = 0; }
        else { pos[2] = mx[2] + cr; if (vel[2] < 0) vel[2] = 0; }
      } else {
        // outside → nearest point on the box; if the sphere overlaps it, push out along the contact
        // normal and project the inward velocity component out (slide along the surface).
        const nx = px < mn[0] ? mn[0] : px > mx[0] ? mx[0] : px;
        const ny = py < mn[1] ? mn[1] : py > mx[1] ? mx[1] : py;
        const nz = pz < mn[2] ? mn[2] : pz > mx[2] ? mx[2] : pz;
        const dx = px - nx, dy = py - ny, dz = pz - nz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < cr * cr && d2 > 1e-9) {
          const d = Math.sqrt(d2), inv = cr / d;
          pos[0] = nx + dx * inv; pos[1] = ny + dy * inv; pos[2] = nz + dz * inv;
          const nX = dx / d, nY = dy / d, nZ = dz / d;
          const vn = vel[0] * nX + vel[1] * nY + vel[2] * nZ;
          if (vn < 0) { vel[0] -= vn * nX; vel[1] -= vn * nY; vel[2] -= vn * nZ; }
        }
      }
    }
  }

  // the radius of an axis-aligned ellipsoid (`a` lateral / `c` vertical — the hitbox-EGG shape) in a
  // unit direction: how far the egg's surface reaches toward a contact. The a=c case is a sphere.
  function eggRadius(vol, ux, uy, uz) {
    const horiz = ux * ux + uy * uy;
    return 1 / Math.sqrt(horiz / (vol.a * vol.a) + (uz * uz) / (vol.c * vol.c));
  }

  // ── SHOT OCCLUSION (cover) — the same collider boxes that block MOVEMENT also block SHOTS ──
  // segAabbT: the entry parameter t∈[0,1] where segment a→b first crosses box [mn,mx], else null.
  function segAabbT(a, b, mn, mx) {
    let t0 = 0, t1 = 1;
    for (let k = 0; k < 3; k++) {
      const d = b[k] - a[k];
      if (Math.abs(d) < 1e-9) { if (a[k] < mn[k] || a[k] > mx[k]) return null; }   // parallel & outside the slab
      else {
        let tn = (mn[k] - a[k]) / d, tf = (mx[k] - a[k]) / d;
        if (tn > tf) { const s = tn; tn = tf; tf = s; }
        if (tn > t0) t0 = tn;
        if (tf < t1) t1 = tf;
        if (t0 > t1) return null;
      }
    }
    return t0;
  }
  // is the a→b sightline blocked by a solid box STRICTLY between the endpoints? (cover eats the shot)
  function sightBlocked(a, b, colliders) {
    // (THE LAND is cover too: a rise between the two blocks the line, its last few metres each end let be, so a body
    // standing on a slope is not hidden by the ground at its own feet)
    if (LAND && landT(a, b, { ends: LAND_SIGHT.ends, margin: LAND_SIGHT.margin }) != null) return true;
    if (!colliders) return false;
    for (let k = 0; k < colliders.length; k++) {
      const t = segAabbT(a, b, colliders[k].min, colliders[k].max);
      if (t != null && t > 1e-3 && t < 1 - 1e-3) return true;
    }
    return false;
  }
  // THE LAND under a line (the step's ground, `hooks.ground`: a world's terrain, its heightfield or its decks): the first
  // t along a→b where the line goes under it, found every `step` m and closed on by halving, or null. The ground is
  // probed from over the line's higher end; a surface found there over the line is land only when nothing stands under
  // the line at its own height: a heightfield, or the inside of a hill. Where a floor lies under the line and something
  // over it (a storey, a deck, a bridge, a lintel), the line is in air the colliders keep; one that goes up or down
  // through such a floor (under it at one probe and over it at the next) is cut there. A world with no ground has
  // none. What makes the land cover: a round meets it (combat-ranged.js), a sight line is cut by it (sightBlocked).
  // THE LAND REMEMBERED: a page's ground probe is a raycast, and every mind's sight and every round in flight asks it
  // tens of times a line, every frame. So the land is probed at its grid's points (LAND_GRID m across, LAND_GRID m up:
  // a probe from over the line rounded up, one at the line rounded down) and each point's answer kept, a pure function
  // of the point, until the step's ground hook is another one or LAND_KEEP s of the world have passed (what moves, a
  // deck, a gate, is read again within that); at most LAND_MOST points are held.
  let LAND = null, LAND_AT = null, LAND_T0 = 0;
  const LAND_SIGHT = Object.freeze({ ends: 3, margin: 0.5 }), LAND_GRID = 1, LAND_KEEP = 0.5, LAND_MOST = 1 << 16;
  function landAt(x, y, z, up) {
    const i = Math.round(x / LAND_GRID), j = Math.round(y / LAND_GRID), k = up ? Math.ceil(z / LAND_GRID) : Math.floor(z / LAND_GRID);
    const key = i + ',' + j + ',' + k;
    let g = LAND_AT.get(key);
    if (g === undefined) {
      if (LAND_AT.size >= LAND_MOST) LAND_AT.clear();
      g = LAND([i * LAND_GRID, j * LAND_GRID, k * LAND_GRID]);
      g = g != null && Number.isFinite(g) ? g : null;
      LAND_AT.set(key, g);
    }
    return g;
  }
  function landT(a, b, { ends = 0, margin = 0.05, step = 2 } = {}) {
    if (!LAND) return null;
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    if (!(L > 1e-6)) return null;
    const top = Math.max(a[2], b[2]) + 0.5, n = Math.min(64, Math.max(1, Math.ceil(L / step)));
    const under = (t) => {
      const x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + dz * t, g = landAt(x, y, top, true);
      if (!(g != null && z < g - margin)) return false;
      const f = landAt(x, y, z, false);   // (what lies under the line here: a floor below the surface over it is air between)
      return !(f != null && f < g - margin && f <= z);
    };
    // (THROUGH A FLOOR: the line under a floor at one sample and over it at the next, the floor over both: a storey's,
    // a deck's, a raised block's. The air under a floor is air, but the floor is not)
    const P = (t) => [a[0] + dx * t, a[1] + dy * t, a[2] + dz * t];
    const through = (t0, t1) => {
      const p0 = P(t0), p1 = P(t1), lw = p0[2] <= p1[2] ? p0 : p1, hi = lw === p0 ? p1 : p0;
      const f = landAt(hi[0], hi[1], hi[2], false);
      if (f == null || !(f > lw[2]) || f > hi[2]) return false;
      const c = landAt(lw[0], lw[1], f + 1, true);
      return c != null && Math.abs(c - f) < 0.5;
    };
    let lo = 0;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      if (t * L < ends || (1 - t) * L < ends) { lo = t; continue; }
      if (under(t)) { let a0 = lo, a1 = t; for (let i = 0; i < 8; i++) { const m = (a0 + a1) / 2; if (under(m)) a1 = m; else a0 = m; } return a1; }
      if (lo * L >= ends && dz !== 0 && through(lo, t)) return (lo + t) / 2;
      lo = t;
    }
    return null;
  }
  // nearest box entry t along a→b (stop a tracer / burst a round AT the wall), or null.
  function nearestWallT(a, b, colliders) {
    if (!colliders) return null;
    let best = null;
    for (let k = 0; k < colliders.length; k++) {
      const t = segAabbT(a, b, colliders[k].min, colliders[k].max);
      if (t != null && t > 1e-3 && (best == null || t < best)) best = t;
    }
    return best;
  }
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // normalize a world's collider list to plain AABB records (drop malformed entries).
  function normalizeColliders(list) {
    if (!Array.isArray(list) || !list.length) return null;
    const out = [];
    for (const c of list) {
      if (c && Array.isArray(c.min) && Array.isArray(c.max) && c.min.length === 3 && c.max.length === 3) {
        // `hold: false` (a level's edge): a box a wall's hero does not take hold of (wall.js); `climb: false` (a ship's
        // rail): one the free run never carries a body over nor up (free-run.js); absent, the record as it was
        out.push({ min: [c.min[0], c.min[1], c.min[2]], max: [c.max[0], c.max[1], c.max[2]], ...(c.hold === false ? { hold: false } : {}), ...(c.climb === false ? { climb: false } : {}) });
      }
    }
    return out.length ? out : null;
  }

  // stepBodyCollisions(state) — SUIT-vs-SUIT solidity: after every entity moves, separate any pair of
  // bodies whose collision EGGS overlap, so suits can't fly through each other (the hitbox-egg
  // principle reused for MOVEMENT). Each egg is feet-anchored (center = pos + cz·up). A body running a
  // live `platform` rule ABSORBS the push (piloted / moving); a stationary one (ambient clock) holds
  // and shoves the mover out — so ramming the enemy stops YOU, not it — and two movers split the
  // penetration. Approaching velocity along the contact normal is killed (rest against the hull, no
  // jitter). Opt-in per body (`collideVol`, from `body.collide`); worlds without it are a no-op.
  // who gives way: 1 a live platform body (pushed in 3D), 2 a ground walker (the walk rule, a cast walk: pushed on the
  // ground plane), 0 one that holds (anything else, and any `body.heavy`)
  const moverOf = (e) => (e.body && e.body.heavy ? 0 : e.rule && e.rule.type === 'platform' ? 1 : (e.rule && e.rule.type === 'walk') || e.route ? 2 : 0);
  // a BOX body (`body.collide.box`, half sizes round pos) against an egg: the egg's lateral radius leaves the box's
  // footprint on the ground plane (the resolveBlocking idiom), when their heights overlap; two boxes don't push
  function boxContact(A, B) {
    if (A.collideVol.box && B.collideVol.box) return;
    const X = A.collideVol.box ? A : B, Y = X === A ? B : A, bx = X.collideVol.box, vy = Y.collideVol;
    const px = X.transform.pos, py = Y.transform.pos;
    const yc = py[2] + vy.cz;
    if (yc + vy.c <= px[2] - X.collideVol.c || yc - vy.c >= px[2] + X.collideVol.c) return;
    const mn0 = px[0] - bx[0], mx0 = px[0] + bx[0], mn1 = px[1] - bx[1], mx1 = px[1] + bx[1], r = vy.a;
    let nx, ny, pen;
    if (py[0] > mn0 && py[0] < mx0 && py[1] > mn1 && py[1] < mx1) {
      // centre inside the footprint: out through the nearest side
      const dL = py[0] - mn0, dR = mx0 - py[0], dD = py[1] - mn1, dU = mx1 - py[1], m = Math.min(dL, dR, dD, dU);
      if (m === dL) { nx = -1; ny = 0; } else if (m === dR) { nx = 1; ny = 0; } else if (m === dD) { nx = 0; ny = -1; } else { nx = 0; ny = 1; }
      pen = m + r;
    } else {
      const cx = py[0] < mn0 ? mn0 : py[0] > mx0 ? mx0 : py[0], cy = py[1] < mn1 ? mn1 : py[1] > mx1 ? mx1 : py[1];
      const dx = py[0] - cx, dy = py[1] - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= r || d < 1e-9) return;
      nx = dx / d; ny = dy / d; pen = r - d;
    }
    const mX = moverOf(X), mY = moverOf(Y);
    if (!mX && !mY) return;
    const wY = mY ? (mX ? 0.5 : 1) : 0, wX = mX ? (mY ? 0.5 : 1) : 0;
    py[0] += nx * pen * wY; py[1] += ny * pen * wY;
    px[0] -= nx * pen * wX; px[1] -= ny * pen * wX;
    if (mY && Y.vel) { const vn = Y.vel[0] * nx + Y.vel[1] * ny; if (vn < 0) { Y.vel[0] -= vn * nx; Y.vel[1] -= vn * ny; } }
    if (mX && X.vel) { const vn = X.vel[0] * nx + X.vel[1] * ny; if (vn > 0) { X.vel[0] -= vn * nx; X.vel[1] -= vn * ny; } }
  }
  // two bodies that STAND (`body.collide.ground`, a hero and its foes on foot): while their heights overlap they meet as
  // two upright columns of their eggs' widths, pushed apart on the ground plane only, so a tall body never rides up a
  // short one's egg and over it
  function groundContact(A, B) {
    const va = A.collideVol, vb = B.collideVol, pa = A.transform.pos, pb = B.transform.pos;
    const za = pa[2] + va.cz, zb = pb[2] + vb.cz;
    if (za + va.c <= zb - vb.c || za - va.c >= zb + vb.c) return;
    let dx = pb[0] - pa[0], dy = pb[1] - pa[1], d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6) { dx = 1; dy = 0; d = 1e-6; }
    const ux = dx / d, uy = dy / d, pen = va.a + vb.a - d;
    if (pen <= 0) return;
    const mA = moverOf(A), mB = moverOf(B);
    if (!mA && !mB) return;
    const wA = mA ? (mB ? 0.5 : 1) : 0, wB = mB ? (mA ? 0.5 : 1) : 0;
    pa[0] -= ux * pen * wA; pa[1] -= uy * pen * wA; pb[0] += ux * pen * wB; pb[1] += uy * pen * wB;
    if (mA && A.vel) { const vn = A.vel[0] * ux + A.vel[1] * uy; if (vn > 0) { A.vel[0] -= vn * ux; A.vel[1] -= vn * uy; } }
    if (mB && B.vel) { const vn = B.vel[0] * ux + B.vel[1] * uy; if (vn < 0) { B.vel[0] -= vn * ux; B.vel[1] -= vn * uy; } }
  }
  function stepBodyCollisions(state) {
    const solids = [];
    // (a body that is DOWN no longer stands in the way: a felled foe is stepped over, never walked into)
    for (const e of state.entities) if (e.collideVol && !e.isCamera && !e.gone && !e.downed) solids.push(e);
    for (let i = 0; i < solids.length; i++) {
      for (let j = i + 1; j < solids.length; j++) {
        const A = solids[i], B = solids[j];
        if (A.collideVol.box || B.collideVol.box) { boxContact(A, B); continue; }
        if (A.collideVol.ground || B.collideVol.ground) { groundContact(A, B); continue; }
        const pa = A.transform.pos, pb = B.transform.pos;
        let dx = pb[0] - pa[0], dy = pb[1] - pa[1], dz = (pb[2] + B.collideVol.cz) - (pa[2] + A.collideVol.cz);
        let dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 1e-6) { dx = 0; dy = 0; dz = 1; dist = 1e-6; }   // coincident → separate straight up
        const ux = dx / dist, uy = dy / dist, uz = dz / dist;
        const pen = eggRadius(A.collideVol, ux, uy, uz) + eggRadius(B.collideVol, ux, uy, uz) - dist;
        if (pen <= 0) continue;
        const mA = moverOf(A), mB = moverOf(B);
        if (!mA && !mB) continue;   // two stationary bodies — nothing to push
        const wA = mA ? (mB ? 0.5 : 1) : 0;
        const wB = mB ? (mA ? 0.5 : 1) : 0;
        // a ground walker (walk rule, a cast walk) is pushed on the ground plane; its feet stay where the ground put them
        pa[0] -= ux * pen * wA; pa[1] -= uy * pen * wA; if (mA === 1) pa[2] -= uz * pen * wA;
        pb[0] += ux * pen * wB; pb[1] += uy * pen * wB; if (mB === 1) pb[2] += uz * pen * wB;
        if (mA && A.vel) { const vn = A.vel[0] * ux + A.vel[1] * uy + A.vel[2] * uz; if (vn > 0) { A.vel[0] -= vn * ux; A.vel[1] -= vn * uy; A.vel[2] -= vn * uz; } }
        if (mB && B.vel) { const vn = B.vel[0] * ux + B.vel[1] * uy + B.vel[2] * uz; if (vn < 0) { B.vel[0] -= vn * ux; B.vel[1] -= vn * uy; B.vel[2] -= vn * uz; } }
      }
    }
  }

  // MOVING-PLATFORM CARRY (apply): a grounded platform/walk rider resting on a carrier's top inherits
  // that carrier's per-tick HORIZONTAL delta, so you ride a moving platform instead of sliding off.
  // Walk-under-safe: only riders whose feet are AT the carrier's top (within snap) AND inside its
  // footprint are carried — a rider passing beneath is untouched. Vertical carry is free (the rider
  // re-grounds on the moving top each frame via the world ground probe). Pure + deterministic. The
  // carrier is any entity with `body.carrier:true`; its ride surface is `pos.z + (body.deck||0)` and
  // its footprint is `body.carryHalf:[hx,hy]` (AABB) or `body.carryRadius` (default 1.5).
  function stepCarry(state) {
    const carriers = state.entities.filter((e) => e.body && e.body.carrier && !e.isCamera);
    if (!carriers.length) return;
    for (const c of carriers) {
      // a RIDE-driven carrier (mover drive:'ride') needs to know it is stood on even while still: mark it each tick
      if (c.rule && c.rule.drive === 'ride') {
        const top = c.transform.pos[2] + (c.body.deck || 0), half = Array.isArray(c.body.carryHalf) ? c.body.carryHalf : [1.5, 1.5];
        c._ridden = state.entities.some((e) => e !== c && !e.isCamera && !e.downed && !e.gone && e.grounded && e.rule && (e.rule.type === 'platform' || e.rule.type === 'walk')
          && Math.abs(e.transform.pos[2] - (e.rule.eye ?? 0) - top) <= (e.rule.snap ?? 0.15) + 0.05
          && Math.abs(e.transform.pos[0] - c.transform.pos[0]) <= half[0] + (e.rule.collideRadius ?? 0) && Math.abs(e.transform.pos[1] - c.transform.pos[1]) <= half[1] + (e.rule.collideRadius ?? 0));
      }
      const p0 = c._carryFrom;
      if (!p0) continue;
      const dx = c.transform.pos[0] - p0[0], dy = c.transform.pos[1] - p0[1];
      if (dx === 0 && dy === 0) continue;
      const half = Array.isArray(c.body.carryHalf) ? c.body.carryHalf : null;
      const rad = Number.isFinite(c.body.carryRadius) ? c.body.carryRadius : (half ? 0 : 1.5);
      const top = c.transform.pos[2] + (c.body.deck || 0);
      for (const e of state.entities) {
        if (e === c || e.isCamera || e.downed || e.gone || !e.grounded) continue;
        if (!e.rule || (e.rule.type !== 'platform' && e.rule.type !== 'walk') || e.rule.space) continue;
        if (e.body && e.body.carrier) continue;   // carriers don't ride carriers
        const eye = e.rule.eye ?? 0;
        const footZ = e.transform.pos[2] - eye;
        if (Math.abs(footZ - top) > (e.rule.snap ?? 0.15) + 0.05) continue;   // must be resting ON this top
        const riderR = e.rule.collideRadius ?? 0;
        const inXY = half
          ? (Math.abs(e.transform.pos[0] - c.transform.pos[0]) <= half[0] + riderR && Math.abs(e.transform.pos[1] - c.transform.pos[1]) <= half[1] + riderR)
          : (Math.hypot(e.transform.pos[0] - c.transform.pos[0], e.transform.pos[1] - c.transform.pos[1]) <= rad + riderR);
        if (!inXY) { if (e.carriedBy === c.id) e.carriedBy = null; continue; }
        e.transform.pos[0] += dx; e.transform.pos[1] += dy;
        e.carriedBy = c.id;
      }
    }
  }

  // ── extension hooks (S2) — how later builders extend the scaffold without core knowing their
  // fields: normalize extensions run inside normalizeEntity (per entity, after the base scaffold),
  // state-init extensions run at the end of createWorld (opt-in state layers like the match).
  // Registration order = EMISSION order — deterministic.
  const NORMALIZERS = [];
  const STATE_INITS = [];
  const registerNormalize = (fn) => { NORMALIZERS.push(fn); };
  const registerStateInit = (fn) => { STATE_INITS.push(fn); };
  const runNormalizers = (ent, raw) => { for (const f of NORMALIZERS) f(ent, raw); };
  const runStateInits = (state, spec) => { for (const f of STATE_INITS) f(state, spec); };

  // A normalized input snapshot the renderer fills each frame. Pure rules read ONLY this.
  // `cycle` (R press edge) and `slot` (1–N digit press edge, 0 = none) drive weapon cycling
  // on entities whose rule carries a `loadout` (mobile-suit weapon switching); `swap` (T press
  // edge) transfers the pilot between `pilotable` entities (the suit switcher); `aiToggle`
  // (G press edge) flips the world-level AI-attack switch (the ai ambients stand down / wake up); `transform` (B press
  // edge) turns a body with forms into its next one (forms.js).
  const ZERO_INPUT = { forward: 0, strafe: 0, turn: 0, lift: 0, lookDX: 0, lookDY: 0, buttons: 0, jump: 0, jumpHeld: 0, fire: 0, cycle: 0, slot: 0, swap: 0, aiToggle: 0, tackle: 0, lock: 0, missile: 0, flare: 0, transform: 0 };
  const readInput = (i) => ({ ...ZERO_INPUT, ...(i || {}) });

  // ── world construction ──
  function normalizeEntity(raw, i) {
    raw = raw || {};
    const tr = raw.transform || {};
    const ent = {
      id: typeof raw.id === 'string' && raw.id ? raw.id : 'ent-' + i,
      transform: {
        pos: Array.isArray(tr.pos) ? vcopy(tr.pos) : [0, 0, 0],
        heading: Number.isFinite(tr.heading) ? tr.heading : 0,
        pitch: Number.isFinite(tr.pitch) ? tr.pitch : 0,
      },
      rule: raw.rule && raw.rule.type ? { ...raw.rule } : { type: 'static' },
      body: raw.body && raw.body.type ? { ...raw.body } : { type: 'none' },
      isCamera: !!raw.isCamera,
      vel: Array.isArray(raw.vel) ? vcopy(raw.vel) : [0, 0, 0],
      gaitPhase: 0,
      moving: false,
      locomotion: 'forward',   // which walk clip a figure-frames body plays (set by walk/platform rules)
      lookAt: null,
      weapon: E.initWeapon ? E.initWeapon(raw.weapon) : null,   // firing/ammo state (combat-ranged; null unless armed)
      lastShot: null,                    // { mode:'core'|'assist'|'miss', targetId?, t } — HUD hitmarker
      hitFlash: -1, hits: 0,             // last-hit time (-1 = never; the HUD flashes while now−hitFlash is small) + tally
      // HIT reaction (opt-in via body.poise): a suit with poise reacts when a hit breaks it — a
      // rooted clip advanced by stepReaction. poise regenerates so it is a break threshold, not a
      // health bar. staggerT is the clip TIMER (null except while reacting, 0->1 over reactDur);
      // downPauseT is the vulnerable toppled hold before the invincible getup begins.
      // reactClip/reactDur are set per-reaction by armReaction (stagger lurch vs the topple knockdown);
      // downed is the terminal state after a killing blow — unless the world runs a MATCH (below),
      // where stepMatch respawns the fallen and death is a scored round, not the end.
      staggerT: null, staggerReturn: 'forward', reactClip: 'stagger', reactDur: null, downPauseT: null, downed: false, deathBurstDone: false,
      lastHitBy: null, deadAt: null,   // match-layer: kill attribution + time-of-death (null while alive)
      dropping: false, dropTargetZ: 0, spawnGuard: false, spawnGuardT: 0,   // R24 spawn drop-in + fire-gated spawn protection (R26 cap)
    };
    // remember the authored start pose — the respawn point when a match world declares no spawns.
    ent.spawn = { pos: vcopy(ent.transform.pos), heading: ent.transform.heading };
    // TEAM (faction) tag — opt-in `raw.team` (any stable id, e.g. 'a'/'b'). Absent → null, and every
    // team-aware seam below (target:'enemy', friendly-fire off + stagger, team-win) is a no-op, so a world with
    // no teams steps byte-identically. A tagged suit never hunts or damages a same-team suit, and the
    // match is won by the first team to killTarget rather than the first individual.
    ent.team = (typeof raw.team === 'string' && raw.team) ? raw.team : null;
    // registered field hoists (S2/S4): combat-hit's poise/collide/hpMax/shield, then the ms
    // pack's seat/liveries/loadout — extension order = EMISSION order.
    runNormalizers(ent, raw);
    // PILOTABLE (the suit switcher): the entity carries TWO rules — its authored `rule` is the
    // PILOT rule (what it runs under player control), `ambient` is what it runs when nobody is
    // aboard (typically the clock march; defaults to static). createWorld seats the initial pilot
    // and stepWorld's `input.swap` (T) transfers between pilotable entities.
    ent.pilotable = !!raw.pilotable;
    if (ent.pilotable) {
      ent.pilotRule = ent.rule;
      ent.ambientRule = raw.ambient && raw.ambient.type ? { ...raw.ambient } : { type: 'static' };
    }
    return ent;
  }

  // createWorld(spec) — normalize { entities, camera } into runtime state. The `camera` sugar
  // (`{ rule, target, ... }`) becomes an isCamera entity appended to the list.
  function createWorld(spec) {
    spec = spec || {};
    const entities = (Array.isArray(spec.entities) ? spec.entities : []).map(normalizeEntity);
    if (spec.camera && spec.camera.rule) {
      entities.push(normalizeEntity({ id: '__camera', isCamera: true, transform: spec.camera.transform, rule: { type: spec.camera.rule, ...spec.camera }, body: { type: 'none' } }, entities.length));
    }
    const byId = {};
    for (const e of entities) byId[e.id] = e;
    const camera = entities.find((e) => e.isCamera) || null;
    // seat the initial pilot: `spec.pilot` (an entity id) wins if it names a pilotable entity,
    // else the first pilotable one. Every other pilotable entity runs its ambient rule.
    // SPECTATE (ai-battle-spectator.plan.md, opt-in `spec.spectate`): NOBODY pilots — pilotId stays
    // null and every pilotable suit runs its ambient (ai) brain, so the whole cast is a live AI
    // battle the operator watches from a spectator camera. (Zero-pilotable worlds already yield null;
    // the flag makes it explicit and is the signal the emitted spectator UI + HUD guards read.)
    const pilotables = entities.filter((e) => e.pilotable);
    const spectate = spec.spectate === true;
    const named = typeof spec.pilot === 'string' ? pilotables.find((e) => e.id === spec.pilot) : null;
    const pilotId = spectate ? null : (named ? named.id : (pilotables.length ? pilotables[0].id : null));
    for (const e of pilotables) e.rule = e.id === pilotId ? e.pilotRule : e.ambientRule;
    // R14 projectile pools: in-flight rounds + recent burst fx records (both empty on pre-R14 worlds,
    // so they render identically). projSeq/burstSeq give each a stable id the renderer keys on.
    // clashes/clashSeq are the melee analog (melee-clash-fx): stepMelee stamps a contact-point
    // record per connect and the renderer's spark channel edge-detects the seq like bursts.
    // `colliders`: analytic AABB blockers (the invisible collision hull under the visual faces);
    // null on pre-collider worlds → lateral blocking is a no-op.
    // AI-attack switch: `spec.ai:'off'` seats the world PASSIVE (ai-ambient suits stand down
    // until input.aiToggle wakes them); anything else — including absent — leaves authored ai live.
    const state = { entities, byId, camera, pilotId, spectate, aiEnabled: spec.ai !== 'off', aiTuning: null, colliders: normalizeColliders(spec.colliders), match: null, wreckExplodes: null, time: 0, projectiles: [], bursts: [], projSeq: 0, burstSeq: 0, clashes: [], clashSeq: 0, shieldBreaks: 0 };
    // SEATS (opt-in `spec.seats: { bodies, drop?, floor?, lives?, pool? }`): the bodies seats 2, 3 and 4 take, in order,
    // each on its pilot rule and its own input (`input.seats[n]`); seat 1 is the pilot above. A seat with no player this
    // frame leaves its body to its AI (`drop: 'ai'`, the default) or holds it still (`'pause'`); a seated body below
    // `floor` (default -20) is brought back beside the others, at a cost of one of its `lives` when the world counts them.
    // Absent: no `seatOf`, and every body is stepped as it always was.
    if (spec.seats && Array.isArray(spec.seats.bodies)) {
      state.seatOf = {};
      state.seatDrop = spec.seats.drop === 'pause' ? 'pause' : 'ai';
      state.seatFloor = Number.isFinite(spec.seats.floor) ? spec.seats.floor : -20;
      // (`downs: 'level'`: the level's own mechanics bring a downed seat back, a match's frags; seat-falls leaves it)
      if (spec.seats.downs === 'level') state.seatDownsLevel = true;
      // LIVES (opt-in `lives`, docs/local-multiplayer-principles.md: soul.pool): each seat's own count (`pool: 'own'`) or
      // one the seats share (`'shared'`); a fall below the floor costs one (rules-basic.js 'seat-falls'). Absent: a fall
      // costs nothing, and seat 1's is the level's catch.
      if (Number.isInteger(spec.seats.lives) && spec.seats.lives > 0) {
        const max = Number.isInteger(spec.seats.max) ? spec.seats.max : Math.min(4, spec.seats.bodies.length + 1);
        state.seatPool = spec.seats.pool === 'shared' ? 'shared' : 'own';
        state.seatLives = {};
        if (state.seatPool === 'shared') state.seatLives.shared = spec.seats.lives;
        else for (let n = 1; n <= max; n++) state.seatLives[n] = spec.seats.lives;
        state.seatOut = {};
        // where a body comes back when no other seat is playing to come back beside: where it started
        state.seatHome = {};
        for (const e of entities) if (e.id === pilotId || state.seatOf[e.id]) state.seatHome[e.id] = e.transform.pos.slice();
      }
      spec.seats.bodies.slice(0, 3).forEach((id, k) => { const e = byId[id]; if (e && e.pilotable && e.id !== pilotId) { state.seatOf[id] = k + 2; e.rule = e.pilotRule; } });
      // TURNS (opt-in `turns: { seconds? }`, soul.input=turns: the alternating arcade game): one body, the seats taking
      // turns at it, seat 1's first; the pilot's input is its turn's seat's (seatInput), a fall or a down passes the turn
      // (rules-basic.js seat-falls), `seconds` on a clock too
      if (spec.seats.turns && typeof spec.seats.turns === 'object') {
        const T = spec.seats.turns, max = Number.isInteger(spec.seats.max) ? spec.seats.max : Math.min(4, spec.seats.bodies.length + 1);
        state.turnOf = { n: 1, t: 0, max: Math.max(2, Math.min(4, max)), seconds: Number.isFinite(T.seconds) && T.seconds > 0 ? T.seconds : null };
      }
      // SPLIT (opt-in `frame: 'split'`, docs/local-multiplayer-principles.md principle 3: a view a seat): each seat's body
      // its own camera, the world camera's rule on it (`seatCams[n]`), stepped after the world's; no group frame
      if (spec.seats.frame === 'split' && camera) {
        state.splitView = true; state.seatCams = {};
        for (const id in state.seatOf) state.seatCams[state.seatOf[id]] = normalizeEntity({ id: `__camera-${state.seatOf[id]}`, isCamera: true, transform: JSON.parse(JSON.stringify(camera.transform)), rule: { ...camera.rule, target: id }, body: { type: 'none' } }, entities.length);
      }
    }
    runStateInits(state, spec);   // opt-in state layers (the match bout + wreck finisher — combat-match.js, S2)
    return state;
  }

  // ── the step PIPELINE (S3) — stepWorld as a slot runner ─────────────────────────────────────────
  // The per-frame order is REGISTERED, not hardcoded: systems put their passes into named slots and
  // the runner executes slots in a fixed sequence, each slot's entries sorted by explicit `order`
  // (ties: registration order = EMISSION order). The resolved order is pinned by a snapshot test —
  // replay determinism depends on it. Slots, in run sequence:
  //   preSteps        (state, input, dt, hooks) → optional replacement input — world-level, before
  //                   the entity loop (match-over zeroing, ai toggle, pilot swap, carry snapshot)
  //   entityTimers    (e, dt, state) — always tick (the autoloader doctrine: machinery, not attention)
  //   bodyOwners      (e, input, dt, state, world) → truthy while OWNING the body; any owner
  //                   suppresses the entity's rule + weapon this frame (reaction / drop / …)
  //   entityAsserts   (e, dt, owns, state) — per-frame asserts after ownership settles (charge
  //                   cancel, spawn guard)
  //   rule            RULES[e.rule.type] — unless owned; owned/no-rule entities run suppressedTicks
  //                   instead (boost recovery)
  //   entityActions   (e, input, dt, state, world, owns) — after the rule (weapon / melee / tackle)
  //   worldPasses     (state, input, dt, world, hooks) — after the entity loop (body collisions,
  //                   carry, projectiles, death burst, match)
  // then the camera rule and time += dt, inline.
  const PRE_STEPS = [], ENTITY_TIMERS = [], BODY_OWNERS = [], ENTITY_ASSERTS = [];
  const SUPPRESSED_TICKS = [], ENTITY_ACTIONS = [], WORLD_PASSES = [];
  const reg = (list) => (key, fn, order) => { list.push({ key, fn, order: order ?? 100 }); list.sort((a, b) => a.order - b.order); };
  const registerPreStep = reg(PRE_STEPS);
  const registerEntityTimer = reg(ENTITY_TIMERS);
  const registerBodyOwner = reg(BODY_OWNERS);
  const registerEntityAssert = reg(ENTITY_ASSERTS);
  const registerSuppressedTick = reg(SUPPRESSED_TICKS);
  const registerEntityAction = reg(ENTITY_ACTIONS);
  const registerWorldPass = reg(WORLD_PASSES);
  // the resolved slot order, for the pin test + debugging — keys only, in execution order.
  const pipelineOrder = () => ({
    preSteps: PRE_STEPS.map((p) => p.key),
    entityTimers: ENTITY_TIMERS.map((p) => p.key),
    bodyOwners: BODY_OWNERS.map((p) => p.key),
    entityAsserts: ENTITY_ASSERTS.map((p) => p.key),
    suppressedTicks: SUPPRESSED_TICKS.map((p) => p.key),
    entityActions: ENTITY_ACTIONS.map((p) => p.key),
    worldPasses: WORLD_PASSES.map((p) => p.key),
  });

  // stepWorld(state, input, dt, hooks) — advance every entity one frame: the slot runner. Non-camera
  // entities first (so a follow camera reads updated targets), then the camera. `hooks` supplies
  // renderer seams: `hooks.physics(dt)` steps the shared integrator, `hooks.ground(pos)` returns
  // terrain height. Mutates and returns `state`.
  function stepWorld(state, input, dt, hooks) {
    dt = dt || 1 / 60;
    input = readInput(input);
    hooks = hooks || {};
    {   // (the step's land, for the line tests: landT; what it has said kept while it is the same ground, LAND_KEEP s)
      const G = typeof hooks.ground === 'function' ? hooks.ground : null, now = state.time || 0;
      if (G !== LAND || !LAND_AT || !(now >= LAND_T0 && now < LAND_T0 + LAND_KEEP)) { LAND_AT = new Map(); LAND_T0 = now; }
      LAND = G;
    }
    if (hooks.physics) hooks.physics(dt);
    for (const p of PRE_STEPS) { const ov = p.fn(state, input, dt, hooks); if (ov) input = ov; }
    const world = { byId: state.byId, ground: hooks.ground || null, ...(hooks.surface ? { surface: hooks.surface } : {}), ...(hooks.padAt ? { padAt: hooks.padAt } : {}), colliders: state.colliders || null, ...(state.veils ? { veils: state.veils } : {}), ...(state.seatOf ? { seatOf: state.seatOf } : {}), ...(state.splitView ? { splitView: true } : {}), pilotId: state.pilotId || null, aiEnabled: state.aiEnabled !== false && !(state.match && state.match.over), aiTuning: state.aiTuning || null, get time() { return state.time; }, get cameraYaw() { return state.camera && state.camera.camYaw != null ? state.camera.camYaw : null; }, get lock() { return state.lock || null; } };
    for (const e of state.entities) {
      if (e.isCamera) continue;
      for (const t of ENTITY_TIMERS) t.fn(e, dt, state);
      const owns = {}, ein = seatInput(state, e, input);   // a seated body reads its own seat's input
      let owned = false;
      for (const o of BODY_OWNERS) { const v = !!o.fn(e, ein, dt, state, world); owns[o.key] = v; owned = owned || v; }
      for (const a of ENTITY_ASSERTS) a.fn(e, dt, owns, state);
      const fn = RULES[e.rule.type];
      // Scripted routes still advance. Enemy attack channels (including
      // lingering triggers and missiles independent of the AI) stay quiet.
      if (state.cinematic && e.team === 'foes') {
        e.aiFire = 0; e.frInput = {}; e.lunge = null;
        if (!e.route && !e.glide) e.moving = false;
        continue;
      }
      if (fn && !owned) fn(e, ein, dt, world);
      else for (const s of SUPPRESSED_TICKS) s.fn(e, dt);
      for (const a of ENTITY_ACTIONS) a.fn(e, ein, dt, state, world, owns);
    }
    for (const w of WORLD_PASSES) w.fn(state, input, dt, world, hooks);
    if (state.camera) {
      const fn = RULES[state.camera.rule.type];
      if (fn) fn(state.camera, input, dt, world);
    }
    if (state.seatCams) for (const n in state.seatCams) { const c = state.seatCams[n], fn = RULES[c.rule.type]; if (fn) fn(c, input, dt, world); }   // (a view a seat)
    state.time += dt;
    return state;
  }

  // A SEATED body (spec.seats: seats 2 to 4) reads its own seat's snapshot; every other body the frame's input. `seated` is
  // what a rule's "is this input mine" test adds for them; a seat with no player this frame has its body's rule set by the
  // world's drop (the 'seats' pre-step below). Without seats both read as nothing.
  const seated = (state, e) => !!(state.seatOf && state.seatOf[e.id]);
  const seatInput = (state, e, input) => (state.seatOf && state.seatOf[e.id] ? readInput(input.seats && input.seats[state.seatOf[e.id]])
    : state.turnOf && e.id === state.pilotId && state.turnOf.n > 1 ? readInput(input.seats && input.seats[state.turnOf.n]) : input);   // (turns: the pilot driven by its turn's seat)
  // the seated pilots, seat 1's first: who the AI hunts and who the camera frames
  const pilotsOf = (world) => {
    const out = world.pilotId && world.byId[world.pilotId] ? [world.byId[world.pilotId]] : [];
    if (world.seatOf) for (const id in world.seatOf) if (world.byId[id]) out.push(world.byId[id]);
    return out;
  };
  registerPreStep('seats', (state, input) => {
    if (!state.seatOf) return;
    for (const id in state.seatOf) {
      const e = state.byId[id];
      if (!e) continue;
      const here = !!(input.seats && input.seats[state.seatOf[id]]);
      e.rule = here || state.seatDrop === 'pause' ? e.pilotRule : e.ambientRule;
    }
  }, 25);

  // SUIT SWITCHER: `input.swap` (T press edge) transfers the pilot to the next pilotable
  // entity. The vacated suit drops to its ambient rule where it stands (volatile pilot state
  // cleared so it stands clean); the possessed one takes its pilot rule — loadout, tuning and
  // all. A follow camera tracking the old pilot retargets and eases over. Gated while the
  // current pilot is mid-swing / mid-dodge / charging / airborne — those own the body.
  registerPreStep('pilot-swap', (state, input) => {
    if (input.swap && state.pilotId) {
      // (never onto a body another seat drives)
      const pilotables = state.entities.filter((e) => e.pilotable && !seated(state, e));
      const cur = state.byId[state.pilotId];
      // busy = the body is committed to a maneuver that owns it. The airborne gate is GROUND-only:
      // in SPACE the pilot is never grounded (it floats), so gating on it would refuse EVERY switch —
      // a space suit switches freely (still blocked mid-swing / mid-dodge / mid-charge). A boost
      // HOVER is stable footing, not a maneuver — boost allowed the swap before the hover lift
      // existed, so a hovering pilot still switches.
      const busy = cur && (cur.swingT != null || cur.dodgeT != null || cur.tackleT != null || cur.jumpCharge >= 0 || (!(cur.rule && cur.rule.space) && cur.grounded === false && cur.hovering !== true));
      if (pilotables.length > 1 && !busy) {
        const i = pilotables.findIndex((e) => e.id === state.pilotId);
        const next = pilotables[(i + 1) % pilotables.length];
        if (cur) {
          cur.rule = cur.ambientRule;
          cur.swingT = null; cur.dodgeT = null; cur.tumble = null; cur.invincible = false;
          cur.tackleT = null; cur.tackleDir = null;   // a tackle doesn't survive a pilot transfer
          cur.dashVel = null; cur.jumpCharge = -1; cur.jumpWind = 0; cur.moving = false;
          cur.boostCut = false; cur.boosting = false;   // a melee boost-cancel + boost-armor state don't survive a pilot transfer
          cur.reactionEnded = false;   // a recovery that happened while piloted isn't the ai brain's cue
          cur.comboT = 0; cur.swingCombo = false;   // the combo window doesn't survive a pilot transfer
        }
        next.rule = next.pilotRule;
        next.reactionEnded = false;
        state.pilotId = next.id;
        if (state.camera && state.camera.rule && cur && state.camera.rule.target === cur.id) {
          state.camera.rule.target = next.id;
        }
      }
    }
  }, 30);

  // core's own passes: the carry snapshot (pre-loop) and the post-move separation + carry apply.
  // MOVING-PLATFORM CARRY (setup): snapshot each carrier's pre-step position so the post-pass can
  // inherit its per-tick horizontal delta to grounded riders. No carriers → a no-op.
  registerPreStep('carry-snapshot', (state) => {
    for (const e of state.entities) { if (e.body && e.body.carrier) e._carryFrom = [e.transform.pos[0], e.transform.pos[1], e.transform.pos[2]]; }
  }, 40);
  // SUIT-vs-SUIT solidity (opt-in body.collide): separate overlapping bodies so suits can't fly
  // through each other. After the rules move everyone, before projectiles/cameras read positions.
  registerWorldPass('body-collisions', (state) => stepBodyCollisions(state), 10);
  registerWorldPass('carry', (state) => stepCarry(state), 20);   // riders inherit their carrier's horizontal motion

  // the RULE registry: rule builders (rules-basic.js, all.js, later packs) register into this
  // shared object via Object.assign(RULES, {...}); the step loop resolves e.rule.type against it.
  const RULES = {};

  Object.assign(E, {
    RULES,
    add, sub, scl, clamp, vcopy, smooth, lerp3, fwdXY, rightXY, fwd3, laneNear, TAU, HALF_PI,
    resolveBlocking, resolveBlocking3D, segAabbT, sightBlocked, nearestWallT, landT, normalizeColliders, eggRadius,
    stepBodyCollisions, stepCarry,
    registerNormalize, registerStateInit, runNormalizers, runStateInits,
    ZERO_INPUT, readInput, stepWorld, pipelineOrder, normalizeEntity, createWorld, seated, seatInput, pilotsOf,
    registerPreStep, registerEntityTimer, registerBodyOwner, registerEntityAssert,
    registerSuppressedTick, registerEntityAction, registerWorldPass,
  });
}
