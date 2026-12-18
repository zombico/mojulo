/**
 * THE SCENARIO DOCTOR — the brief one scene is written from. An order's event arrives as the client's notes; the
 * doctor collapses what the film already knows around those notes into one block's worth of instructions, so whoever
 * writes the lines (the agent, or the person) holds only what this scene needs: its in, turn and out (block.js), the
 * few points each character shows of a sheet that holds many more (sheet.js), how the scene will be shot, where it
 * sits among the others, and where to write it. It writes no line: the words are the writer's.
 *
 *   doctorBrief(F, id, { played? }) → {      (`played` { <scene id>: seconds }: what the written scenes play, so a
 *                                        film's time is shared from what is really left)
 *     scene, notes,                      the event and the client's words for it
 *     control, step, says,               how much the person keeps (block.js CONTROLS), what this scene waits on
 *                                        (write | settle | theirs) and what to do about it, in a sentence
 *     block: { in?, turn?, out? }, open, the block as far as it is said, and which parts are not
 *     before?, after?,                   the events either side: { id, notes, out? | in?, ends? | begins? }, the joins
 *                                        to hold; where that scene is written, the lines it ends on or begins with
 *     parts: [{ who, style?, status?, register?, shows: [{ n, says, kind?, basis?, named? }], holds } | { who, …, sheet: 'none' }]
 *                                        each character in it: how it plays, the points this scene shows (`n` its
 *                                        place on cast.<who>.sheet; `named` the ones the block's `shows` asks for, the
 *                                        scene's matter, the others colour thrown on the dice) and how many it holds back
 *     camera: { style, shoots, writes, faces? }
 *                                        the scene's camera style (its own, else the film's, else classical), how it
 *                                        covers a scene, and what that asks of the writing: each line of `writes` is a
 *                                        rule of the coverage, of the screenplay or one of the director's notes
 *                                        (actor/coverage.js, camera-styles.js, notes.js, screenplay.js), said before the
 *                                        scene is written, not after; `faces` the words a line's face can be, where the
 *                                        style gives a face a shot (face-acting/emotions.js: any other word is a note)
 *     budget?: { seconds, lines?, words?, a?, from, costs?, film?, says }
 *                                        what the block's `seconds` or `lines` buy, solved on the scene's own clock
 *                                        for this cast (budget.js): an estimate before the words, counted exactly once
 *                                        they are written (the readout's `over-budget` advice). Where the block gives
 *                                        no seconds and the order gives the film a time, the seconds are the scene's
 *                                        share of what is left of it (`from: 'film'`, `film` the split it came from)
 *     drama?: { type, level, seconds, opens?, delays?, resolves?, pending?, withhold? },
 *                                        its beat of the order's dramaturgy (film/dramaturgy.js), where there is one
 *     grammar, method, try }             where the screenplay's grammar is, the stage of the method for this step
 *                                        (the draft-doctor catalyst), and the patch that keeps the work
 *
 *   blockAsk(F, id) → { step, open, try }   the same step for an event that is not the one briefed: what its block
 *                                        waits on, so every block can be settled before the first line is written
 *
 *   filmWords(F) → { scripts: [{ scene, written, script? }], sheets: { <who>: [{ n, says, kind?, basis? }] } }
 *                                        everything written, read back: each scene's script in the cut's order (an
 *                                        unwritten one has none) and each part's whole sheet, its points numbered as a
 *                                        block's `shows` names them. What the joins are mended from
 *
 * The same film gives the same brief; the points a scene shows are thrown on the dramaturgy's seed (0 without one)
 * and the event's id, so another scene shows other points of the same sheet.
 *
 * Pure and deterministic.
 */
import { composeDrama } from '../film/dramaturgy.js';
import { cameraNotes } from './camera-notes.js';
import { isDraft } from '../film/order.js';
import { sceneOrder } from '../film/film.js';
import { pickPoints, sheetErrors, readSheet } from './sheet.js';
import { blockStep, blockOpen, BLOCK_PARTS, BLOCK } from './block.js';
import { speechCosts, solveBudget, splitTime } from './budget.js';

/** the lines of a written neighbour a brief quotes at a join */
const JOIN = 3;
/** the stage of the draft-doctor catalyst (lib/mcp/catalysts/draft-doctor.md) each step is done by */
const STAGE = { write: 'lines', settle: 'collapse', theirs: 'control' };
export { cameraNotes };
const keepBlock = (i, step) => `{ op: 'set', path: '/order/events/${i}/block', value: { in: '…', turn: '…', out: '…', shows: { '<who>': [1] }${step === 'settle' ? ', agreed: true' : ''} } }`;

const SAYS = {
  write: (id, open) => `Write scene ${id} as one block. ${open.length ? `First say its ${open.join(', ')} in a line each (what is true going in, the one thing that turns, what is true coming out), then its lines.` : 'Its in, turn and out are said: write its lines to them.'} Each part shows the points given: the named ones are what this scene is made of, the others colour how they talk and what they do. The rest of a sheet belongs to other scenes; where this one needs a point that is not shown, name it in the block's shows and read again. Write to the camera's notes, and end where the next scene can begin.`,
  settle: (id) => `The person settles this film's beats before its words. Say scene ${id}'s in, turn and out back to them in a line each, with what you would change, and wait for their yes; then keep the block (try) and read again. Write no line yet.`,
  theirs: (id) => `The lines of this film are the person's. Hand them this brief for scene ${id} (the block, each part's points, the camera's notes) and write nothing in their place; keep what they write as they wrote it.`,
};

/** The brief one scene is written from (see the header) */
export function doctorBrief(F, id, { played = {} } = {}) {
  const events = F.order?.events ?? [], i = events.findIndex((e) => e.id === id), n = F.scenes.findIndex((s) => s.id === id);
  if (i < 0 || n < 0) throw new Error(`doctor: '${id}' is not an event of this film's order (${events.map((e) => e.id).join(', ') || 'it was not made to an order'})`);
  const E = events[i], S = F.scenes[n], control = F.order.control ?? 'notes', block = E.block ?? {}, open = blockOpen(block), step = blockStep(control, block);
  const seed = F.order.dramaturgy?.seed ?? 0;
  const parts = E.who.map((w) => {
    const P = { ...F.cast[w], ...S.cast?.[w] }, sheet = F.cast[w]?.sheet;
    const plays = { ...(typeof P.style === 'string' ? { style: P.style } : {}), ...(P.role?.status ? { status: P.role.status } : {}), ...(typeof P.register === 'string' ? { register: P.register } : {}) };
    if (!sheet || sheetErrors(sheet).length) return { who: w, ...plays, sheet: `none: write ${w}'s points first (film: { ref, patch: [{ op: 'set', path: '/cast/${w}/sheet', value: ['…'] }] })` };
    const shows = pickPoints(sheet, { seed, key: `${E.id}|${w}`, show: Array.isArray(block.shows?.[w]) ? block.shows[w] : [] });
    return { who: w, ...plays, shows, holds: sheet.length - shows.length };
  });
  let drama = null;
  if (F.order.dramaturgy) {
    try {
      const B = composeDrama(F.order.dramaturgy, events).beats[i];
      drama = { type: B.type, level: B.level, seconds: B.seconds, ...Object.fromEntries(['opens', 'delays', 'resolves', 'pending'].filter((k) => B[k].length).map((k) => [k, B[k]])), ...(B.withhold ? { withhold: true } : {}) };
    } catch { drama = null; }
  }
  // (the scene's own seconds first; else its share of what is left of the film's)
  const costs = speechCosts(Object.fromEntries(E.who.map((w) => [w, { ...F.cast[w], ...S.cast?.[w] }])));
  const split = block.seconds === undefined ? splitTime(F, played) : null, row = split?.scenes.find((R) => R.id === id && R.state === 'open');
  let budget = solveBudget(block, costs);
  if (row) {
    const open = split.scenes.filter((R) => R.state === 'open').length, film = { seconds: split.seconds, spent: split.spent, held: split.held, left: split.left, open };
    const how = `The film has ${split.seconds} s: the scenes written have spent ${split.spent} s${split.held ? ` and ${split.held} s are held by scenes with a time of their own` : ''}, which ${split.left < 0 ? `is ${-split.left} s past it, with` : `leaves ${split.left} s for`} ${open} scene${open === 1 ? '' : 's'} still to write.`;
    if (row.seconds < BLOCK.seconds[0]) budget = { seconds: row.seconds, from: 'film', film, says: `${how} Nothing is left for this one: cut in the scenes written (the readout says which ran past their share), or ask the person for the time. Write no line into a scene with no time.` };
    else { const B = solveBudget({ ...block, seconds: row.seconds }, costs); budget = { ...B, from: 'film', film, says: `${how} This scene's share is ${row.seconds} s. ${B.says}` }; }
  }
  const said = Object.fromEntries(BLOCK_PARTS.filter((k) => !open.includes(k)).map((k) => [k, block[k].trim()]));
  // (a written neighbour gives the lines the join is made to: the last it says, or the first)
  const lines = (e) => (isDraft(F, e.id) ? [] : String(F.scenes.find((x) => x.id === e.id)?.script ?? '').split('\n').map((l) => l.trim()).filter(Boolean));
  const side = (e, k) => {
    if (!e) return null;
    const L = lines(e), edge = k === 'out' ? L.slice(-JOIN) : L.slice(0, JOIN);
    return { id: e.id, notes: e.notes, ...(typeof e.block?.[k] === 'string' ? { [k]: e.block[k].trim() } : {}), ...(edge.length ? { [k === 'out' ? 'ends' : 'begins']: edge } : {}) };
  };
  const before = side(events[i - 1], 'out'), after = side(events[i + 1], 'in');
  const keep = keepBlock(i, step);
  const words = `{ op: 'set', path: '/scenes/${n}/script', value: 'NAME: the line …' }`;
  return {
    scene: id, notes: E.notes, control, step, says: SAYS[step](id, open),
    block: said, open,
    ...(before ? { before } : {}), ...(after ? { after } : {}),
    parts, camera: cameraNotes(S.camera ?? F.camera),
    ...(budget ? { budget } : {}),
    ...(drama ? { drama } : {}),
    grammar: "get_motion_vocab({ id: 'scene-film' })",
    method: `get_catalyst({ id: 'draft-doctor', stage: '${STAGE[step]}' })`,
    try: step === 'settle' ? `on the person's yes, and not before: film: { ref, patch: [${keep}] }` : `film: { ref, patch: [${step === 'theirs' ? words : open.length ? `${keep}, ${words}` : words}] }`,
  };
}

/** What an event's block waits on, for one that is not the event briefed (see the header) */
export function blockAsk(F, id) {
  const events = F.order?.events ?? [], i = events.findIndex((e) => e.id === id);
  if (i < 0) throw new Error(`doctor: '${id}' is not an event of this film's order`);
  const block = events[i].block ?? {}, step = blockStep(F.order.control ?? 'notes', block), open = blockOpen(block);
  const patch = `film: { ref, patch: [${keepBlock(i, step)}] }`;
  return { step, open, try: step === 'theirs' ? 'the lines are the person\'s: its brief comes with its turn' : step === 'settle' ? `its block can be settled with the person now; on their yes, and not before: ${patch}` : open.length ? `its block can be said now (${patch}); its lines wait for its brief` : 'its block is said; its lines wait for its brief' };
}

/** Everything written in a film, read back (see the header) */
export function filmWords(F) {
  const scripts = sceneOrder(F).map((id) => {
    const S = F.scenes.find((x) => x.id === id), written = !isDraft(F, id);
    return { scene: id, written, ...(written && typeof S.script === 'string' ? { script: S.script } : {}) };
  });
  const sheets = Object.fromEntries(Object.entries(F.cast ?? {}).filter(([, C]) => C?.sheet && !sheetErrors(C.sheet).length).map(([w, C]) => [w, readSheet(C.sheet).map((P, i) => ({ n: i + 1, ...P }))]));
  return { scripts, sheets };
}
