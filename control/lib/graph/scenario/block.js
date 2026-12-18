/**
 * THE BLOCK — one scene's worth of script as an input and an output: what is true as it opens, the one thing that
 * turns in it, what is true as it closes. A pile of ideas is collapsed to this before a line is written, so the lines
 * have one job, and two blocks join where one's `out` is the next one's `in`.
 *
 *   block: { in?: '<what is true going in>', turn?: '<the one thing that changes>', out?: '<what is true coming out>',
 *            shows?: { <who>: [<n>, …] }, agreed?: true }
 *
 * Kept on an order's event (film/order.js) beside the client's notes: the notes are what was asked for, the block what
 * the scene will do about it. `agreed` is the person's yes to the in, the turn and the out, said before the words are
 * written; nothing else sets it (beats they hand over as settled are that yes, and they are told how the block reads them). `shows` names the points of each part's sheet (sheet.js) this scene is made of, by
 * their place on the sheet counted from 1: what the turn reveals, uses or hides behind. They are always in the scene's
 * brief; a sheet's secret is shown nowhere else.
 *
 * CONTROL — how much of the writing the person keeps, a word on the order (CONTROLS):
 *   notes   they gave the notes; the block and the words are written for them, and they see the board (the default)
 *   beats   they settle each block's in, turn and out before its words are written
 *   words   the lines are theirs: they are handed the brief and write them; nothing is written for them
 *
 *   blockErrors(B, at, sheets?) → error lines (empty = valid); `sheets` { <who>: <points on its sheet> } for the parts
 *                             in the scene, where known: a place past the end of a sheet is then said
 *   controlErrors(v, at)      → error lines
 *   blockStep(control, block) → 'theirs' (the person writes it) | 'settle' (ask for the block's yes first) | 'write'
 *   blockOpen(block)          → which of in, turn, out is not said yet
 *
 * Pure data and its checks.
 */
export const CONTROLS = Object.freeze(['notes', 'beats', 'words']);
export const BLOCK_PARTS = Object.freeze(['in', 'turn', 'out']);
export const BLOCK = Object.freeze({ says: 240 });
const BLOCK_KEYS = [...BLOCK_PARTS, 'shows', 'agreed'];
const isPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Error lines for an event's block (see the header) */
export function blockErrors(B, at = 'block', sheets = null) {
  if (!isPlain(B)) return [`${at}: { in?, turn?, out?, shows?, agreed? }: what is true going in, the one thing that turns, what is true coming out`];
  const errs = [], extra = Object.keys(B).filter((k) => !BLOCK_KEYS.includes(k));
  if (extra.length) errs.push(`${at}: a block takes ${BLOCK_KEYS.join(', ')} (not ${extra.join(', ')})`);
  for (const k of BLOCK_PARTS) if (B[k] !== undefined && (typeof B[k] !== 'string' || !B[k].trim() || B[k].length > BLOCK.says)) errs.push(`${at}.${k}: words, up to ${BLOCK.says} letters`);
  if (B.shows !== undefined) {
    const shape = `${at}.shows: { <who>: [<n>, …] }, the points of each part's sheet this scene is made of, by their place on the sheet from 1`;
    if (!isPlain(B.shows) || Object.values(B.shows).some((v) => !Array.isArray(v) || !v.length || v.some((k) => !Number.isInteger(k) || k < 1) || new Set(v).size !== v.length)) errs.push(shape);
    else if (sheets) for (const [w, v] of Object.entries(B.shows)) {
      if (!Object.hasOwn(sheets, w)) errs.push(`${at}.shows.${w}: '${w}' is not in this scene (${Object.keys(sheets).join(', ')})`);
      else if (!sheets[w]) errs.push(`${at}.shows.${w}: ${w} has no sheet yet (cast.${w}.sheet)`);
      else if (v.some((k) => k > sheets[w])) errs.push(`${at}.shows.${w}: ${w}'s sheet has ${sheets[w]} points (not ${v.filter((k) => k > sheets[w]).join(', ')})`);
    }
  }
  if (B.agreed !== undefined && B.agreed !== true) errs.push(`${at}.agreed: true once the person has said yes to the in, the turn and the out (else leave it out)`);
  if (B.agreed === true && blockOpen(B).length) errs.push(`${at}.agreed: the person agrees to a whole block; its ${blockOpen(B).join(' and ')} ${blockOpen(B).length === 1 ? 'is' : 'are'} not said yet`);
  return errs;
}

/** Error lines for an order's `control` */
export function controlErrors(v, at = 'control') {
  return v === undefined || CONTROLS.includes(v) ? [] : [`${at}: ${CONTROLS.join(' | ')} (how much of the writing the person keeps: the notes alone, each scene's in, turn and out, or the lines themselves)`];
}

/** The parts of a block not said yet */
export const blockOpen = (B) => BLOCK_PARTS.filter((k) => !(typeof B?.[k] === 'string' && B[k].trim()));

/** What an unwritten event waits on (see the header) */
export function blockStep(control = 'notes', block = null) {
  if (control === 'words') return 'theirs';
  if (control === 'beats' && !(block?.agreed === true && !blockOpen(block).length)) return 'settle';
  return 'write';
}
