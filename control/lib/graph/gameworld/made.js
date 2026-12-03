/**
 * WHAT A RUN MADE — the gameworld's record of the sketches its runner made (design_game's `run`), kept in the recipe so
 * a later run knows what is there and whether the creator changed it since:
 *
 *   made?: { <key>: { ref, order, stored, frame? } }
 *     key     'hero', 'hero-equipped', 'hero-look-<armour>' and 'cast-<id>-look-<armour>' (wardrobe.js), 'guard' (a quick sneak's), 'ride' (a quick game's vehicle), 'foe' and 'tower' (a quick defence's figures), 'farmhand' (a quick farm's), 'keeper' (the minigames' stall keeper), 'athlete' (a quick sport's), each of those a pool ('guard-2' …), 'systems', 'gear-<class>', 'stock-<id>' (a starter item the world's gear populates), 'level-<level>-<n>' (a stage), 'audit-level-<level>-<n>' (its walk, the audit's), 'map-<n>' (a tactics book's epoch maps), 'foes-<id>' (a bestiary entry's beast: foes.js), or 'game'
 *     ref     the sketch it made
 *     order   the print of the order it made it from (a later run remakes it when the book's order moves)
 *     stored  the print of the manifest it left there (a manifest that no longer prints so was edited by hand, and a
 *             run leaves it as it is unless forced)
 *     frame   a level's opening frame as a run judged it (game/first-frame-check.js): { stored, status, says? }, the
 *             print of the row it judged beside the verdict; a later run gates the level again once the row moves
 *     unasked on the game's record alone, true: the game was built with no ask on the ledger (routing.js); a run an ask
 *             links lifts it
 *   an audit's record ('audit-level-<level>-<n>', runner.js auditSteps) is { ref, order, stored, verdict }: ref the level
 *   it walked, stored the print of what it walked (the level's row and the game's), verdict { completable, note } what
 *   the walk proved (completable true, false, or null when no browser could walk it: walked again once one can)
 *
 * Pure: the shape only. The runner (runner.js) writes it; nothing here reads the database.
 */
export const MADE_KEY = /^(hero|(hero-equipped|hero-sheathed|hero-held-[a-z0-9-]+)(-skin-[a-z0-9-]+)?|hero-look-[a-z0-9-]+|(guard|foe|tower|farmhand|keeper|athlete)(-\d+)?|ride|cast-[a-z][a-z0-9-]*|casting|systems|gear-[a-z]+|stock-[a-z0-9-]+|level-[a-z0-9-]+|audit-level-[a-z0-9-]+|map-\d+|game|fighter-[a-z0-9-]+|foes-[a-z][a-z0-9-]*|foe-[a-z][a-z0-9-]*|folk-[a-z0-9-]+|cue-[a-z][a-z0-9-]*)$/;
const PRINT = /^[0-9a-f]{8}$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Read the record and say what is wrong. → the record */
export function readMade(made) {
  const fail = (m) => new Error(`gameworld: made${m} (the runner writes it: run design_game with run: true rather than writing it by hand)`);
  if (!isObj(made)) throw fail(' is { <hero | systems | gear-<class>>: { ref, order, stored } }');
  for (const [k, v] of Object.entries(made)) {
    if (!MADE_KEY.test(k)) throw fail(`.${k} is not something a run makes (hero, hero-equipped, hero-sheathed, guard, ride, foe, tower, farmhand, keeper, athlete, cast-<id>, casting, systems, gear-<class>, stock-<id>, level-<level>-<n>, audit-level-<level>-<n>, map-<n>, game, fighter-<id>[-sheet], foes-<id>, foe-<kind>, folk-<town>-<body>, cue-<id>; a figure's pool: guard-2 …)`);
    if (!isObj(v) || typeof v.ref !== 'string' || !v.ref || !PRINT.test(v.order ?? '') || !PRINT.test(v.stored ?? '')) throw fail(`.${k} is { ref, order, stored }`);
    // a level's record keeps its opening frame's verdict, and its playthrough's (`play`: a fight level played by the
    // scripted players, gameworld/playthrough.js); an audit's, its walk's
    const audit = k.startsWith('audit-'), extra = audit ? 'verdict' : 'frame', played = k.startsWith('level-');
    for (const x of Object.keys(v)) if (!['ref', 'order', 'stored', extra].includes(x) && !(played && x === 'play') && !(k === 'game' && x === 'unasked')) throw fail(`.${k}.${x} is not part of the record (ref, order, stored, ${extra}${played ? ', play' : ''})`);
    const P = v.play;
    if (P !== undefined && (!isObj(P) || !PRINT.test(P.stored ?? '') || typeof P.pass !== 'boolean' || !(Array.isArray(P.says) && P.says.every((x) => typeof x === 'string')))) throw fail(`.${k}.play is { stored, pass: true | false, says: [what each player did] } (the playthrough a check played)`);
    if (v.unasked !== undefined && v.unasked !== true) throw fail(`.${k}.unasked is true, or left out`);
    if (audit && (!isObj(v.verdict) || ![true, false, null].includes(v.verdict.completable) || typeof v.verdict.note !== 'string')) throw fail(`.${k}.verdict is { completable: true | false | null, note }`);
    const F = v.frame;
    if (F !== undefined && (!isObj(F) || !PRINT.test(F.stored ?? '') || !['pass', 'warn', 'failed'].includes(F.status) || (F.says !== undefined && !(Array.isArray(F.says) && F.says.every((x) => typeof x === 'string'))))) throw fail(`.${k}.frame is { stored, status: pass | warn | failed, says? } (the opening frame a run judged)`);
  }
  return made;
}
