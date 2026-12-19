/**
 * THE MOMENT'S BRIEF — the scenario doctor for a game. A talk scene in a level is a story moment (gameworld/story.js)
 * whose beats hold a script; one that has the person's `notes` and no beats yet is TO WRITE, and this is the brief it
 * is written from, as a film scene's is (doctor.js): its block (block.js), the few points each character shows of its
 * sheet (sheet.js; the hero's and the cast's, gameworld/characters.js), how the level's camera will cover it
 * (camera-notes.js), what the block's seconds or lines buy (budget.js), and where it sits in the game. It writes no
 * line: the words are the writer's.
 *
 * A game's scenes are not in a row, as a film's are: a moment is joined to the play by what STARTS it (its `when`), and
 * to the other moments by FLAGS, the ones it waits on (its `if`, its quest's step) and the ones it sets (its `sets`,
 * its answers'). So the joins a brief holds are those: the moments that set a flag this one needs come before it, the
 * ones that need a flag it sets come after.
 *
 *   storyBriefs(G, { open, acted, order }) → { write?: [{ moment, step, doctor } | { moment, step, open, try }],
 *                                              advice?: [{ id, moment, says, try, spend? }] } | null
 *     G        the world, read (its `toWrite`: the moments to write; its `story`: the ones written)
 *     open     where each moment to write is placed (story.js bindStory's `open`); one that is unplaced has no brief:
 *              the readout's unplaced list says what it lacks
 *     acted    each script of a moment with a block, as acted on its stage (bindStory's `acted`)
 *     order    the story's moment ids as the recipe lists them, so a patch names the right one
 *   `write`: the first moment to write carries its whole brief (`doctor`), the others what their block waits on, so
 *   every block can be settled before a line is written. `advice`: on a moment already written, `unsettled` (the person
 *   settles its beats and never agreed its block) and `over-budget` (it plays past its block's seconds or lines,
 *   counted on its longest way through its answers: the player takes one answer of a choice).
 *
 *   momentBrief(G, id, { placed, order }) → {
 *     moment, notes, control, step, says,   as a film scene's (doctor.js); control is the moment's own
 *     block, open,
 *     where: { level, stage, place?, starts, marks, stands } | { epoch, slot, starts }
 *                                           where it happens, what starts it in words, the names a cross may go to and
 *                                           where each of its people stands
 *     before?: { needs: [flag], from: [{ id, sets, notes?, out?, ends? }] }   what it waits on, and the moments that set it
 *     after?: { sets: [flag], to: [{ id, needs, notes?, in?, begins? }] }     what it sets, and the moments that wait on it
 *     parts, camera, budget?, grammar, method, try }
 *
 * The same world gives the same brief: the points are thrown on the world's seed and the moment's id.
 *
 * Pure and deterministic.
 */
import { pickPoints, sheetErrors } from './sheet.js';
import { blockStep, blockOpen, BLOCK_PARTS } from './block.js';
import { speechCosts, solveBudget, overBudget } from './budget.js';
import { cameraNotes } from './camera-notes.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** the lines of a written moment a brief quotes at a join, and the joins it lists a side */
const JOIN = 3, JOINS = 3;
/** the coverage a level's scene runner shoots a script in (playscape/ui/scene-script.js: actor/coverage.js sceneCuts) */
const GAME_CAMERA = 'classical';
const SLOT = {
  before: 'ahead of its level\'s battle (a walked stage: at its start)', after: 'as its level\'s battle is won (a walked stage: as the hero comes to its exit)',
  begin: 'as its epoch\'s map opens, once a game', end: 'after its epoch\'s last stage',
  opening: 'at the game\'s first boot, before the title', prologue: 'after New Game, before play', ending: 'after the first full clear, before the end card',
};

// what starts a moment, in words
function startsOf(m) {
  const W = m.when ?? {};
  if (W.slot !== undefined) return SLOT[W.slot] ?? `in the slot '${W.slot}'`;
  if (W.reach !== undefined) return `as the hero comes within ${W.reach === true ? 4 : W.reach} m of ${m.where?.place ? `its place (${m.where.place})` : 'whoever stands in it'}`;
  if (W.won !== undefined) return `as the fight '${W.won}' is won`;
  if (W.start !== undefined) return 'as its level starts';
  if (typeof W.on === 'string') return `on the event '${W.on}'`;
  return `on its cue: ${JSON.stringify(W)}`;
}
// every script's text in a moment's beats, and every flag its answers set, inside choices too
const walk = (beats, fn) => { for (const b of beats ?? []) { if (!isObj(b)) continue; fn(b); if (isObj(b.choose) && Array.isArray(b.choose.options)) for (const o of b.choose.options) { if (Array.isArray(o?.sets)) fn({ sets: o.sets }); walk(o?.beats, fn); } } };
// Keep separate endings for paths that supply a requested flag and paths that do not.
// At a fork, disagreeing scripts become unknown until a shared script replaces them.
// This keeps at most two states even through a long sequence of choices.
function joinScript(m, edge, flags) {
  const begins = edge === 'in';
  const grants = (sets) => sets?.some((f) => flags.includes(f));
  function merge(out, hit, line) {
    out.set(hit, out.has(hit) && out.get(hit) !== line ? null : line);
  }
  function visit(beats, states) {
    for (const b of beats ?? []) {
      if (!isObj(b)) continue;
      if (typeof b.script === 'string') {
        for (const [hit, line] of states) if (!begins || line === undefined) states.set(hit, b.script);
      }
      if (!Array.isArray(b.choose?.options)) continue;
      const next = new Map();
      for (const option of b.choose.options) {
        const branch = new Map();
        for (const [hit, line] of states) merge(branch, hit || !!grants(option.sets), line);
        for (const [hit, line] of visit(option.beats, branch)) merge(next, hit, line);
      }
      states = next;
    }
    return states;
  }
  return visit(m.beats, new Map([[begins || !!grants(m.sets), undefined]])).get(true);
}
const setsOf = (m) => { const out = new Set(m.sets ?? []); walk(m.beats, (b) => { for (const f of b.sets ?? []) out.add(f); }); return [...out]; };
// the flags a moment waits on: its own conditions' and its quest step's
function gatesOf(quests) {
  const out = {};
  for (const q of quests ?? []) q.steps.forEach((s, j) => { const wait = j ? q.steps[j - 1].done : q.starts; if (wait) for (const id of s.moments ?? []) (out[id] ||= []).push(wait); });
  return out;
}
const needsOf = (m, gates) => [...new Set([...[].concat(m.if ?? []).filter((c) => isObj(c) && typeof c.flag === 'string').map((c) => c.flag), ...(gates[m.id] ?? [])])];
// the scripts on a moment's longest way through its answers (their places in scriptsIn's order): the player takes one
// answer of a choice, so the scripts under the others are not played beside it
function longestWay(beats, seconds) {
  let k = 0;
  const sum = (P) => P.reduce((x, n) => x + (seconds[n] ?? 0), 0);
  const go = (list) => {
    const out = [];
    for (const b of list ?? []) {
      if (!isObj(b)) continue;
      if (b.script !== undefined) out.push(k++);
      if (isObj(b.choose) && Array.isArray(b.choose.options)) { let best = null; for (const o of b.choose.options) { const P = go(o?.beats); if (!best || sum(P) > sum(best)) best = P; } out.push(...(best ?? [])); }
    }
    return out;
  };
  return go(beats);
}
const linesOf = (text) => String(text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);

const SAYS = {
  write: (id, open) => `Write moment ${id} as one block. ${open.length ? `First say its ${open.join(', ')} in a line each (what is true going in, the one thing that turns, what is true coming out), then its lines.` : 'Its in, turn and out are said: write its lines to them.'} Each part shows the points given: the named ones are what this scene is made of, the others colour how they talk and what they do. The rest of a sheet belongs to other moments; where this one needs a point that is not shown, name it in the block's shows and read again. The player is HERO: what they decide is a choice between two scripts, never a line written for them to agree with. Write to the camera's notes; begin from what starts it, and end on what it sets. Until it has beats the moment lays nothing in its level.`,
  settle: (id) => `The person settles this moment's beats before its words. Say ${id}'s in, turn and out back to them in a line each, with what you would change, and wait for their yes; then keep the block (try) and read again. Write no line yet.`,
  theirs: (id) => `The lines of this moment are the person's. Hand them this brief for ${id} (the block, each part's points, the camera's notes) and write nothing in their place; keep what they write as they wrote it.`,
};
const keepBlock = (i, step) => `{ op: 'set', path: '/story/${i}/block', value: { in: '…', turn: '…', out: '…', shows: { '<who>': [1] }${step === 'settle' ? ', agreed: true' : ''} } }`;
const keepWords = (i) => `{ op: 'set', path: '/story/${i}/beats', value: [{ script: 'NAME: the line …' }] }`;
const sheetOf = (G, w) => (w === 'hero' ? G.characters?.hero?.sheet : G.characters?.cast?.[w]?.sheet);
const sheetPath = (w) => (w === 'hero' ? '/characters/hero/sheet' : `/characters/cast/${w}/sheet`);
const actorOf = (G, w) => (w === 'hero' ? G.characters?.hero?.actor : G.characters?.cast?.[w]?.actor) ?? {};
const everyMoment = (G) => [...(G.story ?? []), ...(G.toWrite ?? [])].filter((m) => m.slides === undefined);

/** The brief one moment is written from (see the header) */
export function momentBrief(G, id, { placed = null, order = [] } = {}) {
  const all = everyMoment(G), m = all.find((x) => x.id === id);
  if (!m) throw new Error(`doctor: '${id}' is not a moment of this game's story (${all.map((x) => x.id).join(', ') || 'it has none'})`);
  const i = Math.max(0, order.indexOf(id)), control = m.control ?? 'notes', block = m.block ?? {}, open = blockOpen(block), step = blockStep(control, block);
  const who = ['hero', ...(m.who ?? [])];
  const parts = who.map((w) => {
    const A = actorOf(G, w), sheet = sheetOf(G, w), name = w === 'hero' ? null : G.characters?.cast?.[w]?.name;
    const plays = { ...(name ? { name } : {}), ...(typeof A.style === 'string' ? { style: A.style } : {}), ...(A.role?.status ? { status: A.role.status } : {}), ...(typeof A.register === 'string' ? { register: A.register } : {}) };
    if (!sheet || sheetErrors(sheet).length) return { who: w, ...plays, sheet: `none: write ${w}'s points first (design_game({ ref, patch: [{ op: 'set', path: '${sheetPath(w)}', value: ['…'] }] }))` };
    const shows = pickPoints(sheet, { seed: G.seed ?? 0, key: `${m.id}|${w}`, show: Array.isArray(block.shows?.[w]) ? block.shows[w] : [] });
    return { who: w, ...plays, shows, holds: sheet.length - shows.length };
  });
  // THE JOINS: by flags (see the header). A written neighbour gives the lines the join is made to
  const gates = gatesOf(G.quests), needs = needsOf(m, gates), sets = setsOf(m);
  const side = (x, k, flags) => {
    const L = linesOf(joinScript(x, k, flags)), edge = k === 'out' ? L.slice(-JOIN) : L.slice(0, JOIN);
    return { id: x.id, [k === 'out' ? 'sets' : 'needs']: flags, ...(x.notes ? { notes: x.notes } : {}), ...(typeof x.block?.[k] === 'string' ? { [k]: x.block[k].trim() } : {}), ...(edge.length ? { [k === 'out' ? 'ends' : 'begins']: edge } : {}) };
  };
  const from = all.filter((x) => x.id !== id).map((x) => [x, setsOf(x).filter((f) => needs.includes(f))]).filter(([, f]) => f.length).slice(0, JOINS).map(([x, f]) => side(x, 'out', f));
  const to = all.filter((x) => x.id !== id).map((x) => [x, needsOf(x, gates).filter((f) => sets.includes(f))]).filter(([, f]) => f.length).slice(0, JOINS).map(([x, f]) => side(x, 'in', f));
  const starts = startsOf(m);
  const where = placed?.epoch !== undefined ? { epoch: placed.epoch, slot: placed.slot, starts }
    : { level: placed?.level ?? m.where?.level, ...(placed?.node ? { stage: placed.node } : {}), ...(placed?.place ? { place: placed.place } : {}), starts, ...(placed?.places ? { marks: placed.places } : {}), ...(placed?.stands && Object.keys(placed.stands).length ? { stands: placed.stands } : {}) };
  const marks = placed?.places ? `a cross, a turn or a look goes to a person or a named place, and one to neither leaves the moment unplaced: this stage's places are ${placed.places.join(', ')}, and a person is gone to by name`
    : 'a cross, a turn or a look goes to a person or a named place, and one to neither leaves the moment unplaced: this moment is bound to no stage here, so send a move to a person';
  const B = solveBudget(block, speechCosts(Object.fromEntries(who.map((w) => [w, actorOf(G, w)]))));
  const budget = B ? { ...B, says: `${B.says.replace(/ Write under it, then read the film: the scene as played is counted exactly\.$/, '')} Write under it, then read the game: the moment as acted on its stage is counted exactly. In play a line also holds for the player's press, so this is the least it runs.` } : null;
  const said = Object.fromEntries(BLOCK_PARTS.filter((k) => !open.includes(k)).map((k) => [k, block[k].trim()]));
  const keep = keepBlock(i, step), words = keepWords(i);
  return {
    moment: id, notes: m.notes ?? null, control, step, says: SAYS[step](id, open),
    block: said, open, where,
    ...(needs.length || from.length ? { before: { needs, ...(from.length ? { from } : {}) } } : {}), ...(sets.length || to.length ? { after: { sets, ...(to.length ? { to } : {}) } } : {}),
    parts, camera: cameraNotes(GAME_CAMERA, { marks }),
    ...(budget ? { budget } : {}),
    grammar: "get_play_vocab({ id: 'ui-scenes' })",
    method: "get_catalyst({ id: 'draft-doctor', stage: 'game' })",
    try: step === 'settle' ? `on the person's yes, and not before: design_game({ ref, patch: [${keep}] })` : `design_game({ ref, patch: [${step === 'theirs' ? words : open.length ? `${keep}, ${words}` : words}] }); a choice, a wait or a shot may sit between two scripts`,
  };
}

/** What a game's story asks of the writing now (see the header) */
export function storyBriefs(G, { open = [], acted = [], order = [] } = {}) {
  const at = (id) => { const k = order.indexOf(id); return k < 0 ? order.length : k; };
  const pending = (G.toWrite ?? []).filter((m) => open.some((o) => o.id === m.id)).sort((a, b) => at(a.id) - at(b.id));
  const write = pending.map((m, n) => {
    const block = m.block ?? {}, step = blockStep(m.control ?? 'notes', block), gaps = blockOpen(block), i = Math.max(0, order.indexOf(m.id));
    if (n === 0) return { moment: m.id, step, doctor: momentBrief(G, m.id, { placed: open.find((o) => o.id === m.id), order }) };
    const patch = `design_game({ ref, patch: [${keepBlock(i, step)}] })`;
    return { moment: m.id, step, open: gaps, try: step === 'theirs' ? 'the lines are the person\'s: its brief comes with its turn' : step === 'settle' ? `its block can be settled with the person now; on their yes, and not before: ${patch}` : gaps.length ? `its block can be said now (${patch}); its lines wait for its brief` : 'its block is said; its lines wait for its brief' };
  });
  const advice = [], s = (n) => (n === 1 ? '' : 's');
  for (const m of G.story ?? []) {
    if ((m.block === undefined && m.control !== 'beats') || m.slides !== undefined) continue;
    const i = Math.max(0, order.indexOf(m.id)), every = acted.filter((a) => a.id === m.id).sort((a, b) => a.script - b.script).map((a) => a.scene);
    // (counted on its longest way through its answers: a script under an answer not taken is not played)
    const way = longestWay(m.beats, every.map((S) => S.seconds)), scenes = way.map((k) => every[k]).filter(Boolean), forked = scenes.length < every.length;
    if (scenes.length && (m.control ?? 'notes') === 'beats' && blockStep('beats', m.block) === 'settle') {
      advice.push({ id: 'unsettled', moment: m.id, says: `moment ${m.id} has lines, but the person settles its beats and its in, turn and out were never agreed`, try: `say its block back to them; on their yes: design_game({ ref, patch: [{ op: 'set', path: '/story/${i}/block', value: { in: '…', turn: '…', out: '…', agreed: true } }] }). Lines they wrote themselves stand as written` });
    }
    const O = scenes.length ? overBudget(m.block, scenes) : null;
    if (!O) continue;
    const { spend } = O;
    advice.push({
      id: 'over-budget', moment: m.id,
      says: `moment ${m.id}${forked ? ', on its longest way through its answers,' : ''} ${O.over ? `plays ${spend.seconds} s against its ${m.block.seconds} s, ${O.over} s over` : ''}${O.over && O.extra ? ', and ' : ''}${O.extra ? `has ${spend.lines} lines against its ${m.block.lines}` : ''}. Its ${spend.lines} line${s(spend.lines)} take ${spend.speech} s, its crosses ${spend.moves} s, the rest (waits, looks, turns, the lead and tail) ${spend.rest} s; in play each line also holds for the player's press.`,
      try: `cut about ${O.cut} line${s(O.cut)} (its dearest: ${O.dearest.map((L) => `line ${L.n}, ${L.seconds} s: ${L.who.toUpperCase()}: ${L.says}`).join('; ')}), or the waits and crosses; or ask the person for the time: design_game({ ref, patch: [{ op: 'set', path: '/story/${i}/block/${O.over ? 'seconds' : 'lines'}', value: ${O.over ? Math.ceil(spend.seconds) : spend.lines} }] })`,
      spend,
    });
  }
  return write.length || advice.length ? { ...(write.length ? { write } : {}), ...(advice.length ? { advice } : {}) } : null;
}
