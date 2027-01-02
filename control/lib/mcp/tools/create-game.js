/**
 * create_game / get_game_vocab — the Mojulo Game Designer entry point
 * (game-metacontext.plan.md). The fourth artifact paradigm's mint: a GAME is a
 * standalone artifact — a shell that owns a typed store, hosting N levels that
 * are pure functions of their inputs. Mojulo is the factory; play data never
 * enters mojulo.
 *
 * `create_game` mints the game manifest (kind:'game') as a `sketches` row — a
 * pure recipe of a store schema + promoted level refs. Levels are worlds minted
 * with a `game:` contract channel (compose_world … { game: {…} }); the mint
 * VERIFIES each referenced level exists and carries a contract valid against the
 * game's store, failing loudly if not (promotion discipline). The playable game
 * is served at /sketches/<ref> via /api/sketches/<ref>/game (the shell, with each
 * level hosted in an iframe over the postMessage contract).
 *
 * Store-schema manuals live in game-vocab cards (one per slice kind + the
 * typed-event family), indexed under source_kind='game_vocab' — semantic_search
 * to find, get_game_vocab to read. Errors teach: a failed mint points at the cards.
 */

import { listingRows, DETAIL_PROPERTY } from '@/lib/mcp/vocab-listing';
import { registerTool } from '@/lib/mcp/server';
import { RENDER_TOOL_TIMEOUT_MS } from '@/lib/mcp/telemetry';
import { isToolRefusal } from '@/lib/errors/tool-refusal';
import { shareForContext } from '@/lib/mcp/hosts/handoff';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { SketchFolderRepository } from '@/lib/db/repositories/sketch-folders';
import { GameProjectRepository, GameProjectMemberRepository } from '@/lib/db/repositories/game-projects';
import { validateGameManifest, normalizeGameManifest } from '@/lib/graph/game/game-manifest';
import { resolveGame } from '@/lib/graph/game/game-resolve';
import { auditLevel } from '@/lib/graph/game/game-audit';
import { undressedReadout } from '@/lib/graph/game/level-dress';
import { withChromiumFetch } from '@/lib/graph/scene/chromium-consent';
import { getGameVocabCatalog } from '@/lib/graph/game/slice-cards/loader';
import { decisionCard, gameworldCards, GAMEWORLD_CARD_IDS, SAMPLE_PAGES, quickGoalCardById, genreCardById, workshopCardById, railCardById } from '@/lib/graph/gameworld/gameworld-cards';
import { gameworldSamples } from '@/lib/graph/gameworld/samples';
import { getMechanicVocabCatalog } from '@/lib/graph/game/mechanic-cards/loader';
import { getKitVocabCatalog } from '@/lib/graph/game/kit-cards/loader';
import { getGlyphVocabCatalog } from '@/lib/graph/game/glyph-cards/loader';
import { getSfxVocabCatalog } from '@/lib/graph/game/sfx-cards/loader';
import { getHudVocabCatalog } from '@/lib/graph/game/hud-cards/loader';
import { getIdiomVocabCatalog } from '@/lib/graph/game/idiom-cards/loader';
import { playCards, playIndex, playRung, PLAY_RUNGS } from '@/lib/graph/playscape/ui/cards';
import { suggestScore, levelScoreContext, sceneStyle } from '@/lib/graph/beats/score-suggest';
import { seedOfRef } from '@/lib/graph/beats/field-cue';
import { readPaletteSpec, solvePalette } from '@/lib/graph/color-theorist/solve.js';
import { gameTheme } from '@/lib/graph/color-theorist/adapters.js';
import { freshPaletteSeed } from '@/lib/graph/color-theorist/stamp.js';
import { arenaCredits } from '@/lib/graph/game/game-credits.js';
import { CreditDefaults } from '@/lib/db/repositories/app-settings.js';
import { getServerVersion } from '@/lib/server-version';

// The field score each level calls for (beats/score-suggest.js), for the levels with no soundtrack of their own, and
// their action sounds ('auto') where they have none: one
// identity across the game (its ref seeds `game`), each level's own ref its cue's seed. Advice: create_game never
// writes a level; the reply carries the update_sketch call that does.
function suggestLevelMusic(levelRefs, gameRef) {
  const game = seedOfRef(gameRef);
  const out = [];
  // the row's title stands in for a manifest that carries none (its place words often live there)
  const rows = levelRefs.map((ref) => { const row = SketchRepository.getByRef(ref), m = row?.manifest; return m ? { ref, m, ctx: { ...m, title: m.title ?? row.title } } : null; });
  // one style for the game (one score): electronic when most of its levels read so (score-suggest sceneStyle)
  const club = rows.filter((r) => r && sceneStyle(levelScoreContext(r.ctx)) === 'club').length * 2 > rows.filter(Boolean).length;
  const style = club ? 'club' : 'field';
  rows.forEach((r, i) => {
    if (!r || r.m.audio?.soundtrack) return;
    const { ref, m } = r;
    const s = suggestScore({ ...levelScoreContext(r.ctx, { final: levelRefs.length > 1 && i === levelRefs.length - 1 }), style });
    if (!s) return;
    // and its action sounds, when it has none: the palette the score implies, wired to its mechanics (sfx-palettes.js)
    // a fight level plays its scene's music and changes to the fight's when the tension rises (adaptive-music.js)
    const score = (mood) => ({ score: { mood, ...(club ? { style } : {}), game } });
    const audio = { ...(m.audio && typeof m.audio === 'object' ? m.audio : {}), soundtrack: score(s.explore ?? s.mood), ...(s.explore ? { combat: score(s.mood) } : {}), ...(m.audio?.sfx ? {} : { sfx: 'auto' }) };
    out.push({ level: ref, mood: s.mood, why: s.why, also: s.also, brief: s.brief, apply: { ref, patch: [{ op: 'set', path: '/audio', value: audio }] } });
  });
  return out.length ? {
    style,
    suggest: out,
    how: "each level's `apply` is an update_sketch call (its score, and sfx 'auto' where it has no sounds); the shared `game` seed keeps one score identity across the levels. "
      + "Name another mood in score.mood to override, and cast its instruments for the brief's feeling in score.cast "
      + "(one cast on every level keeps one sound). Manuals: get_beats_vocab({ id: 'beats-world-audio' }), get_beats_vocab({ id: 'beats-casting' }).",
  } : null;
}

const levelSrc = (ref) => `/api/sketches/${encodeURIComponent(ref)}/world`;

/** The shell's colours (color-theorist): a palette's HUD under the theme's own tokens; with neither, a palette rolled
 * for this game (its ref's when it has one), so no two games share the stock navy HUD; `palette: false` keeps it.
 * → { theme, palette } (the theme to store, what it was solved from) */
export function themeOf(theme, palette, ref) {
  if (palette === false) return { theme, palette: null };
  if (palette === undefined && theme !== undefined) return { theme, palette: null };
  let spec = palette === undefined ? {} : readPaletteSpec(palette, 'palette');
  if (spec === 'auto') spec = {};
  if (spec.seed === undefined) spec = { ...spec, seed: ref ? (seedOfRef(ref) % 2147483646) + 1 : freshPaletteSeed(spec) };
  const K = solvePalette(spec);
  return { theme: { ...gameTheme(K), ...(theme ?? {}) }, palette: { id: K.id, spec: K.spec, scheme: K.read.scheme, key: K.read.key } };
}

// ── a level with a ROLL (game/roll.js): many maps, so its proof is in two parts ──────────────────────────────────────
// The browser's walk goes in straight legs, and proves the REFERENCE roll (seed 1): its plan is led round what that
// roll stands (roll-audit.js referenceRoute). The other seeds are walked in Node, a sample of them, by the seeds audit
// (rollAudit): advice with the game, never a refusal. Both imported only when a level rolls.
const rolledPayload = async (levelRef) => {
  const row = SketchRepository.getByRef(levelRef);
  if (!row?.manifest?.roll) return null;
  const { payload } = await (await import('@/lib/graph/worlds/world-scene')).resolveWorldScene(row);
  return payload?.roll ? payload : null;
};
/** A level's audit plan, led round its reference roll: a one-leg walk becomes the nav grid's corners to its end. */
export async function rolledPlan(levelRef, plan, { payloadOf = rolledPayload } = {}) {
  if (!Array.isArray(plan?.waypoints) || plan.waypoints.length !== 1) return plan;
  const payload = await payloadOf(levelRef);
  const route = payload ? (await import('@/lib/graph/game/roll-audit')).referenceRoute(payload) : null;
  return route && route.length ? { ...plan, waypoints: route } : plan;
}
/** The seeds audit of every level that rolls: [{ ref, seeds, ways, distinct, ok, laws, failed }] (none: []). */
const rolledCourse = async (levelRef) => { const m = SketchRepository.getByRef(levelRef)?.manifest; return m?.obstacles ? (await import('@/lib/graph/gameworld/roll-course')).courseOfLevel(m) : null; };
export async function rollReports(levelRefs, { payloadOf = rolledPayload, courseOf = payloadOf === rolledPayload ? rolledCourse : null, seeds, plays } = {}) {
  const out = [];
  for (const ref of levelRefs) {
    // a level that is an obstacle course (gameworld/roll-course.js): its things are jumped and steered round, never
    // walked round, so it is the reaction bot that plays it, not the walk
    const course = courseOf ? await courseOf(ref) : null;
    if (course) {
      const A = (await import('@/lib/graph/gameworld/roll-course')).courseAudit(course, { ...(seeds ? { seeds } : {}) });
      out.push({ ref, seeds: A.seeds, ways: course.ways, ok: A.ok, laws: A.laws, course: { gap: course.gap, sight: course.sight, react: course.react }, gate: 'machine: a sample of seeds played in Node by the reaction bot (it sees only so far ahead and acts a reaction time after); whether the course reads as designed is the eyes gate' });
      continue;
    }
    let payload = null;
    try { payload = await payloadOf(ref); } catch (e) { out.push({ ref, ok: false, note: `its roll could not be read: ${e.message}` }); continue; }
    if (!payload) continue;
    const A = (await import('@/lib/graph/game/roll-audit')).rollAudit(payload, { ...(seeds ? { seeds } : {}), ...(plays ? { plays } : {}) });
    out.push({ ref, seeds: A.seeds, ways: A.ways, distinct: A.distinct, ok: A.ok, laws: A.laws, ...(A.failed.length ? { failed: A.failed.slice(0, 8) } : {}), gate: 'machine: a sample of seeds walked in Node, the reference roll (seed 1) in the browser when auto_audit ran; whether a roll reads as designed is the eyes gate' });
  }
  return out;
}

/**
 * One level of a made game walked by its mechanic-derived audit, the step a design_game run checks a level with
 * (gameworld/runner.js auditSteps): the level's contract as the game resolves it, dry-run against the game's store, then
 * walked to its exit or stood still past its clock in an INSTALLED headless browser (never a download: the waiver's
 * rule, as mintGame keeps it). A walk that does not prove the level is said, never refused.
 * → { completable: true | false | null, note } (null: no browser walked it, or no audit plan compiles for it)
 * `runTraversal` and `findBrowser` are injectable for tests.
 */
export async function auditGameLevel({ gameRef, levelRef, jumps = false, runTraversal = null, findBrowser = null } = {}) {
  const game = SketchRepository.getByRef(gameRef)?.manifest;
  if (!game) return { completable: null, note: `no game '${gameRef}' to audit its level in` };
  const { levels } = resolveGame(game, (r) => SketchRepository.getByRef(r), levelSrc);
  const lv = levels.find((l) => l.ref === levelRef);
  if (!lv) return { completable: null, note: `'${levelRef}' is not a level of '${gameRef}'` };
  let walk = null;
  if (!runTraversal) {
    const found = await (findBrowser ?? (await import('@/lib/graph/game/first-frame-check')).levelBrowser)();
    if (!found.path) return { completable: null, note: `auto-audit skipped: ${found.why}` };
    walk = (await import('@/lib/graph/game/auto-audit-runner')).runLevelWalk;
  }
  // a climb's exit stands over a lower tier: its walk follows the climb's own way up (its flights, then its ladder), as
  // its builder laid it (gameworld/levels.js climbRoute), unless its goal carries a route of its own (a building's)
  const route = jumps ? [] : await climbWalk(SketchRepository.getByRef(levelRef)?.manifest);
  const routed = (plan) => (route.length && plan.waypoints?.length === 1 ? { ...plan, waypoints: [...route, plan.waypoints[0]] } : plan);
  let legs = null, target = null, witness = null;
  const autoRun = async ({ levelRef: at, plan }) => {
    const P = await rolledPlan(at, routed(plan));
    target = P.waypoints?.at(-1) ?? null;
    if (runTraversal) return runTraversal({ levelRef: at, plan: P });
    const out = await walk({ levelRef: at, plan: P, jumps });
    witness = out.witness;
    legs = out.legs;
    return out.probe;
  };
  const a = await auditLevel({ ref: levelRef, store: game.store, contract: lv.contract, allowUnaudited: true, autoRun });
  if (!a.dryRun.ok) return { completable: false, note: `its contract does not dry-run: ${a.dryRun.errors.join('; ')}` };
  if (jumps) {
    const proved = a.completable === true && witness?.holds === true;
    const note = witness ? witness.reason : a.reason;
    return { completable: proved, note, ...(witness ? { witness } : {}) };
  }
  const pilot = pilotRule(SketchRepository.getByRef(levelRef)?.manifest);
  // a level that rolls: the walk above proved its reference roll; a sample of its other seeds is walked in Node
  const [roll] = await rollReports([levelRef]);
  const rollSays = roll ? `; its roll, ${roll.seeds ?? 0} seeds walked: ${roll.laws ? roll.laws.filter((l) => !l.holds).map((l) => l.says).join('; ') || 'every law holds' : roll.note}` : '';
  return { completable: a.completable, note: (a.completable === true || !legs ? a.reason : `${a.reason}; ${walkSays(legs, target, pilot)}`) + rollSays, ...(roll ? { roll } : {}) };
}

// the rule the level's pilot moves by (its pilotable entity, else its first): only a platform body climbs a ladder
export const pilotRule = (manifest) => { const E = manifest?.entities ?? []; return (E.find((e) => e?.pilotable) ?? E[0])?.rule?.type ?? null; };

// the route a level's walk takes up a climb: a goal at its exit that is not on the ground (a climb's top, `planar: false`)
async function climbWalk(manifest) {
  const exit = (manifest?.game?.mechanics ?? []).find((m) => m?.kind === 'reach-exit');
  if (!exit || exit.planar !== false || Array.isArray(exit.via)) return [];
  try { return (await import('@/lib/graph/gameworld/levels.js')).climbRoute(manifest); } catch { return []; }
}
// where a walk that did not prove its level ended: the leg that stopped, or, every leg arrived, where it stood
const at3 = (p) => `[${(p ?? []).map((v) => Math.round(v * 10) / 10).join(', ')}]`;
function walkSays(legs, target, pilot = null) {
  const i = legs.findIndex((l) => !l.arrived);
  // (a climb no walker can take: the climb rule holds a platform body only)
  const why = legs[i]?.climb && pilot && pilot !== 'platform' ? ` (the pilot's rule is '${pilot}': only a platform hero climbs, so the climb's top is out of its reach)` : '';
  if (i >= 0) return `leg ${i + 1} of ${legs.length}${legs[i].climb ? ' (a climb)' : ''} stopped at ${at3(legs[i].at)}${legs[i].reason ? `: ${legs[i].reason}` : ''}${why}`;
  const end = legs.at(-1)?.at;
  return `every leg arrived; it stood at ${at3(end)}${target ? ` under or beside ${at3(target)}, where the exit is not reached` : ''}`;
}

export async function mintGame({ title, store, levels, links, menu, music, theme: themeIn, palette, setup, difficulty, shell, run, front, final, flow, campaign, ui, screen, hud, credits, ref, folderRef, audits, allowUnaudited = false, autoAudit = false, runTraversal = null, firstFrame = null, projectRef = null } = {}) {
  if (!title || typeof title !== 'string') throw new Error('`title` is required (string)');
  if (ref !== undefined) {
    if (typeof ref !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(ref)) {
      throw new Error('`ref` must be 1-64 chars of [A-Za-z0-9_-] if provided');
    }
  }
  if (folderRef !== undefined && folderRef !== null) {
    if (typeof folderRef !== 'string' || !folderRef) throw new Error('`folderRef` must be a non-empty string or null if provided');
    if (!SketchFolderRepository.getByRef(folderRef)) throw new Error(`Folder '${folderRef}' not found`);
  }
  // Project claim validated BEFORE the mint so a typo'd gp_ ref fails cheap
  // (game-developer.plan.md GP1). The bind itself happens after the row lands.
  if (projectRef !== null && projectRef !== undefined) {
    if (typeof projectRef !== 'string' || !projectRef) throw new Error('`project_ref` must be a non-empty gp_ ref if provided');
    if (!GameProjectRepository.getByRef(projectRef)) {
      throw new Error(`Game project '${projectRef}' not found (game projects are retired: leave project_ref out, or name one made before)`);
    }
  }

  const { theme, palette: solved } = themeOf(themeIn, palette, ref);
  const manifest = { kind: 'game', title, store, levels, ...(links !== undefined ? { links } : {}), ...(menu !== undefined ? { menu } : {}), ...(music !== undefined ? { music } : {}), ...(theme !== undefined ? { theme } : {}), ...(setup !== undefined ? { setup } : {}), ...(difficulty !== undefined ? { difficulty } : {}), ...(shell !== undefined ? { shell } : {}), ...(run !== undefined ? { run } : {}), ...(front !== undefined ? { front } : {}), ...(final !== undefined ? { final } : {}),
    // (the play shell's screens in the game UI runtime, the screen the game is made for, its HUD's look: the game's own
    // words, as a gameworld's run hands them over, game/game-manifest.js)
    ...(flow !== undefined ? { flow } : {}), ...(campaign !== undefined ? { campaign } : {}), ...(ui !== undefined ? { ui } : {}), ...(screen !== undefined ? { screen } : {}), ...(hud !== undefined ? { hud } : {}),
    // (an arena game's credit, game/game-credits.js: who made it, on its about page)
    ...(credits ? { credits } : {}) };
  const { ok, errors } = validateGameManifest(manifest);
  if (!ok) throw new Error(`Invalid game manifest:\n - ${errors.join('\n - ')}`);

  // Promotion discipline (structural): verify every level exists and carries a contract valid
  // against THIS game's store before the game row is written — a game never ships pointing at a
  // level that can't be played or whose events its store can't apply.
  // (a building or room stage that asks to be a level is lowered inside resolveGame: structure/level.js)
  const { manifest: finalized, levels: resolved } = resolveGame(manifest, (r) => SketchRepository.getByRef(r), levelSrc);

  // Promotion GATE (verification, G4 + M3): each level must pass a contract dry-run (always) AND be
  // shown completable — by a stored traversal (motion_ref), or by AUTO-RUNNING its mechanic-derived
  // audit (auto_audit — M3, no hand-authored traversal), else the allow_unaudited waiver. A game is
  // not minted until every level is promotable — "dry-run → inspect → promote", made a gate.
  const auditMap = audits && typeof audits === 'object' ? audits : {};
  // auto_audit runner: lazily built from the real headless traversal path (browser); injectable for
  // tests. Only constructed when asked, so a normal mint never imports the render pipeline.
  // auto_audit is an explicit render request: on a host with no browser its headless
  // run may download Chrome for Testing, and the result says so (browser_download).
  let browserDownload = null;
  // Both flags (design_game's runner sends them: gameworld/runner.js): the audit runs where it can, the waiver stands
  // where it cannot. It runs only on a browser already installed (never the Chrome download an explicit audit may
  // make), and a run that does not prove a level stamps it rather than refusing the game (game-audit.js auditLevel).
  let autoSkipped = null;
  if (autoAudit && allowUnaudited && !runTraversal) {
    const { levelBrowser } = await import('@/lib/graph/game/first-frame-check');
    const found = await levelBrowser();
    if (!found.path) autoSkipped = found.why;
  }
  const traverse = autoAudit && !autoSkipped ? (runTraversal || (await import('@/lib/graph/game/auto-audit-runner')).runLevelTraversal) : null;
  const autoRun = traverse
    ? async (arg) => {
        const led = { ...arg, plan: await rolledPlan(arg.levelRef, arg.plan) };   // (a level that rolls: round its reference roll)
        const { value, fetched } = await withChromiumFetch(() => traverse(led));
        if (fetched) browserDownload = fetched.notice;
        return value;
      }
    : null;
  const auditReports = await Promise.all(resolved.map((lv) => auditLevel({
    ref: lv.ref,
    store: finalized.store,
    contract: lv.contract,
    motionRef: auditMap[lv.ref] && auditMap[lv.ref].motion_ref,
    allowUnaudited,
    autoRun,
  })));
  const blocked = auditReports.filter((a) => !a.promotable);
  if (blocked.length) {
    const lines = blocked.map((a) => {
      const why = !a.dryRun.ok ? a.dryRun.errors.join('; ') : a.reason;
      return `  • ${a.ref}: ${why}`;
    });
    throw new Error(`cannot promote ${blocked.length} level(s) into '${title}' — verification gate:\n${lines.join('\n')}\nnext: prove each blocked level completable — a forge_motion traversal that reaches its win condition passed via audits:{<ref>:{motion_ref}}, or auto_audit:true for mechanic-declared levels; allow_unaudited:true records the skip per level.`);
  }

  const sketch = SketchRepository.create({ title, manifest: normalizeGameManifest(finalized), ref, folderRef: folderRef ?? null });

  // Project claim: the minted game becomes the project's ACTIVE rules member
  // (newest bind wins; a prior rules member stays as history). Levels/music
  // are NOT copied into members — they surface as implied members at read
  // time, derived from this manifest (store only what isn't derivable).
  let project = null;
  if (projectRef) {
    GameProjectMemberRepository.bind({ projectRef, memberRef: sketch.ref, role: 'rules' });
    project = { ref: projectRef, url: `/games/${encodeURIComponent(projectRef)}` };
  }

  // the first frame of each level (first-frame-check.js), with the audit that has frames: advice, never a refusal.
  // An injected traversal runner has no frames, so the check rides only the real one (or an injected check).
  const eyes = autoAudit && (firstFrame || !runTraversal)
    ? await (firstFrame || (await import('@/lib/graph/game/first-frame-check')).firstFrameCheck)(finalized.levels.map((l) => l.ref))
    : null;

  // the seeds audit of each level that rolls (advice: it is said, never a refusal)
  const rolls = await rollReports(finalized.levels.map((l) => l.ref));
  // (a run that draws a level more than once wants levels that roll: one that does not is said)
  const flat = finalized.run?.repeat ? finalized.levels.map((l) => l.ref).filter((r) => !SketchRepository.getByRef(r)?.manifest?.roll) : [];

  const levelMusic = suggestLevelMusic(finalized.levels.map((l) => l.ref), sketch.ref);
  // advice (level-dress.js): a level that is plain mesh bodies on the stage's default checkerboard is a greybox
  const undressed = undressedReadout(finalized.levels.map((l) => l.ref), (r) => SketchRepository.getByRef(r));
  return {
    ok: true,
    ref: sketch.ref,
    url: `/sketches/${encodeURIComponent(sketch.ref)}`,
    playUrl: `/api/sketches/${encodeURIComponent(sketch.ref)}/game`,
    playtestUrl: `/api/sketches/${encodeURIComponent(sketch.ref)}/playtest`,
    levels: finalized.levels.map((l) => l.ref),
    audits: auditReports.map((a) => ({ ref: a.ref, completable: a.completable, result: a.result, audited: a.completable === true, note: autoSkipped && a.autoAuditPlan && a.completable === null ? `${a.reason}; auto-audit skipped: ${autoSkipped}` : a.reason, ...(a.autoAuditPlan ? { audit_plan: a.autoAuditPlan } : {}) })),
    ...(rolls.length ? { rolls } : {}),
    ...(flat.length ? { run_note: `run.repeat draws a level more than once, and ${flat.join(', ')} ${flat.length === 1 ? 'has' : 'have'} no roll: each draw of it is the same map (give the level a roll, or its world roll: true)` } : {}),
    ...(eyes ? { first_frame: eyes } : {}),
    ...(levelMusic ? { music: levelMusic } : {}),
    ...(undressed ? { undressed } : {}),
    ...(solved ? { palette: solved } : {}),
    ...(project ? { project } : {}),
    ...(browserDownload ? { browser_download: browserDownload } : {}),
  };
}

// A board game against the computer (lib/graph/tabletop): no store, no levels, its own page (as a pixelizer game is).
async function mintTabletop(input, context) {
  const { title, tabletop, ref, folder_ref: folderRef } = input;
  const mixed = ['store', 'levels', 'menu', 'music', 'setup', 'links', 'difficulty', 'shell', 'run', 'front', 'audits'].filter((k) => input[k] !== undefined);
  if (mixed.length) throw new Error(`a board game (tabletop) has no ${mixed.join(', ')}: it is its own page, played against the computer`);
  if (ref !== undefined && (typeof ref !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(ref))) throw new Error('`ref` must be 1-64 chars of [A-Za-z0-9_-] if provided');
  if (folderRef !== undefined && !SketchFolderRepository.getByRef(folderRef)) throw new Error(`Folder '${folderRef}' not found`);
  const { buildTabletopGameManifest } = await import('@/lib/graph/tabletop/tabletop-manifest');
  const manifest = buildTabletopGameManifest({ title, tabletop });
  const sketch = SketchRepository.create({ title: manifest.title, manifest, ref, ...(folderRef ? { folderRef } : {}) });
  const playUrl = `/api/sketches/${encodeURIComponent(sketch.ref)}/game`;
  return {
    ok: true,
    ref: sketch.ref,
    engine: 'tabletop',
    game: typeof tabletop.game === 'string' ? tabletop.game : 'written out',
    url: `/sketches/${encodeURIComponent(sketch.ref)}`,
    playUrl,
    share: shareForContext(context, { ref: sketch.ref, engine: 'tabletop', playUrl }),
  };
}

// A table game (lib/graph/table-rpg): a pen-and-paper RPG played in text, no store, no levels; its own page and its book.
async function mintTableRpg(input, context) {
  const { title, table_rpg: tableRpg, ref, folder_ref: folderRef } = input;
  const mixed = ['tabletop', 'store', 'levels', 'menu', 'music', 'setup', 'links', 'difficulty', 'shell', 'run', 'front', 'audits'].filter((k) => input[k] !== undefined);
  if (mixed.length) throw new Error(`a table game (table_rpg) has no ${mixed.join(', ')}: it is its own page and its own book`);
  if (ref !== undefined && (typeof ref !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(ref))) throw new Error('`ref` must be 1-64 chars of [A-Za-z0-9_-] if provided');
  if (folderRef !== undefined && !SketchFolderRepository.getByRef(folderRef)) throw new Error(`Folder '${folderRef}' not found`);
  const { buildTableRpgGameManifest, readTableRpg, tableRpgReadout } = await import('@/lib/graph/table-rpg/table-rpg-manifest');
  let manifest = buildTableRpgGameManifest({ title, tableRpg });
  const sketch = SketchRepository.create({ title: manifest.title, manifest, ref, ...(folderRef ? { folderRef } : {}) });
  // the party and the cast's leaders made real characters through the character loop (their sheets and their bodies,
  // children of the game's ref), each recorded on its member or its foe, unless the game says characters: false
  let made = [], failed = [];
  if (tableRpg.characters !== false) {
    const { makeTableCharacters } = await import('./table-rpg-portraits.js');
    const out = await makeTableCharacters({ ref: sketch.ref, tableRpg, title: manifest.title });
    made = out.made; failed = out.failed;
    if (made.length) {
      manifest = { ...manifest, tableRpg: out.tableRpg };
      SketchRepository.update({ ref: sketch.ref, manifest });
    }
  }
  const { K, checks, findings } = readTableRpg(manifest.tableRpg);
  const at = encodeURIComponent(sketch.ref), playUrl = `/api/sketches/${at}/game`;
  const { party, factions, findings: found } = tableRpgReadout(K, checks);
  return {
    ok: true,
    ref: sketch.ref,
    engine: 'table-rpg',
    rules: K.sys.name,
    party: party.map((p) => ({ ...p, ...(made.find((m) => m.id === p.id) ? { character: made.find((m) => m.id === p.id).character } : {}) })),
    ...(factions ? { factions: factions.map((F) => ({ ...F, characters: Object.fromEntries(made.filter((m) => m.foe && K.foes[m.foe]?.faction === F.id).map((m) => [m.foe, m.character])) })) } : {}),
    ...(found.length || findings.length || failed.length ? { findings: [...found, ...findings.map((f) => ({ where: 'book', ...f })), ...failed.map((f) => ({ where: 'characters', level: 'advice', text: `${f.foe ?? f.item} was not made ${f.item ? 'an artifact' : 'a character'}: ${f.why}` }))] } : {}),
    url: `/sketches/${at}`,
    playUrl,
    bookUrl: `/api/sketches/${at}/bible`,
    charactersUrl: `/api/sketches/${at}/bible?parts=party`,
    share: shareForContext(context, { ref: sketch.ref, engine: 'table-rpg', playUrl }),
  };
}

export async function createGameHandler(input, context = {}) {
  if (!input || typeof input !== 'object') {
    throw new Error("create_game requires an object: { title, store: { slices }, levels: [{ ref, title?, gate? }] }");
  }
  // (`flow`, game/flow.js: what plays when; the gameworld's page, carried from its run, design-game.js, and unlisted here)
  const { title, store, levels, links, menu, music, theme, palette, setup, difficulty, shell, run, front, final, flow, campaign, ui, screen, hud, ref, folder_ref: folderRef, audits, allow_unaudited: allowUnaudited, auto_audit: autoAudit, project_ref: projectRef } = input;
  if (input.tabletop !== undefined) return mintTabletop(input, context);
  if (input.table_rpg !== undefined) return mintTableRpg(input, context);
  try {
    // (an ARENA game is credited to the operator by the name they keep, with the studio that made it, stamped into its
    // recipe as it is made: game/game-credits.js. A light-shell game rolls its front's credits, its gameworld's)
    const credits = shell === 'play' ? null : arenaCredits({ ...CreditDefaults.get(), studio: getServerVersion() });
    const out = await mintGame({ title, store, levels, links, menu, music, theme, palette, setup, difficulty, shell, run, front, final, flow, campaign, ui, screen, hud, credits, ref, folderRef, audits, allowUnaudited: !!allowUnaudited, autoAudit: !!autoAudit, projectRef });
    // the game is complete: now is when the operator is asked how to share it (share-offer.js)
    return { ...out, share: shareForContext(context, { ref: out.ref, playUrl: out.playUrl }) };
  } catch (err) {
    if (isToolRefusal(err)) throw err; // REF_EXISTS already names its next move
    // Error-as-drawer: a failed mint points at the store-schema manuals.
    throw new Error(`${err.message}\n— store-schema manuals: get_game_vocab() (slices: character | inventory | party | progression | flags; events: typed-events).`);
  }
}

export async function getGameVocabHandler(input) {
  const { id, scope, samples, n, seed } = input && typeof input === 'object' ? input : {};
  // the rail leads: the game book's guide and its page cards, and its synthetic samples (gameworld/)
  const rail = gameworldCards();
  if (samples !== undefined) {
    return { ok: true, ...gameworldSamples(samples, { ...(n !== undefined ? { n } : {}), ...(seed !== undefined ? { seed } : {}) }), _telemetrySignal: { id_requested: true, found: true } };
  }
  if (id && rail.has(id)) return { ok: true, card: rail.get(id), _telemetrySignal: { id_requested: true, found: true } };
  if (id === 'earth') {
    const {earthCard}=await import('@/lib/graph/materials/earth');
    return {ok:true,card:earthCard(),_telemetrySignal:{id_requested:true,found:true}};
  }
  if (id === 'game-map') {
    const m=typeof input.ref==='string' && SketchRepository.getByRef(input.ref)?.manifest;
    const {courseMap}=await import('@/lib/graph/gameworld/faculty-map');
    return {ok:true,card:courseMap(input.ref,m),_telemetrySignal:{id_requested:true,found:true}};
  }
  if (id === 'game-decision') return { ok:true, card:decisionCard(), _telemetrySignal:{ id_requested:true, found:true } };
  if (id === 'sword-journey') {
    const {journeyCard}=await import('../../world/journey/contract.mjs');
    return {ok:true,card:journeyCard(),_telemetrySignal:{id_requested:true,found:true}};
  }
  if (id === 'flight-handling') {
    const { flightCard } = await import('@/lib/graph/skyscape/flight-study');
    return { ok: true, card: flightCard(), _telemetrySignal: { id_requested: true, found: true } };
  }
  if (id === 'fighter-exchange') {
    const { exchangeCard } = await import('@/lib/graph/versus/exchange');
    return { ok: true, card: exchangeCard(), _telemetrySignal: { id_requested: true, found: true } };
  }
  if (id === 'battle-city') {
    const { competitionCard } = await import('@/lib/graph/contest/competition-card');
    return { ok: true, card: competitionCard(), _telemetrySignal: { id_requested: true, found: true } };
  }
  if (id === 'game-publications') {
    const { gameBookCard } = await import('@/lib/graph/publication/game-book');
    const manifest = input.ref === undefined ? undefined : SketchRepository.getByRef(input.ref)?.manifest;
    if (input.ref !== undefined && !manifest) throw Error('Unknown game ref.');
    return { ok: true, card: gameBookCard(manifest), _telemetrySignal: { id_requested: true, found: true } };
  }
  // the board games' card (create_game's `tabletop`): served by id, named on its routing card
  if (id === 'tabletop') {
    const { tabletopCard } = await import('@/lib/graph/tabletop/tabletop-card');
    return { ok: true, card: tabletopCard(), _telemetrySignal: { id_requested: true, found: true } };
  }
  // the table games' card (create_game's `table_rpg`): served by id, named on its routing card
  if (id === 'table-rpg') {
    const { tableRpgCard } = await import('@/lib/graph/table-rpg/table-rpg-card');
    return { ok: true, card: tableRpgCard(), _telemetrySignal: { id_requested: true, found: true } };
  }
  // the arcade rules' card (the contest goal's sports as modules): served by id, named on the contest card
  if (id === 'contest-arcade' || (typeof id === 'string' && id.startsWith('contest-arcade-'))) {
    const { arcadeRulesCard } = await import('@/lib/graph/contest/arcade-rules');
    const card = arcadeRulesCard(id);
    if (card) return { ok: true, card, _telemetrySignal: { id_requested: true, found: true } };
  }
  // a quick goal's card and a genre's card: served by id, named on their index cards, not listed
  const sub = id ? quickGoalCardById(id) ?? genreCardById(id) ?? workshopCardById(id) ?? railCardById(id) : null;
  if (sub) return { ok: true, card: sub, _telemetrySignal: { id_requested: true, found: true } };
  const slices = getGameVocabCatalog();
  const mechanics = getMechanicVocabCatalog();
  const kits = getKitVocabCatalog();
  const glyphs = getGlyphVocabCatalog();
  const sfx = getSfxVocabCatalog();
  const hud = getHudVocabCatalog();
  const idioms = getIdiomVocabCatalog();
  if (id) {
    const card = slices.get(id) || mechanics.get(id) || kits.get(id) || glyphs.get(id) || sfx.get(id) || hud.get(id) || idioms.get(id);
    if (!card) {
      throw new Error(`get_game_vocab: unknown card '${id}'. Known: ${['earth', 'game-map', 'game-decision', 'sword-journey', 'flight-handling', 'fighter-exchange', ...rail.keys(), 'tabletop', 'table-rpg', 'contest-arcade', 'contest-arcade-<family>', 'gameworld-quick-<goal>', 'gameworld-intent-<genre>', ...slices.keys(), ...mechanics.keys(), ...kits.keys(), ...glyphs.keys(), ...sfx.keys(), ...hud.keys(), ...idioms.keys()].join(', ')}. Find one by intent via semantic_search({ kinds: ['game_vocab', 'game_mechanic', 'game_kit', 'game_hud', 'game_idiom'], query: '<your ask>' }).`);
    }
    return { ok: true, card, _telemetrySignal: { id_requested: true, found: true } };
  }
  const row = (cat, cardScope) => listingRows([...cat.values()].map(({ id: cid, name, summary, when }) => ({ id: cid, name, summary, when, scope: cardScope })), { detail: input?.detail === true });
  const railRows = scope && scope !== 'rail' ? [] : row(rail, 'rail');
  if (scope === 'rail') return { ok: true, cards: railRows, _telemetrySignal: { id_requested: false, found: true } };
  const cards = [
    ...(scope && scope !== 'slice' ? [] : row(slices, 'slice')),
    ...(scope && scope !== 'mechanic' ? [] : row(mechanics, 'mechanic')),
    ...(scope && scope !== 'kit' ? [] : row(kits, 'kit')),
    ...(scope && scope !== 'glyph' ? [] : row(glyphs, 'glyph')),
    ...(scope && scope !== 'sfx' ? [] : row(sfx, 'sfx')),
    ...(scope && scope !== 'hud' ? [] : row(hud, 'hud')),
    ...(scope && scope !== 'idiom' ? [] : row(idioms, 'idiom')),
  ];
  if (scope) return { ok: true, cards, _telemetrySignal: { id_requested: false, found: true } };
  return {
    ok: true,
    rail: { read: `${GAMEWORLD_CARD_IDS[0]} first: the loop and the principles; then a page card by id; samples: '<${Object.keys(SAMPLE_PAGES).join(' | ')}>' to browse random fragments`, cards: railRows },
    machinery: 'the rows below are what the rail is built on: read one when going past it (a store slice, a level mechanic, a kit the compiler builds a game type from, a glyph, an sfx verb, a hud card, an idiom rule)',
    cards,
    _telemetrySignal: { id_requested: false, found: true },
  };
}

// THE PLAY DRAWER (playscape/ui/cards.js): playscape served scaled to the ask — the ladder with no argument, a rung's
// set with `rung`, one card in full with `id`.
export async function getPlayVocabHandler(input) {
  const { id, rung } = input && typeof input === 'object' ? input : {};
  if (id) {
    if (id === 'game-interface' || (typeof id === 'string' && id.startsWith('ui-idiom-'))) {
      const {interfaceCard} = await import('@/lib/graph/playscape/ui/interface-study');
      return {ok:true,card:interfaceCard(id),_telemetrySignal:{id_requested:true,found:true}};
    }
    const card = playCards().get(id);
    if (!card) throw new Error(`get_play_vocab: unknown card '${id}'. Known: ${[...playCards().keys()].join(', ')}.`);
    return { ok: true, card, _telemetrySignal: { id_requested: true, found: true } };
  }
  if (rung !== undefined) {
    const read = playRung(rung);
    if (!read) throw new Error(`get_play_vocab: unknown id: rung ${rung} — rungs are ${PLAY_RUNGS.map((r) => r.rung).join(', ')}.`);
    return { ok: true, ...read, _telemetrySignal: { id_requested: true, found: true } };
  }
  return { ok: true, ...playIndex(), _telemetrySignal: { id_requested: false, found: true } };
}

export function registerGameTools() {
  registerTool({
    name: 'create_game',
    // May fetch Chrome for Testing first, then bake: past the 120 s default.
    timeoutMs: RENDER_TOOL_TIMEOUT_MS,
    description:
      'Mint a standalone game from existing world levels. Start with design_game for a new design. '
      + 'Define persistent store.slices first. See get_game_vocab for slices, kits and mechanics. '
      + 'List levels in play order with optional gates. Each requires a compose_world game contract '
      + '(levelRef, consumes, produces) or game.mechanics. Every level must pass a contract dry run. '
      + 'Supply audits by levelRef with a winning forge_motion motion_ref or use auto_audit where supported. Skips require allow_unaudited. '
      + 'Play locally at /sketches/<ref>. For board games or text RPGs see tabletop or table_rpg.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title for the game.' },
        tabletop: {
          type: 'object',
          description: "A board game against the computer instead of levels (no store): { game: 'chess'|'checkers' | a game written out from systems (board, pieces and their moves, rules; resources, dice, building, cards, trading), human?, level?: easy|fair|hard, view?: plan|table, seed?, clock?: { base, inc? } s }. A published game by name: ask its rules first. get_game_vocab({ id: 'tabletop' }).",
        },
        table_rpg: {
          type: 'object',
          description: "A pen-and-paper RPG played in text, its characters rolled, its book printed (no store, no levels): get_game_vocab({ id: 'table-rpg' }).",
        },
        store: {
          type: 'object',
          description: "The typed store: { slices: [{ name, kind, init? }] }. kind ∈ character|inventory|party|progression|flags. Manuals: get_game_vocab({ id: 'slice-<kind>' }).",
          properties: { slices: { type: 'array', items: { type: 'object' } } },
          required: ['slices'],
        },
        levels: {
          type: 'array',
          description: 'Promoted levels in play order: [{ ref, title?, gate? }]. Each ref is a world minted with a `game:` contract channel, or a building minted with `level: { goal }` (mint_building). gate ∈ { flag, equals?, slice? } | { completed: <ref>, slice? }.',
          items: { type: 'object' },
        },
        menu: {
          type: 'object',
          description: "Optional game-frame presentation: { tagline?, entries: [{ id, title, subtitle?, kind: 'levels'|'world', ref? }] }. When present the shell boots Start screen → main menu; exactly one entry is kind:'levels' (the level list), kind:'world' entries iframe another stored world by ref (e.g. a hangar/viewer). Omit for the plain level-list shell.",
        },
        music: {
          type: 'object',
          description: "Optional shell score by beats ref: { menu?: <beatsRef>, battle?: [<beatsRef>, …], volume?, menuVolume?, battleVolume? }. The menu track loops on menu/setup screens; the battle list rotates while a level runs. Refs must be stored beats artifacts (create_beats); the shell streams their derived WAV renders. The volume keys (0..1) set the music BED LEVEL so the score plays under the game's own SFX — defaults: battle 0.4, menu 0.55; `volume` sets both, the per-context keys override. A kind:'world' menu entry (e.g. a hangar) is silent shell-side — give that world its own manifest `audio` channel instead.",
        },
        theme: {
          type: 'object',
          description: "Optional presentation skin: { accent?, accent2?, ink?, bg?, panel?, line? (hex colors), font?: 'system'|'mono'|'serif'|'display', style?: 'hud'|'clean' }. The tokens skin the shell (menu / setup / score screens) AND ride game-init to every level, so each level's HUD widgets (events.hud — see get_game_vocab({ id: 'hud-guide' })) share the look. style:'hud' turns on the stylized treatment (mono type, cold accents, corner brackets, accent glow); absent → the default clean look. Pure presentation; never gates play.",
        },
        palette: {
          description: "Optional colours for the shell, solved for what the game is (pick_palette): a palette spec { seed, heat?, weight?, activity?, scheme?, key?, hue?, hues?, lock? }; its HUD tokens sit under `theme`'s own. Left out with no `theme`, a palette is rolled for the game; false keeps the stock HUD.",
        },
        setup: {
          type: 'object',
          description: "Optional pre-level setup presentation, per party slice: { <sliceName>: { style: 'hangar', label?, cards?: { <memberId>: { portrait?: <sketchRef>, preview?: <sketchRef>, stats?: { <label>: value }, blurb? } } } | { style: 'count', label?, blurb? } }. 'hangar' renders the full-page single-pick selector (portrait card rail + the selected member's preview World self-rotating in a side panel beside its stats) — applies when a level consumes the slice with pick.max 1. 'count' asks only HOW MANY and draws that many members at random (seeded per session). Slices without presentation keep the plain picker. Refs resolve at serve time like menu/music refs.",
        },
        links: {
          type: 'array',
          description: "Optional door links between levels (a building entered by its door): [{ from: { ref, door }, to: { ref, door } }], each a pair both ways; the doors are the levels' `door` mechanics.",
        },
        difficulty: {
          type: 'object',
          description: "Optional pre-battle difficulty pick: { label?, default?, options: [{ id: 'easy'|'medium'|'max', name, sub? }] }. ids are engine ai-tuning tiers ('max' = the untuned brain); name/sub are the game's own display voice. The shell renders the pick on the map step of piloted setups (a hangar pick present) and passes the picked id to the level as params.difficulty; spectate setups never show it.",
        },
        shell: { type: 'string', enum: ['play'], description: 'The light shell: no menu, music, setup, difficulty.' },
        run: { type: 'object', description: 'Runs (light shell): { length }: each run draws that many levels in a rolled order; a death ends it.' },
        front: { type: 'object', description: "The light shell's title and credits: { cover?: <cover ref> | { art }, layout?, tagline?, press?, menu?: [continue|play|levels|options|credits], credits?: { roll: [{ role, names }], thanks? }, end? }. get_game_vocab({ id: 'front' })." },
        final: { type: 'string', description: 'The level whose first win completes the game.' },
        ref: { type: 'string', description: 'Optional stable sketch ref for the game.' },
        folder_ref: { type: 'string', description: 'Optional sketch folder to file under.' },
        project_ref: { type: 'string', description: 'Legacy: a gp_ game project (retired) to bind the game to.' },
        audits: {
          type: 'object',
          description: "Completability evidence per level: { <levelRef>: { motion_ref } }. motion_ref is a forge_motion TRAVERSAL of that level (world_ref = the level) whose run reached the win condition — its final probe carries game.result:'success'. The gate verifies the stored probe. A level with no audit is refused unless allow_unaudited.",
        },
        auto_audit: { type: 'boolean', description: "AUTO-RUN each level's mechanic-derived completability audit (reach-exit → walk to the exit; survive → idle past the timer) instead of requiring a hand-authored traversal. Levels built from auto-auditable mechanics pass the gate with no motion_ref. Runs a headless traversal per such level (slower). Levels with no auto-auditable mechanic still need a motion_ref or allow_unaudited." },
        allow_unaudited: { type: 'boolean', description: "Promote levels that lack a completability audit. The contract dry-run still runs (always). Recorded per level in the result (audited:false). Default false — a game is beatable-by-construction unless you opt out." },
      },
      // store and levels are a level game's; a board game (tabletop) and a table game (table_rpg) have neither, and the
      // handler refuses a mix
      required: ['title'],
    },
    handler: createGameHandler,
  });

  registerTool({
    name: 'get_game_vocab',
    description:
      'Game design cards. Omit arguments for the index. Filter by scope or read by id. For a new choice use forward_context with game intent.',
    inputSchema: {
      type: 'object',
      properties: {
        detail: DETAIL_PROPERTY,
        ref: { type: 'string', description: 'Level for game-map or public source for game-publications.' },
        id: { type: 'string', description: 'earth, game-map, game-decision, sword-journey, flight-handling, game-publications, fighter-exchange, battle-city, tabletop, gameworld-guide, gameworld-<page> or machinery card.' },
        scope: { type: 'string', enum: ['rail', 'slice', 'mechanic', 'kit', 'glyph', 'sfx', 'hud', 'idiom'], description: 'List only one family of rows.' },
        samples: { type: 'string', enum: ['direction', 'actions', 'motion', 'gear'], description: 'Sample fragments and consequences.' },
        n: { type: 'integer', minimum: 1, maximum: 12, description: 'How many samples (default 6).' },
        seed: { type: 'integer', description: 'Repeatable draw. Default 1.' },
      },
      required: [],
    },
    handler: getGameVocabHandler,
  });

  registerTool({
    name: 'get_play_vocab',
    description:
      'The PLAY drawer: make a world interactive (a door that opens, a lever, a HUD, a level, a game that is only its '
      + 'UI), scaled to the ask. No argument → the ladder (board, click, level, systems, game) and the card rows; `rung` '
      + '→ what that rung admits; `id` → one card (play-guide first). A world opts in with a `play` block via '
      + 'update_sketch. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'One card: play-guide, play-elements (status looks, Taiji fields and wakes), ui-board, ui-register, ui-motion, ui-layout, ui-part-<part>.' },
        rung: { type: 'integer', minimum: 0, maximum: 4, description: '0 board, 1 click, 2 level, 3 systems, 4 game.' },
      },
      required: [],
    },
    handler: getPlayVocabHandler,
  });
}
