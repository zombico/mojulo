// Inlined only for a cast holo table. The game owns the moves. The podiums
// read the active seat and already committed beats without advancing the game.
/* global HA, S, ended, podiums, now, beat, athleteRig, placeAthlete, strideStick, stepHoloArena, stepHolo */
const duelRig = athleteRig({ athletes: HA.characters, bodies: HA.bodies });
const actors = podiums.map((p, i) => {
  if (!duelRig.has(i)) return null;
  const heading = p.back + Math.PI, face = [Math.cos(heading), Math.sin(heading)];
  const actor = duelRig.make(i);
  actor.group.name = 'duelist-' + i;
  return { actor, heading, face, at: p.at };
});
function poseDuelists() {
  actors.forEach((a, i) => {
    if (!a) return;
    const { actor, heading, face, at } = a;
    const stick = strideStick({ at, heading });
    const active = S && !ended && S.side === i;
    const moving = beat && (beat.kind === 'attack' || beat.kind === 'move') && S?.pieces[beat.p]?.side === i;
    const reach = moving ? Math.sin(Math.PI * Math.min(1, beat.t / beat.dur)) : 0;
    const lean = (active ? 0.06 : 0.015) + 0.008 * Math.sin(now * 2 + i) + reach * 0.09;
    for (let j = 0; j < 2; j++) {
      stick.neck[j] += face[j] * lean;
      stick.wristR[j] += face[j] * (0.15 + reach * 0.35);
    }
    stick.wristR[2] += 0.24 + reach * 0.23;
    placeAthlete(actor, stick, { face, ground: 1.13 });
  });
}
poseDuelists();
stepHolo = (t) => { stepHoloArena(t); poseDuelists(); };
window.__mojHolo.characters = () => actors.map((a, i) => a ? HA.characters[i] : null);
