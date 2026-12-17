// Inlined only for a cast holo table. The game owns the moves. The podiums
// read the active seat and already committed beats without advancing the game.
/* global camera, cam, C0, HA, S, ended, line, phase, queue, contestGesture, podiums, now, beat, athleteRig, placeAthlete, strideStick, stepHoloArena, stepHolo */
const duelRig = athleteRig({ athletes: HA.characters, bodies: HA.bodies });
const actors = podiums.map((p, i) => {
  if (!duelRig.has(i)) return null;
  const heading = p.back + Math.PI, face = [Math.cos(heading), Math.sin(heading)];
  const actor = duelRig.make(i);
  actor.group.name = 'duelist-' + i;
  return { actor, heading, face, at: p.at };
});
// The arena creates a new move list on every deal. Keep the presentation
// clock local so a rematch, including a hosted restart, opens afresh.
let deal, entranceAt;
function poseDuelists() {
  if (line !== deal) { deal = line; entranceAt = now; }
  actors.forEach((a, i) => {
    if (!a) return;
    const { actor, heading, face, at } = a;
    const bold = actor.bold;
    const active = S && !ended && S.side === i;
    const moving = beat && (beat.kind === 'attack' || beat.kind === 'move') && S?.pieces[beat.p]?.side === i;
    const t = (now - entranceAt - i * 0.34) / 1.05;
    let stick = strideStick({ at, heading });
    if (S && phase !== 'over') {
      const ready = active ? 0.85 : 0.36;
      stick = contestGesture(stick, face, bold ? 'direct' : 'guard', ready * 0.65 + 0.04 * Math.sin(now * 2 + i), bold);
      if (!line.length && t > 0 && t < 1) {
        stick = contestGesture(stick, face, bold ? 'salute' : 'bow', Math.sin(Math.PI * t));
      }
      if (moving) stick = contestGesture(stick, face, 'direct', Math.sin(Math.PI * beat.t / beat.dur), bold);
    }
    const result = phase === 'over' && ended && (ended.winner === i ? 'win' : ended.winner == null ? 'bow' : 'recover');
    placeAthlete(actor, stick, { face, ground: 1.13, result, frame: now * 60 });
  });
}
poseDuelists();
// During the opening summon only, start side-on to read both silhouettes.
// Rejoin the arena's exact live camera before it accepts a move.
function frameEntrance() {
  if (!S || line.length || !actors.some(Boolean)) return;
  const opening = beat || queue[0];
  if (opening?.kind !== 'summon') return;
  const u = Math.min(1, (opening.t || 0) / opening.dur);
  const ease = 1 - u * u * (3 - 2 * u);
  const angle = cam.yaw + ease * Math.PI * 0.5;
  camera.position.set(cam.focus[0] + Math.cos(angle) * cam.dist, cam.focus[1] + Math.sin(angle) * cam.dist,
    C0[2] + cam.dist * (0.72 - 0.42 * ease));
  camera.lookAt(cam.focus[0], cam.focus[1], cam.focus[2] + 0.4);
}
stepHolo = (t) => { stepHoloArena(t); poseDuelists(); frameEntrance(); };
window.__mojHolo.characters = () => actors.map((a, i) => a ? HA.characters[i] : null);
