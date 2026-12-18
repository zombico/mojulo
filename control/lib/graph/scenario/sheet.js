/**
 * THE CHARACTER SHEET — what is known about a character, as loose points: a line of backstory, a like, a habit, a
 * fear, how they talk. Written before the scenes and mostly never shown in one: the sheet is for whoever writes the
 * character to know them, so a line they say in one scene does not contradict the next. It is words, kept on the
 * character (a film's part, an order's, a game book's hero or cast member); nothing is built from it.
 *
 *   sheet: ['Grew up on the ferries.', { says: 'Wants the deed back.', kind: 'want', basis: 'stated' }, …]
 *
 * A point is its words, or { says, kind?, basis? }:
 *   kind    what sort of point it is, where that is known (SHEET_KINDS); a point with none is any of them
 *   basis   whose it is (the lorecube's words, lorecube/backdrop.js): `stated` the person's own, never rewritten;
 *           `asked` their answer to a question; `inferred` the agent's reading, theirs to overrule
 *
 *   sheetErrors(v, at)     → error lines (empty = valid)
 *   readSheet(v, at)       → [{ says, kind?, basis? }], or throws, teaching
 *   pickPoints(sheet, { seed, key, n }) → [{ n, says, kind?, basis? }]: the few points ONE block shows, the rest held
 *                          back: a want and a way of speaking where the sheet has them, then others on the seed's
 *                          dice; `n` each point's place on the sheet, counted from 1. The same sheet, seed and key give
 *                          the same points; another key (another block) gives others
 *
 * Pure and deterministic.
 */
import { streamOf } from '../city/plan/dice.js';

/** the most points a sheet holds, the longest point (letters), the points one block shows */
export const SHEET = Object.freeze({ points: 60, says: 240, shown: 3 });
export const SHEET_KINDS = Object.freeze(['want', 'fear', 'speech', 'habit', 'like', 'dislike', 'past', 'bond', 'trait', 'secret']);
export const SHEET_BASES = Object.freeze(['stated', 'asked', 'inferred']);
const POINT_KEYS = ['says', 'kind', 'basis'];
const isPlain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Error lines for a sheet (see the header) */
export function sheetErrors(v, at = 'sheet') {
  const shape = `${at}: a character's sheet, 1 to ${SHEET.points} points, each its words or { says, kind?, basis? }`;
  if (!Array.isArray(v) || !v.length || v.length > SHEET.points) return [shape];
  const errs = [];
  v.forEach((P, i) => {
    const pat = `${at}[${i}]`;
    if (typeof P === 'string') { if (!P.trim() || P.length > SHEET.says) errs.push(`${pat}: a point in words, up to ${SHEET.says} letters`); return; }
    if (!isPlain(P)) { errs.push(`${pat}: its words, or { says, kind?, basis? }`); return; }
    const extra = Object.keys(P).filter((k) => !POINT_KEYS.includes(k));
    if (extra.length) errs.push(`${pat}: a point takes ${POINT_KEYS.join(', ')} (not ${extra.join(', ')})`);
    if (typeof P.says !== 'string' || !P.says.trim() || P.says.length > SHEET.says) errs.push(`${pat}.says: the point in words, up to ${SHEET.says} letters`);
    if (P.kind !== undefined && !SHEET_KINDS.includes(P.kind)) errs.push(`${pat}.kind: ${SHEET_KINDS.join(' | ')} (or none: a point need not be sorted)`);
    if (P.basis !== undefined && !SHEET_BASES.includes(P.basis)) errs.push(`${pat}.basis: ${SHEET_BASES.join(' | ')} (whose point it is: the person's own, their answer, or the agent's reading)`);
  });
  return errs;
}

/** A sheet read: every point { says, kind?, basis? } */
export function readSheet(v, at = 'sheet') {
  const errs = sheetErrors(v, at);
  if (errs.length) throw new Error(errs.join('; '));
  return v.map((P) => (typeof P === 'string' ? { says: P.trim() } : { says: P.says.trim(), ...(P.kind ? { kind: P.kind } : {}), ...(P.basis ? { basis: P.basis } : {}) }));
}

/** The points one block shows (see the header) */
export function pickPoints(sheet, { seed = 0, key = '', n = SHEET.shown } = {}) {
  const points = readSheet(sheet).map((P, i) => ({ n: i + 1, ...P }));
  const roll = streamOf(seed, 'sheet', key), left = [...points], out = [];
  const take = (pool) => { const P = pool[Math.floor(roll() * pool.length)]; left.splice(left.indexOf(P), 1); out.push(P); };
  // (a die is thrown for each kind whether or not the sheet holds it, so adding a want never moves the others)
  for (const kind of ['want', 'speech']) { const pool = left.filter((P) => P.kind === kind); if (pool.length && out.length < n) take(pool); else roll(); }
  while (out.length < n && left.length) take(left);
  return out.sort((a, b) => a.n - b.n);
}
