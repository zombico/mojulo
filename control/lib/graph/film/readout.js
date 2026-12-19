/**
 * readout — what a film's studio says of it: each scene as played (its parts, lines, seconds, shots, recordings, dubs,
 * set, its board's approval), each department's state and its advice, the waves, and what to do next. The door
 * (lib/mcp/tools/film.js) does the IO (each scene's set read and recordings bound, its plan) and hands the results in.
 * It advises and never refuses: a scene whose script will not play is said, by name, and the film reads on.
 *
 *   filmReadout(F, played, { approvals?, made?, ref? }) → { title, scenes, departments, waves, advice, next, approved }
 *     (an order's first unwritten event is advised with the scenario doctor's brief, `doctor`: scenario/doctor.js)
 *     played  { <scene id>: { plan?: { S, coverage, notes }, set?, advice?: [], error?: <message> } }
 *     approvals  { <scene id>: { board: <stamp>, at } } (the person's, per scene: actor's eyes gate)
 *     sets    [{ id, ref, kind?, show?, asked?, read?, unread? }]: each set's world, and what a place asked for in words
 *             read (the door reads the worlds)
 *     made    { storyboard?, animatic?, native?: { motion_ref, scenes, pending?, cut?: { stamp } }, blender?: { motion_ref, scenes: { <id>: { stamp } }, pending? } }
 *     progress  the render worker's record (scripts/render-film.mjs render.json), read by the door: { dir, scenes:
 *               { <id>: { preset, frames, done, encoded } }, cut }
 *
 * Pure.
 */
import { composeDrama, followsPlan } from './dramaturgy.js';
import { DEPARTMENTS, ADVICE_HOME, departmentWaves, departmentStates } from './departments.js';
import { sceneLook } from '../scene/studio-looks.js';
import { sceneOrder, sceneStamp } from './film.js';
import { orderReadout, isDraft } from './order.js';
import { proposeLocation } from './location.js';
import { doctorBrief, blockAsk } from '../scenario/doctor.js';
import { blockStep, BLOCK } from '../scenario/block.js';
import { overBudget, splitTime, BUDGET } from '../scenario/budget.js';

const r3 = (v) => Math.round(v * 1000) / 1000;

/** what a hand-back was made of: every scene's stamp, in order (a change since reads as not current) */
export const orderStamp = (F) => sceneOrder(F).map((id) => sceneStamp(F, id)).join('.');

/** The film's readout (see the header) */
export function filmReadout(F, played, { approvals = {}, made = {}, ref = null, progress = null, sets = null } = {}) {
  const order = sceneOrder(F), advice = [];
  const scenes = order.map((id) => {
    const P = played[id] ?? {}, stamp = sceneStamp(F, id), A = approvals[id];
    const approval = A ? (A.board === stamp ? 'approved' : 'stale') : 'open';
    const row = { id, stamp, look: sceneLook(F, F.scenes.find(s => s.id === id)), ...(F.scenes.find((s) => s.id === id).set ? { set: F.scenes.find((s) => s.id === id).set } : {}), board: approval };
    // (an event of an order nobody has written yet is said below, as unwritten, with the client's notes)
    if (P.error && isDraft(F, id)) return { ...row, unwritten: true };
    if (P.error) { advice.push({ id: 'scene-refused', scene: id, says: `scene ${id} does not play: ${P.error}`, try: 'mend the scene\'s script or cast (the message names what it takes)' }); return { ...row, error: P.error }; }
    const S = P.plan.S, turns = S.turns;
    for (const n of P.plan.notes ?? []) advice.push({ ...n, scene: id });
    for (const a of P.advice ?? []) advice.push({ ...a, scene: id });
    const recorded = turns.filter((T) => T.recording).length;
    if (recorded && recorded < turns.length) advice.push({ id: 'part-voiced', scene: id, says: `scene ${id}: ${recorded} of ${turns.length} lines are recorded (lines ${turns.map((T, k) => (T.recording ? null : k + 1)).filter(Boolean).join(', ')} are read from their words)`, try: 'record the rest (the voice worker, in each part\'s voice), or none: a scene is timed by one or the other throughout' });
    if (approval === 'stale') advice.push({ id: 'stale', scene: id, says: `scene ${id} changed since its board was approved`, try: 'run its storyboard again and look before approving it again' });
    else if (approval === 'open' && made.storyboard) advice.push({ id: 'unapproved', scene: id, says: `scene ${id}'s board is not approved`, try: `look at it in the film's book and approve it: film: { ref, approve: { ${id}: 'board' } }` });
    const pr = progress?.scenes?.[id];
    return {
      ...row, ...(pr ? { render: pr } : {}), parts: Object.keys(S.actors), lines: turns.length, seconds: r3(S.seconds), shots: P.plan.coverage.shots.length,
      ...(recorded ? { recorded } : {}), ...(F.scenes.find((s) => s.id === id).dub ? { dubs: Object.keys(F.scenes.find((s) => s.id === id).dub) } : {}),
      ...(P.set ? { place: { world: P.set.ref, title: P.set.title, places: P.set.places } } : {}),
    };
  });
  // (a film made to order: an event the client gave as notes only still plays its holding screenplay)
  // The first of them in the order carries the scenario doctor's brief (scenario/doctor.js): one block is written at a
  // time, from what this scene needs and no more; the next read briefs the next
  const playedSeconds = Object.fromEntries(scenes.filter((s) => typeof s.seconds === 'number').map((s) => [s.id, s.seconds]));
  let briefed = null;
  for (const E of F.order?.events ?? []) if (isDraft(F, E.id)) {
    if (briefed) {
      // (a later one says only what its block waits on: every block can be settled before the first line is written)
      const ask = blockAsk(F, E.id);
      advice.push({ id: 'unwritten', scene: E.id, says: `scene ${E.id} is not written yet: it is briefed once ${briefed} is written, a scene at a time. The client's notes: ${E.notes}`, step: ask.step, try: ask.try });
      continue;
    }
    const doctor = doctorBrief(F, E.id, { played: playedSeconds });
    briefed = E.id;
    advice.push({ id: 'unwritten', scene: E.id, says: `scene ${E.id} is not written yet. The client's notes: ${E.notes}`, try: `${doctor.step === 'write' ? 'write it from the doctor\'s brief' : doctor.step === 'settle' ? 'settle its block with the person first' : 'the lines are the person\'s: hand them the doctor\'s brief'}: ${doctor.try}`, doctor });
  }
  // THE BUDGET (scenario/budget.js): a written scene set against the seconds and lines its block allows, counted on
  // the scene as played: what is over, where the time goes, and the lines that cost most
  for (const [i, E] of (F.order?.events ?? []).entries()) {
    const S = played[E.id]?.plan?.S, O = S && !isDraft(F, E.id) ? overBudget(E.block, S) : null;
    if (!O) continue;
    const { spend } = O, s = (n) => (n === 1 ? '' : 's');
    advice.push({
      id: 'over-budget', scene: E.id,
      says: `scene ${E.id} ${O.over ? `plays ${spend.seconds} s against its ${E.block.seconds} s, ${O.over} s over` : ''}${O.over && O.extra ? ', and ' : ''}${O.extra ? `has ${spend.lines} lines against its ${E.block.lines}` : ''}. Its ${spend.lines} line${s(spend.lines)} take ${spend.speech} s, its crosses ${spend.moves} s, the rest (waits, looks, turns, the lead and tail) ${spend.rest} s.`,
      try: `cut about ${O.cut} line${s(O.cut)} (its dearest: ${O.dearest.map((L) => `line ${L.n}, ${L.seconds} s: ${L.who.toUpperCase()}: ${L.says}`).join('; ')}), or the waits and crosses; or ask the person for the time: film: { ref, patch: [{ op: 'set', path: '/order/events/${i}/block/${O.over ? 'seconds' : 'lines'}', value: ${O.over ? Math.ceil(spend.seconds) : spend.lines} }] }`,
      spend,
    });
  }
  // THE FILM'S TIME (scenario/budget.js splitTime): one total shared among the scenes. Past it, how far, and the
  // written scenes furthest past the share they would have had; nothing left for a scene still to write is said too
  const time = splitTime(F, playedSeconds);
  if (time) {
    const open = time.scenes.filter((R) => R.state === 'open'), starved = open.filter((R) => R.seconds < BLOCK.seconds[0]);
    if (time.over || starved.length) {
      const past = time.scenes.filter((R) => R.state === 'spent' && R.seconds > R.fair + BUDGET.slack).sort((a, b) => (b.seconds - b.fair) - (a.seconds - a.fair)).slice(0, 3);
      advice.push({
        id: 'over-time',
        says: `${time.over ? `the film's scenes take ${Math.round((time.spent + time.held) * 100) / 100} s against its ${time.seconds} s, ${time.over} s over` : `the film's ${time.seconds} s are spent (${time.spent} s written, ${time.held} s held)`}${starved.length ? `${time.over ? ', and' : ':'} nothing is left for ${starved.map((R) => R.id).join(', ')}, still to write` : ''}.${past.length ? ` Furthest past their share: ${past.map((R) => `${R.id} (${R.seconds} s against ${R.fair} s)`).join(', ')}.` : ''}`,
        try: `cut in ${past.length ? past.map((R) => R.id).join(', ') : 'the scenes written'}; or ask the person for the time: film: { ref, patch: [{ op: 'set', path: '/order/seconds', value: ${Math.ceil(time.spent + time.held + starved.length * BLOCK.seconds[0])} }] }`,
        time,
      });
    }
  }
  // (the person settles this film's beats: a scene with lines and no agreed block went past them)
  if (F.order?.control === 'beats') for (const [i, E] of F.order.events.entries()) {
    if (isDraft(F, E.id) || E.directed || F.scenes.find((s) => s.id === E.id)?.cinematic || blockStep('beats', E.block) !== 'settle') continue;
    advice.push({ id: 'unsettled', scene: E.id, says: `scene ${E.id} has lines, but the person settles this film's beats and its in, turn and out were never agreed`, try: `say its block back to them; on their yes: film: { ref, patch: [{ op: 'set', path: '/order/events/${i}/block', value: { in: '…', turn: '…', out: '…', agreed: true } }] }. Lines they wrote themselves stand as written` });
  }
  // THE SET DEPARTMENT'S LOCATION JOB (film/location.js): a scene with no set plays on a bare stage; where its words
  // name a place (a client's notes on the event, else its script), the place is proposed, with the hour they name
  F.scenes.forEach((S, i) => {
    if (S.set !== undefined) return;
    const P = proposeLocation(F.order?.events?.find((e) => e.id === S.id)?.notes ?? S.script);
    if (!P) return;
    const id = Object.hasOwn(F.sets ?? {}, S.id) ? `${S.id}-set` : S.id;
    const patch = [{ op: 'set', path: `/sets/${id}`, value: P.ask }, { op: 'set', path: `/scenes/${i}/set`, value: id }, ...(P.hour && S.hour === undefined ? [{ op: 'set', path: `/scenes/${i}/hour`, value: P.hour }] : [])];
    advice.push({ id: 'no-set', scene: S.id, says: `scene ${S.id} has no set and plays on a bare stage. Its words (${P.from.join(', ')}) ask for ${P.kind === 'room' ? `a ${P.ask.room} room` : P.kind === 'geotown' ? 'a street of houses' : P.kind === 'geocity' ? 'a city' : 'a land'}${P.hour && S.hour === undefined ? `, at ${P.hour}` : ''}`, try: `film: { ref, patch: ${JSON.stringify(patch)} }`, proposal: P });
  });
  // (a set asked for in words: a word nothing read is said, with what was read, so the words can be mended)
  for (const T of sets ?? []) if (T.unread?.length) advice.push({ id: 'words-unread', set: T.id, says: `the set ${T.id} did not read: ${T.unread.join(', ')} (it read: ${T.read.join(', ') || 'nothing'})`, try: `say it in words a place is made of (the land, what grows, the water, the sky, the hour), or dress the scene with it: film: { ref, patch: [{ op: 'set', path: '/sets/${T.id}/words', value: '…' }] }` });
  // (the cast: a part with no body plays the default hero; a part no scene names)
  for (const [w, C] of Object.entries(F.cast)) {
    if (C.persona === undefined && C.hero === undefined) advice.push({ id: 'no-body', part: w, says: `${w} has no persona or hero: the default realistic hero plays the part`, try: `cast it: cast.${w}.persona (create_character as 'persona') or cast.${w}.hero` });
    if (!F.scenes.some((S) => Object.hasOwn(S.cast, w))) advice.push({ id: 'idle-part', part: w, says: `${w} is in no scene`, try: 'give the part a scene, or take it out of the cast' });
  }
  const drama = F.order?.dramaturgy && composeDrama(F.order.dramaturgy, F.order.events);
  if (drama) {
    advice.push(...drama.advice);
    if (order.join('/') !== drama.beats.map(b => b.id).join('/')) advice.push({ id: 'edit-order', says: 'The edit differs from the planned event order.', try: 'Review the setup and payoff in playback order.' });
    for (const beat of drama.beats) {
      const row = scenes.find(s => s.id === beat.id);
      if (!row) continue;
      beat.authored = !followsPlan(F.scenes.find(s => s.id === beat.id), F.order.events.find(e => e.id === beat.id), beat);
      row.drama = beat;
      if (Math.abs(row.seconds - beat.seconds) > 0.05) advice.push({ id: 'pace-drift', scene: beat.id, says: 'Planned ' + beat.seconds + 's, plays ' + row.seconds + 's.', try: 'Check authored timing before changing the script.' });
    }
  }
  const approved = scenes.length > 0 && scenes.every((s) => s.board === 'approved');
  const states = departmentStates(F, advice, { approved });
  const departments = DEPARTMENTS.filter(d => drama || d.id !== 'dramaturgy').map((D) => ({ id: D.id, name: D.name, owner: D.owner, state: states[D.id], does: D.does, advice: advice.filter((a) => ADVICE_HOME[a.id] === D.id).length }));
  const waves = departmentWaves().map(w => w.filter(id => drama || id !== 'dramaturgy'));
  // (what to do next: the advised departments in wave order, then the runs a film goes through)
  const next = [];
  for (const wave of waves) for (const id of wave) {
    const own = advice.filter((a) => ADVICE_HOME[a.id] === id && id !== 'render');
    if (own.length) next.push({ department: id, says: `${DEPARTMENTS.find((D) => D.id === id).name}: ${own.length} to answer, first: ${own[0].says}`, try: own[0].try });
  }
  if (!made.storyboard) next.push({ department: 'render', says: 'no boards yet', try: "film: { ref, run: 'storyboard' } (seconds: no actor minted)" });
  else if (!approved) next.push({ department: 'render', says: `${scenes.filter((s) => s.board !== 'approved').length} of ${scenes.length} boards to look at`, try: "read the book, then film: { ref, approve: { <scene>: 'board' } }" });
  else if (!made.animatic) next.push({ department: 'render', says: 'the boards are approved', try: "film: { ref, run: 'animatic' } (the cut, with its sound)" });
  // (the film: shot in mojulo; a film already made for Blender is not asked for another)
  else if ((!made.native && !made.blender) || made.native?.pending?.length || (made.native && !made.blender && made.native.cut?.stamp !== orderStamp(F))) next.push({ department: 'render', says: made.native?.pending?.length ? `${made.native.pending.length} scene(s) still to shoot` : made.native ? 'the film changed since it was shot' : 'the cut is made', try: "film: { ref, run: 'film' } (the film shot in mojulo: the cast on each set, what its world moves in the picture; minutes a scene, resumable)" });
  else if (!made.blender || made.blender.pending?.length) next.push({ department: 'render', says: made.blender?.pending?.length ? `${made.blender.pending.length} scene(s) still to film` : 'the film is shot', try: "the high-end film, where it is wanted: film: { ref, run: 'blender' } (the same film lit and rendered in Blender; each actor minted: minutes a scene; resumable)" });
  else if (progress && !progress.cut) {
    const left = scenes.filter((s) => !s.render?.encoded);
    next.push({ department: 'render', says: left.length ? `${left.length} scene(s) to render in Blender (${left.map((s) => `${s.id} ${s.render ? `${s.render.done}/${s.render.frames}` : 'not started'}`).join(', ')})` : 'every scene is rendered; the cut is not', try: `on a machine with Blender: node scripts/render-film.mjs ${progress.dir} --preset final (resumable: run it again to go on)` });
  }
  // (made to order: how far each event has got, and the hand-back once every one is where the client asked)
  const brief = orderReadout(F, scenes, { made, progress });
  if (brief?.ready && made.delivered?.stamp !== orderStamp(F)) next.push({ department: 'render', says: `the order is ready to hand back${brief.from ? ` to ${brief.from}` : ''}`, try: 'film: { ref, deliver: true }' });
  return {
    ...(drama ? { dramaturgy: drama } : {}), ...(ref ? { ref } : {}), title: F.title ?? null, ...(sets?.length ? { sets } : {}), ...(brief ? { order: { ...brief, ...(time ? { time } : {}), ...(made.delivered ? { delivered: { at: made.delivered.at, current: made.delivered.stamp === orderStamp(F) } } : {}) } } : {}), scenes, departments, waves, advice: advice.map((a) => ({ ...a, department: ADVICE_HOME[a.id] ?? 'script' })),
    next, approved, ...(ref ? { book: `/api/sketches/${encodeURIComponent(ref)}/bible?book=film` } : {}),
  };
}
