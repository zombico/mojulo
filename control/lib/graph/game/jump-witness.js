// This version is part of the audit order. An earlier walk to the exit cannot certify a jump.
export const JUMP_WALK = 'jump-gaps-v1';

// Read the built course, never the planner's predicted reach. Only support the straight,
// level island format. Deliberately leave additional obstacles and surfaces in the runtime.
export function jumpRoute(m) {
  const pilot = m.entities?.find(e => e.pilotable);
  const goal = m.game?.mechanics?.find(g => g.kind === 'reach-exit');
  const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
  if (pilot?.rule?.type !== 'platform' || !point(pilot.transform?.pos) ||
      !point(goal?.at) || goal.planar !== false || !(goal.radius > 0))
    throw new Error('Jump check needs a platform pilot and a spatial exit.');
  const [x, y, z] = pilot.transform.pos;
  // Only the spawn line is certified. Other ground still participates in the replay.
  const floors = (m.faces ?? []).filter(f => f.group === 'floor' &&
    !(f.corners?.length && (f.corners.every(p => point(p) && p[0] < x) ||
                            f.corners.every(p => point(p) && p[0] > x)))).map(({corners}) => {
    if (corners?.length !== 4 || !corners.every(p => point(p) && p[2] === z))
      throw new Error('Jump check needs level rectangular islands.');
    const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
    if (new Set(xs).size !== 2 || new Set(ys).size !== 2 || new Set(corners.map(p => p.join(','))).size !== 4 ||
        !(Math.min(...xs) < x && x < Math.max(...xs)))
      throw new Error('Jump check needs a straight route through all islands.');
    return [Math.min(...ys), Math.max(...ys)];
  }).sort((a, b) => a[0] - b[0]);
  if (floors.length < 2 || floors.length > 12 || y < floors[0][0] || y >= floors[0][1] ||
      floors.some(([a], i) => i && a <= floors[i-1][1]))
    throw new Error('Jump check needs a starting island and separate landings.');
  const [a, b] = floors.at(-1);
  if (goal.at[0] !== x || goal.at[2] !== z || goal.at[1]-goal.radius <= a || goal.at[1]+goal.radius >= b)
    throw new Error('The exit must lie inside the final landing.');
  const { speed, jumpWindup = 0 } = pilot.rule;
  if (!Number.isFinite(speed) || speed <= 0 || !Number.isFinite(jumpWindup))
    throw new Error('Jump check needs a measured running speed and wind-up.');
  return { floors, spawn: [x,y,z], goal: goal.at, radius: goal.radius, pilot: pilot.id,
    lead: speed * (jumpWindup + 0.13) };
}

// Serialized into the capture page. Only the normal input step changes the world.
// Each trial suppresses one press, keeping all earlier presses. The next trial must
// start from the game's own reset. A final uninterrupted run must win in this page.
export function witnessJumps({ floors, spawn, goal, radius, pilot, lead }, bridge) {
  const cap = window[bridge.g], world = window.__mojCtrl.world, body = world.byId[world.pilotId];
  if (body?.id !== pilot) throw new Error('The controlled pilot differs from the saved route.');
  const dt = 1/60, gaps = floors.length-1, resets = [], round = n => Math.round(n*1000)/1000;
  const distance = (p,q) => Math.hypot(...p.map((n,i) => n-q[i]));
  const step = input => cap[bridge.step]({ dt, input, draw: false });
  const position = () => body.transform.pos;
  const on = i => body.grounded && position()[1] >= floors[i][0] && position()[1] <= floors[i][1]
    && Math.abs(position()[2]-spawn[2]) < .05;
  const finish = (holds, reason, landed) => ({
    probe: cap[bridge.probe](),
    witness: { action: 'jump', holds, gaps, resets, landed, at: position().map(round), reason },
  });
  for (let skip = 0; skip <= gaps; skip++) {
    for (let k = 0; k < 12; k++) step({});
    if (!on(0) || distance(position(),spawn) > .1)
      return finish(false, 'Pilot did not settle at spawn.', 0);
    let landed = 0, pressed = false, airborne = false, held = 0, low = 0, reset = false;
    for (let tick = 0; tick < 1800; tick++) {
      const before = position()[1], edge = floors[landed][1];
      const input = {forward:1};
      if (landed < skip && !pressed && on(landed) && before >= edge-lead) {
        pressed = true;
        input.jump = true;
        held = 36;
      }
      if (held > 0) { input.jumpHeld = true; held--; }
      step(input);
      const p = position();
      low = Math.min(low, p[2]-spawn[2]);
      if (pressed && !body.grounded && p[2] > spawn[2]+.05) airborne = true;
      if (landed < gaps && on(landed+1)) {
        if (!pressed || !airborne)
          return finish(false, 'Crossed gap '+(landed+1)+' without a jump.', landed);
        landed++;
        pressed = false;
        airborne = false;
        held = 0;
      }
      if (window.__mojGame.envelope) {
        const game = cap[bridge.probe]().game;
        const won = game?.ended && game.result === 'success' && landed === gaps && on(gaps)
          && distance(p,goal) <= radius && skip === gaps;
        return finish(!!won, won ? 'Every omission reset the pilot. All jumps together reached the exit.'
          : 'Game ended before the required landings and final exit were witnessed.', landed);
      }
      if (low < -.5 && distance(p,spawn) < .1) {
        if (skip === gaps || landed !== skip || pressed)
          return finish(false, 'The planned jump at gap '+(landed+1)+' failed.', landed);
        resets.push({ omitted: skip+1, drop: round(-low), ticks: tick+1 });
        reset = true;
        break;
      }
      if (low < -30)
        return finish(false, 'Fell more than 30 m without returning to spawn.', landed);
      if (landed < gaps && p[1] > floors[landed+1][1])
        return finish(false, 'Passed a required landing without touching it.', landed);
    }
    if (!reset) return finish(false, 'No reset or finish within 30 seconds of play.', landed);
  }
  return finish(false, 'The final run did not reach the exit.', 0);
}
