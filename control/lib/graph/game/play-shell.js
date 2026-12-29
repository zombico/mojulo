import { livePads } from '../controls/live-pads.js';
/**
 * play-shell — the light game shell: one self-contained page that runs a game whose levels are worlds, for
 * quick games end to end and as the playtester of the big design loop (design_game's levels).
 *
 * `emitPlayShell(manifest, levels, { playtest?, startLevel?, stingers? })` → one dependency-free html page. It speaks the
 * same wire as the arena shell (level-contract.js) and inlines the same store kernel (store-kernel.js), so a
 * level and a save behave the same under either; what it leaves out is everything the arena grew for itself
 * (hangar picks, liveries, map carousels, difficulty, battle music, AI switches, menus).
 *
 * THE FLOW (flow.js) says what plays when: the game's own `flow`, else the one its front, levels and run make
 * (defaultFlow), inlined with its kernel and run by the page's flow runner. Every screen's buttons and every level's end
 * are events the flow steps on; the level's sidecars (game-shown, game-card-done) say when its first frame is drawn (the
 * veil lifts) and when its end card is read (the flow goes on), a level from before them given the time it always had.
 *
 * The screens: title → levels (only when the game has more than one) → playing → result. A map game (levels with
 * `exits`) travels: a level left through an open exit goes straight on to the level it leads to, told where it came
 * from (`params.arrive`); its list shows what has been found, where each exit leads and what locks it.
 *   - No setup screen. A level's consumed slices ride whole; a pick ({ max }) takes the first `max` members.
 *   - Playing: the level in a full-page frame, a loading veil until the level says it is ready, a ☰ pause
 *     (and the gamepad's start button) with resume, restart, the level's own controls legend, sound, quit.
 *   - Result: cleared / failed / left in plain words, what the run gained (events read as words), the level's
 *     stats table when its envelope carries one, then next / again / home.
 *   - The raw store, params and envelopes live in a debug drawer only: open in a playtest, absent in a game
 *     (`?debug=1` opens it there too).
 *
 * Playtest (`playtest: true`, the /play route): the store is in memory (nothing is saved), gates are open, the
 * drawer is open and can reset the store; `startLevel` launches straight into one level.
 *
 * The page's code is `playShellRuntime`, inlined by `toString()` beside the kernel (the store kernel's emit
 * discipline): real, parseable JavaScript, never a string template. Seeds are deterministic (the session's
 * count of launches + 1); no Math.random, no clock.
 */

import { receiptHTML } from '../../world/game-tag.mjs';
import { buildGameStoreKernel } from './store-kernel.js';
import { CONTRACT_VERSION, MSG_READY, MSG_INIT, MSG_OUTCOME, MSG_DOOR, MSG_SAVE, MSG_AUDIO, MSG_PAUSE, MSG_CONTROLS, MSG_MENU, MSG_GAMEPAD, MSG_SEATS, MSG_SHOWN, MSG_CARD_DONE, MSG_SCENE_END, MSG_LOADING, MSG_HOLD } from './level-contract.js';
import { FONTS, FONT_IDS, STYLE_TOKENS, hexToRgba } from './hud-widgets.js';
import { THEMES } from '../../mana-ui/theme.js';
import { buildControlsKernel } from '../controls/controls-kernel.js';
import { SCHEMES } from '../controls/schemes.js';
import { DEVICES } from '../controls/devices.js';
import { steelMarkCss } from './steel-serpents-mark.js';
import { FRONT_CSS, frontConfig, playFrontRuntime } from './play-front.js';
import { stageConfig, stageCss, stageImportmap, playStageRuntime } from './front-stage-page.js';
import { directCard, stageSource } from './title-direction.js';
import { FRONT_CARDS } from '../playscape/ui/front-cards/loader.js';
import { readScreen, screenPayload } from './screen.js';
import { sideCampaign, buildCampaignProgress } from '../gameworld/side-map/campaign.js';
import { buildFlowKernel, defaultFlow, readFlow, withNaming } from './flow.js';
import { buildTurnKernel, turnOf, TURN_KEYS } from './turn.js';
import { playCineRuntime } from './play-cine.js';
import { dispatchArt, dispatchLogo } from './dispatch-art.js';
import { shellManaConfig, shellManaCss, shellManaScript } from './play-shell-mana.js';

const CTL = buildControlsKernel();
const PAUSE_BUTTONS = CTL.resolve(SCHEMES.shell, { gamepad: DEVICES.gamepad }).bind.gamepad.pause.map((c) => DEVICES.gamepad.buttons[c]);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// JSON inside <script>: a `</script>` in a title must not close the tag
const scriptJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
// the shell made for a screen (screen.js): the safe area (the notch's, the home bar's) held clear by the menus and the
// fixed chrome, buttons no smaller than a thumb, the level's frame standing on the black of its bars; upright, the
// front's title and menu stand in the thumbs' reach at the foot of the screen, its cover above them
const SCREEN_CSS = `:root{--safe-t:env(safe-area-inset-top,0px);--safe-r:env(safe-area-inset-right,0px);--safe-b:env(safe-area-inset-bottom,0px);--safe-l:env(safe-area-inset-left,0px)}
  html,body{height:100dvh;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}
  body{touch-action:manipulation}
  button{min-height:44px}
  button.link{min-height:44px}
  #app{min-height:100dvh;padding:calc(32px + var(--safe-t)) calc(16px + var(--safe-r)) calc(32px + var(--safe-b)) calc(16px + var(--safe-l))}
  #pauseBtn{top:calc(12px + var(--safe-t));right:calc(12px + var(--safe-r));min-width:44px}
  #playtag{top:calc(12px + var(--safe-t));left:calc(12px + var(--safe-l))}
  #toast{bottom:calc(22px + var(--safe-b))}
  #debug{right:calc(12px + var(--safe-r));bottom:calc(12px + var(--safe-b))}
  html[data-screen] #front .fx-skip{right:calc(16px + var(--safe-r));bottom:calc(14px + var(--safe-b))}
  html[data-orientation=portrait] #front .fx-stage.cover{left:0;top:calc(6vh + var(--safe-t));transform:none;width:100vw}
  html[data-orientation=portrait] #front .fx-zone{position:fixed;left:50%!important;top:auto!important;bottom:calc(8vh + var(--safe-b));width:min(320px,calc(100vw - 32px))!important;height:auto!important;transform:translateX(-50%)}
  html[data-orientation=portrait] #front .fx-col:not(.fx-hide){left:50%;right:auto;top:auto;bottom:calc(8vh + var(--safe-b));transform:translateX(-50%);align-items:center;text-align:center;width:calc(100vw - 32px)}
  html[data-orientation=portrait] #front .fx-menu{width:100%;min-width:0}`;

const safeColor = (v, fallback) => (typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v) ? v : fallback);

/** A pick option's picture as the page loads it (turn.js `art`): the export's copy where it baked one (`pickArt`, ref → its
 * file), an image's address as it is, else a sketch's still from the server (game-resolve.js's portrait route). */
export const pickArtSrc = (art, pickArt = null) => (pickArt && typeof pickArt[art] === 'string' ? pickArt[art] : /[/.:]/.test(art) ? art : `/api/sketches/${encodeURIComponent(art)}/png?inline=1`);

export function emitPlayShell(manifest, levels = [], { receipt = null, playtest = false, startLevel = null, stingers = null, frontArt = null, frontStage = null, pickArt = null, uiArt = null, warm = null, preload = false } = {}) {
  if (!manifest || manifest.kind !== 'game') throw new Error("emitPlayShell needs a validated game manifest (kind: 'game')");
  const byRef = new Map(levels.map((l) => [l.ref, l]));
  for (const lv of manifest.levels) {
    if (!byRef.has(lv.ref)) throw new Error(`emitPlayShell: manifest level '${lv.ref}' has no matching entry in levels[] (need its contract + src)`);
    if (!byRef.get(lv.ref).contract) throw new Error(`emitPlayShell: level '${lv.ref}' is missing its contract`);
  }
  if (startLevel !== null && !byRef.has(startLevel)) {
    throw new Error(`emitPlayShell: '${startLevel}' is not a level of this game (levels: ${manifest.levels.map((l) => l.ref).join(', ')})`);
  }
  const levelTable = manifest.levels.map((lv) => {
    const l = byRef.get(lv.ref);
    return { ref: lv.ref, title: sayTitle(lv.title || l.title || lv.ref), gate: lv.gate || null, src: l.src || `levels/${lv.ref}.html`, contract: l.contract, ...(Array.isArray(lv.exits) ? { exits: lv.exits } : {}), ...(l.rolls ? { rolls: true } : {}) };
  });

  // the theme: the same tokens as the arena shell and the levels' HUD; sanitized here so a hand-poked row cannot
  // inject into the CSS context
  const theme = manifest.theme || {};
  // (a bare HUD look, the world's `hud`, mana-ui/theme.js: no menu button under a mouse, the pause on Esc; a finger keeps it)
  const bareHud = typeof manifest.hud === 'string' && THEMES[manifest.hud]?.hud === 'bare';
  const c = {
    bg: safeColor(theme.bg, '#0e1116'),
    ink: safeColor(theme.ink, '#e8edf4'),
    accent: safeColor(theme.accent, '#5fb0ff'),
    accent2: safeColor(theme.accent2, '#e8b96a'),
    line: safeColor(theme.line, '#2a303b'),
  };
  const panel = hexToRgba(safeColor(theme.panel, '#161a22'), 0.86);
  const font = FONT_IDS.includes(theme.font) ? FONTS[theme.font] : 'system-ui,-apple-system,"Segoe UI",sans-serif';
  const levelTheme = {};
  for (const k of STYLE_TOKENS) { const v = safeColor(theme[k], null); if (v) levelTheme[k] = v; }
  if (FONT_IDS.includes(theme.font)) levelTheme.font = theme.font;

  // DOOR LINKS (game-manifest.js links): a door end of one level → the level and door it opens into, both ways. Absent:
  // no key, and the page is as it was
  const links = Array.isArray(manifest.links) && manifest.links.length
    ? manifest.links.reduce((m, lk) => { (m[lk.from.ref] ||= {})[lk.from.door] = lk.to; (m[lk.to.ref] ||= {})[lk.to.door] = lk.from; return m; }, {})
    : null;
  // THE FLOW (flow.js): what plays when, the game's own, else the one its front, levels and run make
  // (A NAME ASKED, game-manifest.js naming: the name screen before the first level, where the flow has none of its own)
  const flow0 = manifest.flow || defaultFlow({ levels: levelTable, links: manifest.links, run: manifest.run, final: manifest.final, front: manifest.front, campaign: manifest.campaign, ...(manifest.gameOver === true ? { gameOver: true } : {}) });
  const flow = manifest.naming ? withNaming(flow0) : flow0;
  // THE TURNS (turn.js): a level step that says picks or a trigger is run as a turn; a game whose steps say none
  // carries no key and none of the kernel. Picks are drawn by mana-ui: with no ui said, in the greybox
  const turns = {};
  for (const [id, st] of Object.entries(flow.steps)) if (st.kind === 'level' && TURN_KEYS.some((k) => st[k] !== undefined)) turns[id] = turnOf(st);
  // (an option's picture, `art`, as the page loads it: pickArtSrc)
  for (const T of Object.values(turns)) for (const p of T.picks) if (p.from && Array.isArray(p.from.options)) p.from.options = p.from.options.map((o) => (o && o.art ? { ...o, art: pickArtSrc(o.art, pickArt) } : o));
  const hasTurns = Object.keys(turns).length > 0, hasPicks = Object.values(turns).some((t) => t.picks.length);
  if (hasTurns) {
    const errs = readFlow(flow, { levels: levelTable.map((l) => l.ref), consumes: Object.fromEntries(levelTable.map((l) => [l.ref, (l.contract.consumes || []).map((c) => c.slice)])) });
    if (errs.length) throw new Error(`emitPlayShell: ${errs.join('; ')}`);
  }
  // (a name asked is typed on mana-ui's keyboard, so a pad can type it: in the greybox too where the game says no ui)
  const ui = manifest.ui || (hasPicks || manifest.naming ? {} : null);
  // (a STORY SLIDESHOW in the flow, flow.js `slides`: mana-ui's story screen to draw it on, play-cine.js to play it)
  const slidesIn = Object.values(flow.steps || {}).some((s) => s && Array.isArray(s.slides));
  const stageCard = manifest.front && manifest.front.stage && frontStage ? directCard(FRONT_CARDS[manifest.front.stage.composition], manifest.front.stage.direction, frontStage.background) || null : null;
  const customTitle = stageCard || frontArt || uiArt?.['screen.title'];
  const steelTitle = manifest.front?.wordmark === 'steel-serpents' && manifest.title === 'Steel Serpents';
  const logo = customTitle ? '' : steelTitle ? steelMarkCss() : ui?.menu === 'dispatch' ? dispatchLogo(manifest.title) : '';
  if (ui?.menu === 'dispatch') uiArt = dispatchArt(uiArt, stageCard || frontArt);
  // (the screens in mana-ui, and their sounds where the game's ui names a set the recorded library voices: the sounds are
  // the page script's, play-shell-mana.js shellManaScript, never the cfg's)
  // (the pick screen too where the turns ask for picks, or the title asks which save: `slots`; the game over's screen,
  // a game's with gameOver; the name asked, a game's naming)
  const manaAll = ui ? shellManaConfig(ui, { uiArt, ...(hasPicks || (Number.isInteger(manifest.slots) && manifest.slots > 1) ? { picks: true } : {}), ...(stageCard ? { staged: true } : {}), ...(manifest.gameOver === true ? { gameOver: true } : {}), ...(manifest.naming ? { naming: manifest.naming } : {}), ...(slidesIn ? { slides: true } : {}), ...(Array.isArray(manifest.wardrobe) && manifest.wardrobe.length ? { wardrobe: true } : {}) }) : null;
  const { sounds: manaSounds = null, soundsK = null, soundsOf = null, ...manaRest } = manaAll || {};
  const cfg = {
    ...(receipt ? { revision: receipt.revision } : {}),
    manifest,
    levels: levelTable,
    ...(links ? { links } : {}),
    theme: Object.keys(levelTheme).length ? levelTheme : null,
    playtest: !!playtest,
    startLevel,
    ...(manifest.run ? { run: { length: manifest.run.length, ...(manifest.run.repeat ? { repeat: true } : {}) } } : {}),
    // the result's stingers (music.victory / music.defeat, resolved to srcs): absent, no key
    ...(stingers && (stingers.victory || stingers.defeat) ? { stingers: { victory: stingers.victory || null, defeat: stingers.defeat || null } } : {}),
    // the screens' score (music.menu, resolved to a src): looped while a screen is up, never under a level
    ...(stingers && stingers.menu ? { screens: stingers.menu } : {}),
    wire: { version: CONTRACT_VERSION, ready: MSG_READY, init: MSG_INIT, outcome: MSG_OUTCOME, audio: MSG_AUDIO, pause: MSG_PAUSE, controls: MSG_CONTROLS, menu: MSG_MENU, gamepad: MSG_GAMEPAD, seats: MSG_SEATS, shown: MSG_SHOWN, loading: MSG_LOADING, cardDone: MSG_CARD_DONE, sceneEnd: MSG_SCENE_END, ...(levelTable.some((l) => l.contract && l.contract.save) ? { save: MSG_SAVE } : {}), ...(links ? { door: MSG_DOOR } : {}), ...(preload && Array.isArray(warm) && warm.length && !stageCard ? { hold: MSG_HOLD } : {}) },
    pauseButtons: PAUSE_BUTTONS,
    // THE FRONT (play-front.js): a title over a cover, the start menu, options, credits, the end; absent, no key (a
    // staged front draws no cover: its stage is the title's picture)
    ...(manifest.front ? { front: frontConfig(manifest.front, stageCard ? null : frontArt, { levels: levelTable.length, run: !!manifest.run }) } : {}),
    // THE STAGE (front-stage-page.js): the start screen laid out by its card from the plates export_game baked; a
    // front with no stage, or a page no export baked one for, carries no key and none of its sheet or code
    ...(stageCard ? { stage: stageConfig(stageCard, frontStage.plates || [], { title: manifest.title, treatment: manifest.front.stage.treatment || 'cutout', three: frontStage.three || null, warm: frontStage.warm || null, titleArt: frontStage.titleArt, background: frontStage.background || null }) } : {}),
    // THE RAMP WITHOUT A STAGE (export_game): the first level's page and the files it fetches, brought into the
    // browser's cache while the screens are up, so play starts from it; a staged front warms them itself; absent, no key
    ...(Array.isArray(warm) && warm.length && !stageCard ? { warm } : {}),
    // THE LEVEL OPENED AHEAD (export_game): the first level, the warm list's page, opened in the level's frame behind the
    // title and held there (MSG_HOLD), its world built and drawn while the screens are up, so play begins as it is pressed;
    // the screens' music waits for it; absent, no key
    ...(preload && Array.isArray(warm) && warm.length && !stageCard ? { preload: true } : {}),
    flow,
    ...(hasTurns ? { turns } : {}),
    // (a bare HUD look draws no pause button under a mouse: the media a mana-ui shell asks, said only by such a game)
    ...(bareHud && ui ? { bareHud: '(hover:hover) and (pointer:fine)' } : {}),
    // THE SCREENS IN MANA-UI (play-shell-mana.js): the game's ui, its look resolved; absent, no key and none of it inlined
    ...(manaAll ? { mana: manaRest } : {}),
  };
  // (with mana-ui the front's words are drawn by it: the front's own sheet and code stay out)
  const mana = !!cfg.mana, front = !!cfg.front && !mana;
  // A CUTSCENE PLAYED AS A VIDEO (flow.js: a cinematic's `film` or `video`, play-cine.js): its player is inlined only in
  // a game whose flow has one. Absent: not a byte of it
  const cine = slidesIn || Object.values(cfg.flow.steps || {}).some((s) => s && s.kind === 'cinematic' && (s.film !== undefined || s.video !== undefined));
  // THE SCREEN (screen.js): the game is made for a phone, a tablet or a monitor; its levels hold the frame, and the shell
  // fills the device to its edges with its chrome clear of the notch and the home bar, its buttons a thumb's size.
  // Absent: no attribute, no rule, the page as it was
  const screen = manifest.screen != null ? readScreen(manifest.screen) : null;

  return `<!doctype html>
<html lang="en"${screen ? ` data-screen="${screen.pole}" data-orientation="${screen.orientation}"` : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1${screen ? ', viewport-fit=cover' : ''}">
${receipt ? receiptHTML(receipt) : ''}<title>${esc(manifest.title)}${playtest ? ' · playtest' : ''}</title>
<style>
  :root{--bg:${c.bg};--ink:${c.ink};--accent:${c.accent};--accent2:${c.accent2};--line:${c.line};--panel:${panel};--dim:color-mix(in srgb,var(--ink) 58%,transparent)}
  *{box-sizing:border-box}
  html,body{margin:0;height:100%}
  body{background:var(--bg);color:var(--ink);font:15px/1.45 ${font};-webkit-font-smoothing:antialiased}
  button{font:inherit;color:inherit;cursor:pointer;border:1px solid var(--line);background:var(--panel);border-radius:10px;padding:10px 18px}
  button:hover:not(:disabled){border-color:var(--accent)}
  button:disabled{opacity:.45;cursor:default}
  button.primary{background:var(--accent);border-color:var(--accent);color:var(--bg);font-weight:600}
  button.primary:hover{filter:brightness(1.08)}
  button.link{background:none;border:none;color:var(--dim);padding:6px 8px;font-size:13px}
  button.link:hover{color:var(--ink)}
  #app{min-height:100%;display:flex;align-items:center;justify-content:center;padding:32px 16px}
  .screen{width:100%;max-width:560px;display:flex;flex-direction:column;gap:14px;align-items:stretch}
  .center{align-items:center;text-align:center}
  h1{font-size:clamp(30px,6vw,46px);line-height:1.1;margin:0;letter-spacing:-.01em}
  h2{font-size:22px;margin:0}
  .eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim)}
  .muted{color:var(--dim);font-size:14px}
  .big{font-size:17px;padding:13px 34px;border-radius:12px}
  .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .card{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}
  .card .grow{flex:1;min-width:0}
  .card .name{font-weight:600}
  .badge{font-size:12px;color:var(--accent2)}
  .result-mark{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}
  .result-mark.fail{color:var(--accent2)}
  .gains{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
  .gains li{border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:14px;background:var(--panel)}
  table{border-collapse:collapse;width:100%;font-size:14px}
  th,td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:right}
  th:first-child,td:first-child{text-align:left}
  th{font-weight:500;color:var(--dim);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
  tr.me td{color:var(--accent)}
  #frame{position:fixed;inset:0;width:100%;height:100%;border:0;display:none;background:#000}
${cfg.preload ? `  #preTag{position:fixed;right:22px;bottom:16px;z-index:60;font:600 12px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.78);text-shadow:0 1px 3px rgba(0,0,0,.85);pointer-events:none;display:none}
` : ''}  /* THE CROSSING (a way taken aboard, a megaworld's crossings): the trip shown while the next map is built, over the veil */
  #crossing{position:fixed;inset:0;display:none;z-index:9;background:#0b1220;overflow:hidden}
  #crossing svg{position:absolute;inset:0;width:100%;height:100%}
  #crossing .to{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);white-space:nowrap;padding:.25em .9em;border-radius:999px;background:rgba(10,18,32,.38);color:#fff;font-size:clamp(16px,3.2vw,30px);letter-spacing:.06em;text-shadow:0 2px 8px rgba(0,0,0,.6)}
  @keyframes cr-drift{from{transform:translateX(0)}to{transform:translateX(-200px)}}
  @keyframes cr-drift-slow{from{transform:translateX(0)}to{transform:translateX(-400px)}}
  @keyframes cr-bob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-4px) rotate(1.5deg)}}
  #crossing .w1{animation:cr-drift 3.2s linear infinite}
  #crossing .w2{animation:cr-drift 5s linear infinite}
  #crossing .c1{animation:cr-drift-slow 9s linear infinite}
  #crossing .c2{animation:cr-drift-slow 15s linear infinite}
  #crossing .bob{animation:cr-bob 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
  #veil{position:fixed;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;background:var(--bg);z-index:5}
  #veil .bar{width:180px;height:3px;border-radius:2px;background:var(--line);overflow:hidden}
  #veil .bar i{display:block;height:100%;width:40%;background:var(--accent);animation:slide 1.1s ease-in-out infinite}
  @keyframes slide{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
  #pauseBtn{position:fixed;top:12px;right:12px;z-index:6;display:none;padding:6px 12px;background:var(--panel);border-radius:8px}
${bareHud ? '  @media (hover:hover) and (pointer:fine){#pauseBtn{display:none!important}}\n' : ''}  #pause{position:fixed;inset:0;z-index:7;display:none;align-items:center;justify-content:center;background:color-mix(in srgb,var(--bg) 72%,transparent);backdrop-filter:blur(6px)}
  #pause .screen{max-width:340px;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:22px}
  dl.keys{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0;font-size:14px}
  dl.keys dt{color:var(--accent);white-space:nowrap}
  dl.keys dd{margin:0}
  #toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9;display:none;max-width:90vw;padding:10px 16px;border-radius:10px;background:var(--panel);border:1px solid var(--accent2);font-size:14px}
  #playtag{position:fixed;top:12px;left:12px;z-index:8;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent2);border:1px solid var(--accent2);border-radius:6px;padding:3px 8px;background:var(--panel);display:none}
  #debug{position:fixed;right:12px;bottom:12px;z-index:8;max-width:min(440px,calc(100vw - 24px));display:none}
  #debug summary{cursor:pointer;font-size:12px;color:var(--dim);text-align:right;list-style:none}
  #debug .body{margin-top:6px;max-height:56vh;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px;font:12px/1.4 ui-monospace,Menlo,monospace}
  #debug pre{margin:4px 0 10px;white-space:pre-wrap;word-break:break-word}
  #debug h4{margin:0;font:600 11px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--dim)}${screen ? `
  ${SCREEN_CSS}` : ''}${front ? `
  ${FRONT_CSS}` : ''}${mana ? `
  ${shellManaCss(ui, { slides: slidesIn, uiArt })}${logo}` : ''}${mana && screen ? `
  ${manaFrameCss(screen)}` : ''}${stageCard ? `
  ${stageCss(stageCard, { mana, live: !!cfg.stage.three, treatment: cfg.stage.treatment, background: !!cfg.stage.background, titleArt: cfg.stage.titleArt })}` : ''}
</style>${stageCard && cfg.stage.three ? `<script type="importmap">${stageImportmap(frontStage.three)}</script>` : ''}</head>
<body>
<main id="app"></main>${front ? `
<div id="front"></div>` : ''}
<iframe id="frame" title="level" allow="gamepad; fullscreen; autoplay"></iframe>${cfg.preload ? '\n<div id="preTag"></div>' : ''}
<div id="veil"><div class="muted" id="veilText">loading</div><div class="bar"><i></i></div></div>
<div id="crossing"></div>
<button id="pauseBtn" aria-label="pause">☰</button>
<div id="pause"></div>
<div id="playtag">playtest · nothing is saved</div>
<details id="debug"><summary>debug</summary><div class="body" id="debugBody"></div></details>
<div id="toast" role="status"></div>
<script>window.__mojReadPads = ${livePads.toString()};
${front ? `
const __mojFront = (${playFrontRuntime.toString()});` : ''}${stageCard ? `
const __mojStage = (${stageSource(playStageRuntime, stageCard, cfg.stage.background, cfg.stage.titleArt, mana && uiArt)});` : ''}${mana ? `
${shellManaScript(manaSounds ? { sounds: manaSounds, soundsK, soundsOf } : null, uiArt)}` : ''}${cine ? `
const __mojCine = (${playCineRuntime.toString()});` : ''}
const K = (${buildGameStoreKernel.toString()})(${JSON.stringify(receipt?.revision ?? null)});
const __mojFlowK = (${buildFlowKernel.toString()})();${manifest.campaign ? `
const __campaignProgress = (${buildCampaignProgress.toString()})(${sideCampaign.toString()});` : ''}${hasTurns ? `
const __mojTurnK = (${buildTurnKernel.toString()})();` : ''}
(${playShellRuntime.toString()})(${scriptJson(cfg)}, K);
</script>
</body></html>`;
}

// a level's title as a player reads it: one that is only an id (lower case, digits and hyphens, parts joined by ·) is
// said in words (small-meadow-1 · approach-a → Small Meadow 1 · Approach A); a title written as words is left as it is
const sayTitle = (t) => (/^[a-z0-9]+(-[a-z0-9]+)*( · [a-z0-9]+(-[a-z0-9]+)*)*$/.test(t) && t.includes('-') ? t.replace(/-/g, ' ').replace(/(^| )([a-z])/g, (m, a, c) => a + c.toUpperCase()) : t);

// THE GAME'S FRAME over its screens (screen.js): a game made for a phone or a monitor has its menus drawn in the box its
// levels are (the frame's aspect, longer along its long axis up to the reach), centred, the rest of the device barred as
// a level's is. Only a game with both a screen and mana-ui's screens carries it.
function manaFrameCss(screen) {
  const P = screenPayload(screen), lo = P.portrait ? P.aspect / P.reach : P.aspect, hi = P.portrait ? P.aspect : P.aspect * P.reach;
  const w = `min(100vw, calc(100dvh * ${hi}))`, h = `min(100dvh, calc(100vw / ${lo}))`;
  return `#mana > .mana-root{left:calc((100vw - ${w}) / 2);top:calc((100dvh - ${h}) / 2);right:auto;bottom:auto;width:${w};height:${h}}`;
}

/**
 * The page's code, inlined whole (never called in node). `cfg` is the emit's config, `K` the store kernel.
 * Everything visible is built with textContent: titles and item names never become markup.
 */
export function playShellRuntime(cfg, K) {
  const M = cfg.manifest, LEVELS = cfg.levels, W = cfg.wire, SCHEMA = M.store;
  const PLAYTEST = cfg.playtest;
  const DEBUG = PLAYTEST || /(^|[?&])debug=1(&|$)/.test(location.search.slice(1));
  const $ = (id) => document.getElementById(id);
  const app = $('app'), frame = $('frame'), veil = $('veil'), pauseBtn = $('pauseBtn'), pauseEl = $('pause');
  // THE FLOW (flow.js): what plays when. Every screen's buttons and every level's end are events the flow steps on;
  // `at` is the step the game is on and the level last played
  const FK = __mojFlowK, FLOW = cfg.flow;
  // (a game whose flow plays a video has its player inlined, play-cine.js; any other has none)
  const CINE = typeof __mojCine === 'function' ? __mojCine({ go: (e) => go(e), show: (n) => show(n), app, here: () => at }) : null;
  // THE TURNS (turn.js): a level step that says picks or a trigger is run as a turn; `turn` is the one being played
  // ({ T, lv, from, s: the kernel's state, draft: a pick of several, being made })
  const TK = typeof __mojTurnK === 'object' ? __mojTurnK : null, TURNS = cfg.turns || {};
  let turn = null, againTurn = false;
  let at = { step: null, level: null }, holdTimer = 0, holdUntil = null, idleTimer = 0, idleAfter = 0, lastOutcome = null, waitCard = null;

  function el(tag, props, kids) {
    const n = document.createElement(tag);
    if (props) for (const k in props) {
      if (props[k] === null || props[k] === undefined) continue;
      if (k === 'text') n.textContent = props[k];
      else if (k === 'on') n.addEventListener('click', props[k]);
      else if (k === 'cls') n.className = props[k];
      else n.setAttribute(k, props[k]);
    }
    for (const kid of kids || []) if (kid) n.appendChild(kid);
    return n;
  }
  const clone = (v) => JSON.parse(JSON.stringify(v));
  let toastTimer = 0;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = 'none'; }, 5200);
  }

  // ---- the store: a save in localStorage for a game, memory for a playtest ----
  // (ROOT: the game's own keys, its settings, runs and bests; the save and what goes with it are a SLOT's, below)
  const ROOT = cfg.revision ? 'moj-revision:' + cfg.revision : M.campaign ? 'moj-campaign:' + M.campaign.key : 'moj-play:' + M.title;
  const SET_KEY = ROOT + ':settings';
  const mem = {};
  let storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
  if (!PLAYTEST) {
    try { localStorage.setItem(ROOT + ':probe', '1'); localStorage.removeItem(ROOT + ':probe'); storage = localStorage; }
    catch (e) { /* file:// or blocked storage: this session only */ }
  }
  let settings = { sfxOn: true };
  try { const s = JSON.parse(storage.getItem(SET_KEY) || 'null'); if (s && typeof s === 'object') settings = Object.assign(settings, s); } catch (e) { /* fresh prefs */ }
  const saveSettings = () => { try { storage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) { /* session only */ } };

  // SAVE SLOTS (the game's `slots`, game-manifest.js): the save, the flow's steps it has seen and a level's own progress
  // kept under the slot in use, slot 1 the game's own keys (a game saved before it had slots continues as its first);
  // the slot in use kept beside the settings, and asked at the title's play or continue (slotAsk)
  const SLOTS = Number.isInteger(M.slots) && M.slots > 1 ? M.slots : 0, SLOT_KEY = ROOT + ':slot';
  const slotRoot = (n) => (n > 1 ? ROOT + ':slot' + n : ROOT);
  let slot = 1;
  if (SLOTS) { const n = Number(storage.getItem(SLOT_KEY)); if (Number.isInteger(n) && n >= 1 && n <= SLOTS) slot = n; }
  let SAVE_KEY = slotRoot(slot);
  let state, runLog;
  // the flow's steps this save has entered (its cinematics: an opening plays on a first boot, the flow's `unseen`), kept
  // beside the save and cleared with it
  let SEEN_KEY = SAVE_KEY + ':seen';
  let seenSteps = {};
  let fieldAlbum = null;
  function freshStore() { fieldAlbum = null; state = K.createStore(SCHEMA); runLog = []; }
  // a reset (the player's, the drawer's): the store anew, and what the flow has shown forgotten with it (a first boot's
  // fresh store keeps it: a player who has seen the opening and not yet finished a level has no save, and has seen it)
  // THE LEVEL'S OWN SAVE (level-contract.js MSG_SAVE, a level that keeps its progress: the open city, one long level):
  // the newest of each level's, kept beside the store; continue goes to the last one saved and hands it back on its
  // launch (params.__resume); a reset or a new game forgets it. A game whose levels keep none: nothing of it runs
  let PROGRESS_KEY = SAVE_KEY + ':progress';
  let progress = {};
  const keepProgress = () => { try { storage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) { /* session only */ } };
  function resetStore() { freshStore(); seenSteps = {}; try { storage.removeItem(SEEN_KEY); } catch (e) { /* session only */ } if (W.save) { progress = {}; try { storage.removeItem(PROGRESS_KEY); } catch (e) { /* session only */ } } }
  // a slot taken up: its keys, then its save, what it has seen and its own progress read (none: a fresh store)
  function loadSlot(n) {
    slot = n; SAVE_KEY = slotRoot(n); SEEN_KEY = SAVE_KEY + ':seen'; PROGRESS_KEY = SAVE_KEY + ':progress';
    if (SLOTS) { try { storage.setItem(SLOT_KEY, String(n)); } catch (e) { /* session only */ } }
    seenSteps = {};
    try { const v = JSON.parse(storage.getItem(SEEN_KEY) || 'null'); if (v && typeof v === 'object') seenSteps = v; } catch (e) { /* none seen */ }
    progress = {};
    if (W.save) { try { const v = JSON.parse(storage.getItem(PROGRESS_KEY) || 'null'); if (v && typeof v === 'object') progress = v; } catch (e) { /* none kept */ } }
    const raw = storage.getItem(SAVE_KEY);
    if (raw) {
      const p = K.parseSave(raw);
      if (p.ok) { state = p.save.storeState; runLog = p.save.runLog; return; }
    }
    freshStore();
  }
  loadSlot(slot);
  const persist = () => { try { storage.setItem(SAVE_KEY, K.makeSave(state, runLog)); } catch (e) { /* session only */ } };
  // A NAME ASKED (M.naming): the name as the store holds it, and the one typed, kept by rename (a game whose level keeps
  // its own save forgets it first, as its new game would, so the name is not lost with it)
  const NAMING = M.naming || null;
  function namingInfo() {
    const N = NAMING, sl = state[N.slice] || {}, who = N.id ? (sl.roster || {})[N.id] : sl;
    return { label: N.label || 'Your name', value: (who && who.name) || '', max: N.max || 12, min: N.min || 1, back: !!onOf('back') };
  }
  function named(name) {
    if (W.save && progress.__last) resetStore();
    const r = K.applyEvents(SCHEMA, state, [Object.assign({ type: 'rename', slice: NAMING.slice, name: String(name || '') }, NAMING.id ? { id: NAMING.id } : {})]);
    if (!r.ok) return false;
    state = r.state; persist();
    return go('done');
  }

  const progression = (SCHEMA.slices.filter((s) => s.kind === 'progression')[0] || {}).name;
  const campaignState = () => __campaignProgress.read(M.campaign, state[progression]?.completed ?? {});
  const campaignRow = ref => campaignState().rows.find(r => r.ref === ref);
  const campaignMenu = () => {
    const C = campaignState(), done = C.cleared, title = r => r.name || LEVELS.find(l => l.ref === r.ref)?.title || r.id;
    return C.rows.map(r => ({ ref: r.ref ?? r.id, title: title(r), cleared: done.includes(r.id),
      open: !!r.ref && (PLAYTEST || C.open.includes(r.id)),
      lock: !r.ref ? 'planned, not built' : !PLAYTEST && !C.open.includes(r.id) ?
        (r.id === M.campaign.fortress?.id ? 'clear all roster worlds first' : 'clear ' + title(M.campaign.opening) + ' first') : null,
      reward: r.reward ? (C.rewards.includes(r.reward) ? 'earned: ' : 'reward: ') + r.reward + (r.ability ? ' · ' + r.ability : '') : null }));
  };
  const cleared = ref => M.campaign ? campaignState().cleared.includes(campaignRow(ref)?.id) : !!(progression && state[progression].completed[ref]);
  // a map game (levels with exits): a level is open once found through an open exit; a list game reads its gates.
  // A playtest opens every level to pick from; travel inside the game still follows the game's own exits and keys.
  const MAP = K.isMap(LEVELS);
  // ---- the atlas (a megaworld): where the player is, kept in the store; found by having been, never by completing ----
  const ATLAS = M.atlas || null;
  const atlas = () => (ATLAS && state[ATLAS.slice] ? state[ATLAS.slice].flags : {});
  const setAtlas = (flags) => { const r = K.applyEvents(SCHEMA, state, Object.keys(flags).map((key) => ({ type: 'setFlag', slice: ATLAS.slice, key, value: flags[key] }))); if (r.ok) state = r.state; };
  const atlasFound = () => {
    const F = atlas(), found = {};
    if (LEVELS.length) found[LEVELS[0].ref] = true;
    LEVELS.forEach((lv) => { if (F['been:' + lv.ref]) { found[lv.ref] = true; (lv.exits || []).forEach((x) => { if (K.evalGate(SCHEMA, state, x.gate)) found[x.to] = true; }); } });
    return found;
  };
  const isOpen = (lv) => PLAYTEST || (M.campaign ? campaignState().open.includes(campaignRow(lv.ref)?.id) : ATLAS ? !!atlasFound()[lv.ref] && K.evalGate(SCHEMA, state, lv.gate) : MAP ? !!K.reachable(SCHEMA, state, LEVELS)[lv.ref] : K.evalGate(SCHEMA, state, lv.gate));
  const needs = (g) => (g.completed ? 'clear ' + levelTitle(g.completed) + ' first' : g.has ? 'needs ' + (g.count > 1 ? g.count + ' × ' : 'a ') + g.has : 'locked');
  // THE HERO'S WARDROBE (game-manifest.js wardrobe, gameworld/hero-wardrobe.js): the outfits the hero is dressed in
  // between levels (on the level list, never in one), each open once its gate holds in the store; the one worn kept with
  // the settings, and each level asked for in it (its address's ?skin=: the page carries that skin alone). A skin whose
  // gate no longer holds (a new game) is not worn
  const WARDROBE = Array.isArray(M.wardrobe) && M.wardrobe.length ? M.wardrobe : null;
  const skinOpen = (S) => PLAYTEST || !S.unlock || K.evalGate(SCHEMA, state, S.unlock);
  const wornSkin = () => { const S = WARDROBE && WARDROBE.find((x) => x.id === settings.skin); return S && skinOpen(S) ? S.id : null; };
  const wardrobeRows = () => (WARDROBE ? [{ id: null, name: 'own clothes', open: true, worn: !wornSkin() }, ...WARDROBE.map((S) => ({ id: S.id, name: S.name, open: skinOpen(S), worn: wornSkin() === S.id, ...(skinOpen(S) ? {} : { lock: S.unlock.has ? needs(S.unlock) : 'locked' }) }))] : []);
  const wear = (id) => { const S = WARDROBE && WARDROBE.find((x) => x.id === id); if (id && !(S && skinOpen(S))) return; settings.skin = id || null; saveSettings(); };
  const wornName = () => { const id = wornSkin(), S = id && WARDROBE.find((x) => x.id === id); return S ? S.name : 'own clothes'; };
  // (a level's address in the skin worn)
  const inSkin = (src) => { const id = WARDROBE && wornSkin(); return id ? src + (src.indexOf('?') >= 0 ? '&' : '?') + 'skin=' + encodeURIComponent(id) : src; };
  const sliceKind = (name) => (SCHEMA.slices.find((s) => s.name === name) || {}).kind;
  const levelTitle = (ref) => (LEVELS.find((l) => l.ref === ref) || {}).title || ref;

  // ---- debug drawer: the raw store, what was sent, what came back ----
  let lastParams = null, lastEnvelope = null, lastErrors = null;
  function renderDebug() {
    if (!DEBUG) return;
    const d = $('debug');
    d.style.display = 'block';
    if (PLAYTEST) d.open = true;
    const body = $('debugBody');
    body.textContent = '';
    const block = (title, v) => { body.appendChild(el('h4', { text: title })); body.appendChild(el('pre', { text: typeof v === 'string' ? v : JSON.stringify(v, null, 2) })); };
    if (lastErrors) block('rejected outcome', lastErrors.join('\n'));
    if (lastEnvelope) block('last envelope', lastEnvelope);
    if (lastParams) block('last params', lastParams);
    block('store', state);
    block('run log', runLog.length + ' session' + (runLog.length === 1 ? '' : 's'));
    body.appendChild(el('button', { cls: 'link', text: 'reset store', on: () => { resetStore(); persist(); lastErrors = null; renderDebug(); if (screen !== 'level') home(); } }));
  }
  if (PLAYTEST) $('playtag').style.display = 'block';

  // ---- screens ----
  let screen = 'title', session = null, launches = 0;
  function show(s) {
    screen = s;
    const playing = s === 'level';
    // (the level opened ahead, cfg.preload: its frame kept under the screens, drawn but unseen and untouched)
    const held = !playing && !!pre && !pre.used;
    frame.style.display = playing || held ? 'block' : 'none';
    if (cfg.preload) { frame.style.opacity = held ? '0' : ''; frame.style.pointerEvents = held ? 'none' : ''; }
    pauseBtn.style.display = playing ? 'block' : 'none';
    app.style.display = playing ? 'none' : 'flex';
    if (front && s !== 'title') $('front').style.display = 'none';
    // (a screen of the shell's: the keys its own again, the level's frame gone)
    if (!playing) { setPaused(false); if (!held) frame.removeAttribute('src'); veil.style.display = 'none'; cutLevelSound(); try { window.focus(); } catch (e) { /* none */ } }
    if (STAGE) STAGE.show(!playing);
    renderDebug();
  }
  // home: the flow's (its `home`, else the first screen past an attract): where quitting and resetting go
  const home = () => enter({ step: FK.homeOf(FLOW), level: at.level });
  // what the result and the pause call home: the front's title, else the levels or the title
  // (said from the flow's home: the screen quitting goes to, whoever draws it)
  const homeWord = () => { const h = FLOW.steps[FK.homeOf(FLOW)]; return h && h.screen === 'levels' ? 'levels' : 'title'; };

  // ---- RUNS (manifest.run): each run draws `length` of the levels in an order rolled from its number; a clear goes on
  // to the next, a death ends the run; the store carries over from run to run; the deepest run is kept ----
  const RUN = cfg.run || null, RUNS_KEY = ROOT + ':runs', DEEP_KEY = ROOT + ':deepest';
  let run = null;
  const num = (k) => { try { return Number(storage.getItem(k)) || 0; } catch (e) { return 0; } };
  const keep = (k, v) => { try { storage.setItem(k, String(v)); } catch (e) { /* this session only */ } };
  function roll(n) {
    let a = (n * 2654435761) >>> 0;
    const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pool = LEVELS.slice();
    // (`repeat`: a level may be drawn again, never twice running when there is another: a run of one rolled level's maps)
    if (RUN.repeat) { const out = []; let prev = -1; for (let k = 0; k < RUN.length; k++) { let j = Math.floor(rnd() * pool.length); if (pool.length > 1 && j === prev) j = (j + 1) % pool.length; out.push(pool[j]); prev = j; } return out; }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = pool[i]; pool[i] = pool[j]; pool[j] = x; }
    return pool.slice(0, RUN.length);
  }
  // a new run (the flow's $run): its number kept, its order rolled from it; its first level
  function newRun() {
    const n = num(RUNS_KEY) + 1;
    keep(RUNS_KEY, n);
    run = { n, order: roll(n), at: 0 };
    return run.order[0] ? run.order[0].ref : null;
  }
  function renderRunTitle() {
    show('title');
    const deep = num(DEEP_KEY), runs = num(RUNS_KEY);
    app.textContent = '';
    app.appendChild(el('div', { cls: 'screen center' }, [
      PLAYTEST ? el('div', { cls: 'eyebrow', text: 'playtest' }) : null,
      el('h1', { text: M.title }),
      el('div', { cls: 'muted', text: RUN.repeat ? 'a run: ' + RUN.length + ' maps, rolled anew each time; fall, and it ends' : 'a run: ' + RUN.length + ' of ' + LEVELS.length + ' levels, drawn anew each time; fall, and it ends' }),
      runs ? el('div', { cls: 'badge', text: 'deepest: ' + deep + ' of ' + RUN.length + ' · ' + runs + ' run' + (runs === 1 ? '' : 's') }) : null,
      el('div', { cls: 'row' }, [el('button', { cls: 'primary big', text: runs ? 'new run' : 'start a run', on: () => go('play') })]),
      !PLAYTEST && runLog.length ? resetLink() : null,
    ]));
  }
  // a run's end: how deep it went, what it gained; a new run, the title, the credits
  // a level that rolls says which of its maps was played (its seed): the number a player names a map by
  let againSeed = null, lastSeed = null;
  const mapSays = (lv, env) => (lv && lv.rolls && env && Number.isFinite(env.seed) ? el('div', { cls: 'muted', text: 'map ' + env.seed }) : null);
  function renderRunResult() {
    if (!run || !lastOutcome) { home(); return; }
    const env = lastOutcome.env, deep = lastOutcome.deep, won = run.at >= run.order.length;
    const r = run, gains = lastOutcome.ok ? gainsOf(env.events || []) : [];
    run = null; session = null;
    show('result');
    app.textContent = '';
    app.appendChild(el('div', { cls: 'screen center' }, [
      el('div', { cls: 'result-mark' + (won ? '' : ' fail'), text: won ? 'run complete' : 'run over' }),
      el('h1', { text: 'run ' + r.n + ': ' + r.at + ' of ' + r.order.length }),
      el('div', { cls: 'muted', text: r.at > deep ? 'the deepest yet' : 'deepest: ' + Math.max(deep, r.at) }),
      mapSays(r.order[Math.min(r.at, r.order.length - 1)], env),
      gains.length ? el('ul', { cls: 'gains' }, gains.map((g) => el('li', { text: g }))) : null,
      env.stats && Array.isArray(env.stats.kept) && env.stats.kept.length ? keptList(r.order[Math.min(r.at, r.order.length - 1)], env) : null,
      el('div', { cls: 'row' }, [el('button', { cls: 'primary', text: 'new run', on: () => go('again') }), el('button', { text: 'title', on: () => go('home') }), onOf('credits') ? el('button', { text: 'credits', on: () => go('credits') }) : null]),
    ]));
  }

  function renderTitle() {
    show('title');
    const first = LEVELS[0];
    const kids = [
      PLAYTEST ? el('div', { cls: 'eyebrow', text: 'playtest' }) : null,
      el('h1', { text: M.title }),
      LEVELS.length > 1 ? el('div', { cls: 'muted', text: LEVELS.length + ' levels' }) : (cleared(first.ref) ? el('div', { cls: 'badge', text: 'cleared' }) : null),
      el('div', { cls: 'row' }, [el('button', { cls: 'primary big', text: 'play', on: () => go('play') })]),
      !PLAYTEST && runLog.length ? resetLink() : null,
    ];
    app.textContent = '';
    app.appendChild(el('div', { cls: 'screen center' }, kids));
  }

  function resetLink() {
    let armed = false;
    const b = el('button', { cls: 'link', text: 'reset progress' });
    b.addEventListener('click', () => {
      if (!armed) { armed = true; b.textContent = 'tap again to reset'; return; }
      resetStore(); persist(); home();
    });
    return b;
  }

  // THE TRAVEL SCREEN (a megaworld): the zones on their rings, the first ring outermost and the core at the centre, the
  // ways between them; a zone found travelled to by a touch, one not yet found a dim mark
  function atlasMap() {
    const S = 320, c = S / 2, rings = ATLAS.rings, n = rings.length, at = atlas().at, box = document.createElement('div'), out = [];
    const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const radius = (i) => (n === 1 ? 0.7 : 1 - i / (n - 1) + (i === n - 1 && rings[i].length > 1 ? 0.3 : 0)) * (c - 34);
    const place = {};
    rings.forEach((r, i) => r.forEach((ref, j) => { const a = -Math.PI / 2 + (2 * Math.PI * j) / r.length + i * 0.35, R = radius(i); place[ref] = [c + R * Math.cos(a), c + R * Math.sin(a)]; }));
    rings.forEach((r, i) => { if (radius(i) > 0) out.push('<circle cx="' + c + '" cy="' + c + '" r="' + radius(i) + '" fill="none" stroke="var(--line)" stroke-dasharray="2 5"/>'); });
    LEVELS.forEach((lv) => (lv.exits || []).forEach((x) => { const p = place[lv.ref], q = place[x.to]; if (p && q) out.push('<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="' + (K.evalGate(SCHEMA, state, x.gate) ? 'var(--dim)' : 'var(--line)') + '"/>'); }));
    LEVELS.forEach((lv) => {
      const p = place[lv.ref]; if (!p) return;
      const open = isOpen(lv), here = lv.ref === at;
      out.push('<g data-zone="' + attr(lv.ref) + '" aria-label="' + attr(lv.title) + '"' + (open ? ' role="button" style="cursor:pointer"' : '') + '><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (here ? 11 : 8) + '" fill="' + (open ? 'var(--accent)' : 'var(--panel)') + '" stroke="' + (here ? 'var(--ink)' : 'var(--line)') + '" stroke-width="' + (here ? 2 : 1) + '"/><text x="' + p[0] + '" y="' + (p[1] + 24) + '" text-anchor="middle" font-size="11" fill="' + (open ? 'var(--ink)' : 'var(--dim)') + '">' + attr(open ? lv.title : '?') + '</text></g>');
    });
    box.innerHTML = '<svg class="atlas" viewBox="0 0 ' + S + ' ' + S + '" style="display:block;width:min(100%,360px);margin:0 auto 12px">' + out.join('') + '</svg>';
    box.querySelectorAll('g[role=button]').forEach((g) => g.addEventListener('click', () => launch(LEVELS.find((l) => l.ref === g.getAttribute('data-zone')))));
    return box.firstChild;
  }

  function renderLevels() {
    show('levels');
    const s = el('div', { cls: 'screen' }, [
      el('div', { cls: 'center screen' }, [PLAYTEST ? el('div', { cls: 'eyebrow', text: 'playtest' }) : null, el('h1', { text: M.title })]),
    ]);
    const lastAt = ATLAS ? atlas().at || null : MAP && runLog.length ? runLog[runLog.length - 1].levelRef : null;
    if (ATLAS) s.appendChild(atlasMap());
    if (M.campaign) campaignMenu().forEach(lv => {
      s.appendChild(el('div', { cls: 'card' }, [
        el('div', { cls: 'grow' }, [el('div', { cls: 'name', text: lv.title }),
          el('div', { cls: 'muted', text: [lv.lock, lv.cleared ? 'cleared' : null, lv.reward].filter(Boolean).join(' · ') })]),
        el('button', { cls: lv.open ? 'primary' : '', text: 'play', disabled: lv.open ? null : 'disabled',
          on: () => { if (lv.open) go('pick', { picked: lv.ref }); } }),
      ]));
    });
    else LEVELS.forEach((lv, i) => {
      const open = isOpen(lv);
      const gated = lv.gate && !K.evalGate(SCHEMA, state, lv.gate);
      const lock = open ? null : (gated ? needs(lv.gate) : 'not found yet');
      // a map's rows say where their exits lead, and what locks them
      const ways = MAP && open && lv.exits ? lv.exits.map((x) => '→ ' + levelTitle(x.to) + (x.gate && !K.evalGate(SCHEMA, state, x.gate) ? ' (' + needs(x.gate) + ')' : '')).join('  ·  ') : null;
      s.appendChild(el('div', { cls: 'card' }, [
        el('div', { cls: 'muted', text: String(i + 1) }),
        el('div', { cls: 'grow' }, [el('div', { cls: 'name', text: lv.title }), lock ? el('div', { cls: 'muted', text: lock }) : null, ways ? el('div', { cls: 'muted', text: ways }) : null]),
        lastAt === lv.ref ? el('span', { cls: 'badge', text: ATLAS ? 'you are here' : 'last here' }) : null,
        cleared(lv.ref) ? el('span', { cls: 'badge', text: 'cleared' }) : null,
        el('button', { cls: open ? 'primary' : '', text: 'play', disabled: open ? null : 'disabled', on: () => { if (open) go('pick', { picked: lv.ref }); } }),
      ]));
    });
    // (the hero's wardrobe, between levels: what is worn, and the way to change it)
    if (WARDROBE) s.appendChild(el('div', { cls: 'card' }, [el('div', { cls: 'grow' }, [el('div', { cls: 'name', text: 'wardrobe' }), el('div', { cls: 'muted', text: wornName() })]), el('button', { text: 'change', on: () => renderWardrobe() })]));
    if (!PLAYTEST && runLog.length) s.appendChild(el('div', { cls: 'row' }, [resetLink()]));
    if (onOf('back')) s.appendChild(el('div', { cls: 'row' }, [el('button', { cls: 'link', text: 'title', on: () => go('back') })]));
    app.textContent = '';
    app.appendChild(s);
  }
  function renderWardrobe() {
    const s = el('div', { cls: 'screen' }, [el('h2', { text: 'wardrobe' })]);
    for (const r of wardrobeRows()) s.appendChild(el('div', { cls: 'card' }, [el('div', { cls: 'grow' }, [el('div', { cls: 'name', text: r.name }), r.open ? null : el('div', { cls: 'muted', text: r.lock })]),
      r.worn ? el('span', { cls: 'badge', text: 'worn' }) : el('button', { cls: r.open ? 'primary' : '', text: 'wear', disabled: r.open ? null : 'disabled', on: () => { if (r.open) { wear(r.id); renderWardrobe(); } } })]));
    s.appendChild(el('div', { cls: 'row' }, [el('button', { text: 'back', on: () => renderLevels() })]));
    app.textContent = '';
    app.appendChild(s);
  }

  // ---- a level: what it consumes rides whole; a pick takes the first `max` members ----
  function paramsFor(lv) {
    const params = {};
    for (const c of lv.contract.consumes || []) {
      const slice = state[c.slice];
      if (M.campaign && c.slice === 'campaign-rewards') {
        params[c.slice] = { items: Object.fromEntries(campaignState().rewards.map(id => [id, 1])) };
        continue;
      }
      if (!c.pick) { params[c.slice] = clone(slice); continue; }
      if (sliceKind(c.slice) === 'inventory') {
        const items = {};
        Object.keys(slice.items).slice(0, c.pick.max).forEach((id) => { items[id] = slice.items[id]; });
        params[c.slice] = { items };
      } else {
        const roster = {};
        Object.keys(slice.roster).slice(0, c.pick.max).forEach((id) => { roster[id] = clone(slice.roster[id]); });
        params[c.slice] = { roster };
      }
    }
    return params;
  }

  let veilCap = 0, veilHint = 0, ctlRows = null;
  // `arrive`: the level a map game's travel came from (the level moves the player to that end of itself); `carry`: the
  // params a door brings in (the session's, and the door it enters by), in place of the level's own
  // outcome STINGERS (music.victory / music.defeat): played once when a level ends, the level's own sound muted under
  // them; fetched once per session (the render is deterministic), cut short by the next launch
  // THE GAME'S SOUND, ONE CONTEXT (this page's): started and resumed inside the player's own presses, which land here,
  // where a host's frame (a claude.ai artifact's, a phone's browser) lets sound start only in one. The screens' score and
  // the stingers play in it as buffers (fetched as the levels' banks are); a level of this page's own plays through it
  // too (scene/channels/audio.js, `window.parent.__mojAudio`: its engines out through `bus()`, the level's own channel,
  // cut as the level ends so nothing it scheduled plays on). A browser without one: the audio elements, as before
  const AUD = { ctx: null, bus: null, failed: false };
  function audioCtx() {
    if (!AUD.ctx && !AUD.failed) { try { const AC = window.AudioContext || window.webkitAudioContext; AUD.ctx = AC ? new AC() : null; } catch (e) { AUD.ctx = null; } if (!AUD.ctx) AUD.failed = true; }
    if (AUD.ctx && AUD.ctx.state === 'suspended') AUD.ctx.resume().catch(() => {});
    return AUD.ctx;
  }
  window.__mojAudio = { get ctx() { return audioCtx(); }, bus() { const c = audioCtx(); if (!c) return null; if (!AUD.bus) { AUD.bus = c.createGain(); AUD.bus.connect(c.destination); } return AUD.bus; } };
  function cutLevelSound() { if (AUD.bus) { try { AUD.bus.disconnect(); } catch (e) { /* none */ } AUD.bus = null; } }
  for (const ev of ['keydown', 'pointerdown', 'touchend']) window.addEventListener(ev, () => { if (AUD.ctx || settings.sfxOn) audioCtx(); }, true);
  // (and kept awake: a host may start it suspended, or suspend it, out of any press; once the page has been pressed, a
  // resume outside one sticks, so a context asleep is woken on the second, sound on)
  setInterval(() => { if (AUD.ctx && settings.sfxOn && AUD.ctx.state !== 'running' && AUD.ctx.state !== 'closed') AUD.ctx.resume().catch(() => {}); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && AUD.ctx && settings.sfxOn) audioCtx(); });
  // a sound file as a buffer in it, once (null: none, or no context: the audio element then)
  const bufs = {};
  const bufOf = (src) => { const c = audioCtx(); if (!c) return Promise.resolve(null); if (!bufs[src]) bufs[src] = fetch(src).then((r) => r.arrayBuffer()).then((a) => new Promise((res, rej) => c.decodeAudioData(a, res, rej))).catch(() => null); return bufs[src]; };
  const STINGERS = cfg.stingers || null, stingerBlob = {};
  let stingerEl = null, stingerSrc = null;
  const stingerOn = () => !!stingerSrc || !!(stingerEl && !stingerEl.paused && !stingerEl.ended);
  const warmStinger = (src) => { if (!src) return; if (audioCtx()) { bufOf(src); return; } if (!stingerBlob[src]) stingerBlob[src] = fetch(src).then((r) => r.blob()).then((b) => URL.createObjectURL(b)).catch(() => null); };
  function playStinger(src) {
    if (!src || !settings.sfxOn) return;
    post({ moj: W.audio, on: false, volume: 1 });
    const c = audioCtx();
    if (c) {
      bufOf(src).then((b) => {
        if (!b) return;
        screensStop(); if (stingerSrc) { try { stingerSrc.stop(); } catch (e) { /* none */ } }
        const g = c.createGain(); g.gain.value = 0.6; g.connect(c.destination);
        const n = c.createBufferSource(); n.buffer = b; n.connect(g); n.onended = () => { if (stingerSrc === n) { stingerSrc = null; if (SCREENS) screensPlay(); } };
        stingerSrc = n; n.start();
      });
      return;
    }
    warmStinger(src);
    stingerBlob[src].then((url) => { if (!url) return; stingerEl = stingerEl || new Audio(); if (SCREENS && !stingerEl.onended) stingerEl.onended = screensPlay; screensStop(); stingerEl.src = url; stingerEl.volume = 0.6; stingerEl.play().catch(() => {}); });
  }
  // `stage`: a cinematic the flow plays on the level's page ({ scene, skip? }, params.__stage): the level plays it, held,
  // and says when it ends
  // THE CROSSING: a way taken aboard (an exit's `crossing`) shows its trip in place of the veil while the next map is
  // built, for CROSS_MIN at least so the trip reads as one, lifted once the map is drawn
  const CROSS_MIN = 2600;
  let crossNext = null, crossUntil = 0, crossTimer = 0;
  function crossScene(by) {
    // (a band of waves twice the screen's width, drifting left by one wave's length and again)
    const waves = (y, c, k) => '<g class="' + k + '"><path fill="' + c + '" d="M0 ' + y + Array.from({ length: 12 }, () => ' q 25 -7 50 0').join('') + ' V 225 H 0 Z"/></g>';
    const cloud = (x, y, r) => '<g fill="#ffffff" opacity=".9"><ellipse cx="' + x + '" cy="' + y + '" rx="' + r * 1.6 + '" ry="' + r * 0.6 + '"/><ellipse cx="' + (x + r * 0.6) + '" cy="' + (y - r * 0.35) + '" rx="' + r * 0.9 + '" ry="' + r * 0.55 + '"/></g>';
    const clouds = (y, r, k, n) => '<g class="' + k + '">' + Array.from({ length: n }, (_, i) => cloud(i * (800 / n) + 30, y + (i % 2) * 14, r)).join('') + '</g>';
    if (by === 'airship') return '<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="crs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f7fcf"/><stop offset="1" stop-color="#d6e6ff"/></linearGradient></defs><rect width="400" height="225" fill="url(#crs)"/>'
      + clouds(150, 26, 'c2', 8) + '<g class="bob"><ellipse cx="200" cy="92" rx="62" ry="24" fill="#c8553d"/><path d="M140 92 h120" stroke="#8a3424" stroke-width="2"/><path d="M262 92 l14 -12 v24 z" fill="#8a3424"/><path d="M178 114 l4 14 M222 114 l-4 14" stroke="#3b2a20" stroke-width="1.5"/><rect x="176" y="126" width="48" height="12" rx="3" fill="#5b4030"/></g>'
      + clouds(190, 34, 'c1', 4) + '</svg>';
    return '<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="crs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2e6"/><stop offset=".62" stop-color="#f3dcb4"/></linearGradient></defs><rect width="400" height="225" fill="url(#crs)"/><circle cx="300" cy="128" r="22" fill="#fff1c9"/>'
      + waves(150, '#3d78a8', 'w2') + '<g class="bob"><path d="M150 150 h100 l-16 18 h-68 z" fill="#5b3a26"/><path d="M200 150 v-62" stroke="#3b2a20" stroke-width="3"/><path d="M203 92 q30 22 0 52 z" fill="#f4ecd8"/><path d="M197 98 q-24 18 0 44 z" fill="#efe4cc"/></g>'
      + waves(166, '#2a5f8c', 'w1') + '</svg>';
  }
  function crossShow(by, title) {
    const el = $('crossing');
    el.innerHTML = crossScene(by) + '<div class="to">' + (by === 'airship' ? 'Flying to ' : 'Sailing to ') + String(title).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]) + '</div>';
    el.style.display = 'block';
    crossUntil = performance.now() + CROSS_MIN;
  }
  function crossDone() {
    const el = $('crossing');
    if (el.style.display === 'none' || !el.style.display) return;
    clearTimeout(crossTimer);
    crossTimer = setTimeout(() => { el.style.display = 'none'; el.innerHTML = ''; }, Math.max(0, crossUntil - performance.now()));
  }
  // THE SCREENS' SCORE (music.menu): looped while a screen is up (the title, the menus, the results), stopped as a level
  // launches, held under a stinger; a browser lets it start once the player has pressed something, so a press tries again
  // THE LEVEL OPENED AHEAD (cfg.preload, export_game): the warm list's level opened in the frame as the screens come up,
  // unseen, and held (MSG_HOLD) once it says it is ready, so its world is fetched, built and its shaders warmed while the
  // title is up; the title says how far it is (#preTag) and its music begins when it is drawn (MSG_SHOWN). Launched, the
  // frame is revealed and given its init; another level launched first, it is let go. Never when the browser asks to save
  // data; a level that never says it is drawn frees the music after PRE_CAP
  const PRE_CAP = 90000;
  let pre = (() => {
    if (!cfg.preload || !cfg.warm) return null;
    const c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return null;
    const lv = LEVELS.find((l) => l.src === cfg.warm[0]);
    return lv ? { lv, src: null, ready: false, shown: false, used: false, pc: 0, step: '', controls: null, cap: 0 } : null;
  })();
  const preTag = (t) => { const e = $('preTag'); if (e) { e.textContent = t; e.style.display = t ? 'block' : 'none'; } };
  function preOpen() {
    if (!pre || pre.used || pre.src || screen === 'level') return;
    pre.src = WARDROBE ? inSkin(pre.lv.src) : pre.lv.src;
    frame.style.display = 'block'; frame.style.opacity = '0'; frame.style.pointerEvents = 'none';
    frame.src = pre.src;
    preTag('loading the game');
    pre.cap = setTimeout(() => { if (pre && !pre.used && !pre.shown) { pre.shown = true; preTag(''); screensPlay(); } }, PRE_CAP);
  }
  // (what the held level says before it is launched: its ready answered with a hold, its loading said on the title, its
  // first steady frame the music's cue)
  function preHeard(d) {
    if (d.moj === 'field:read') { post({ moj: 'field:album', album: fieldAlbum }); return; }
    if (d.moj === W.ready) { pre.ready = true; post({ moj: W.hold }); return; }
    if (W.loading && d.moj === W.loading) { if (typeof d.progress === 'number') pre.pc = Math.max(0, Math.min(100, d.progress)); pre.step = typeof d.step === 'string' ? d.step : ''; if (!pre.shown) preTag('loading the game · ' + Math.round(pre.pc) + '%'); return; }
    if (d.moj === W.controls) { pre.controls = Array.isArray(d.rows) && d.rows.length ? d.rows : null; return; }
    if (d.moj === W.shown) { pre.shown = true; clearTimeout(pre.cap); preTag('ready'); setTimeout(() => { if (pre && !pre.used) preTag(''); }, 2500); screensPlay(); }
  }
  // (launched: the held level revealed, given its init, its veil lifted at once where it was drawn already)
  function preUse() {
    pre.used = true; clearTimeout(pre.cap); preTag('');
    frame.style.opacity = ''; frame.style.pointerEvents = '';
    if (pre.controls) ctlRows = pre.controls;
    if (pre.ready) { post({ moj: W.init, contractVersion: W.version, params: session.params, seed: session.seed, theme: cfg.theme }); pushPrefs(); }
    try { const lw = frame.contentWindow; if (settings.sfxOn && lw && typeof lw.__mojAudioUnlock === 'function') lw.__mojAudioUnlock(); } catch (e) { /* none */ }
    if (pre.shown) { clearTimeout(veilHint); shownNow(); return; }
    if (pre.pc) { session.loads = true; clearTimeout(veilHint); if (MANA) MANA.progress(pre.pc, pre.step); }
  }
  const SCREENS = cfg.screens || null;
  let screensEl = null, onScreens = false, screensSrc = null, screensWant = 0;
  function screensPlay() {
    if (!SCREENS || !onScreens || !settings.sfxOn || stingerOn()) return;
    if (pre && !pre.used && !pre.shown) return;   // (the level opened ahead not yet ready: the music is its signal)
    const c = audioCtx();
    if (c) {
      if (screensSrc) return;
      const want = ++screensWant;
      bufOf(SCREENS).then((b) => {
        if (want !== screensWant || screensSrc || !onScreens || !settings.sfxOn || stingerOn()) return;
        if (!b) { screensEl = screensEl || Object.assign(new Audio(SCREENS), { loop: true, volume: 0.5 }); screensEl.play().catch(() => {}); return; }
        const g = c.createGain(); g.gain.value = 0.5; g.connect(c.destination);
        const n = c.createBufferSource(); n.buffer = b; n.loop = true; n.connect(g); n.start(); screensSrc = n;
      });
      return;
    }
    if (!screensEl) { screensEl = new Audio(SCREENS); screensEl.loop = true; screensEl.volume = 0.5; }
    if (screensEl.paused) screensEl.play().catch(() => {});
  }
  function screensStop() { screensWant++; if (screensSrc) { try { screensSrc.stop(); } catch (e) { /* none */ } screensSrc = null; } if (screensEl) screensEl.pause(); }
  if (SCREENS) { window.addEventListener('keydown', screensPlay); window.addEventListener('pointerdown', screensPlay); }
  function launch(lv, arrive, carry, stage, picked) {
    onScreens = false; screensStop();
    if (stingerEl) stingerEl.pause();
    if (stingerSrc) { try { stingerSrc.stop(); } catch (e) { /* none */ } stingerSrc = null; }
    cutLevelSound();   // (the level before's sound, cut: a new level, a new channel)
    if (STINGERS) { warmStinger(STINGERS.victory); warmStinger(STINGERS.defeat); }
    launches += 1;
    // (a megaworld: the map loaded is the current map; resumed, it is arrived at by the way it was last come in by)
    if (ATLAS) { const F = atlas(); if (!arrive && !carry && F.at === lv.ref && F.from) arrive = F.from; setAtlas({ at: lv.ref, from: arrive || '', ['been:' + lv.ref]: true }); persist(); }
    const params = carry || paramsFor(lv);
    if (W.save && progress[lv.ref]) params.__resume = progress[lv.ref];
    if (arrive) params.arrive = arrive;
    if (stage) params.__stage = stage;
    // (a turn's picks: the game's own words as __picks, and of a consumed slice the members picked and no others)
    if (picked) {
      if (Object.keys(picked.picks).length) params.__picks = picked.picks;
      // (the difficulty picked is the dial the level's foes read: the engine's tier, params.difficulty)
      if (typeof picked.picks.difficulty === 'string') params.difficulty = picked.picks.difficulty;
      if (picked.end) params.__end = picked.end;
      for (const sl in picked.slices) {
        const v = state[sl], key = v && v.roster ? 'roster' : 'items', out = {};
        if (!v || !v[key]) continue;
        picked.slices[sl].forEach((id) => { if (v[key][id] !== undefined) out[id] = clone(v[key][id]); });
        params[sl] = { [key]: out };
      }
    }
    // (a run: the level is told its place in it, for a HUD that says which map this is)
    if (run) params.__run = { at: run.at + 1, of: run.order.length, n: run.n };
    // (a level that rolls, played again: the same seed, so the same map; anything else, the next seed)
    const fresh = run ? run.n * 100 + run.at + 1 : PLAYTEST ? launches : runLog.length + 1, seed = lv.rolls && againSeed != null ? againSeed : fresh;
    againSeed = null; lastSeed = seed;
    session = { level: lv, params, seed, ended: false };
    lastParams = session.params; lastErrors = null;
    ctlRows = null;
    show('level');
    // the veil while it loads: mana-ui's loading screen when the game draws its screens with it
    // (in a run the place it is going is the map's number in the run: what was cleared, and what is next)
    // (a staged game's start screen is its loading screen: the figure held, the name gone to a corner, the place said)
    const place = run ? (run.at ? 'cleared ' + run.at + ' of ' + run.order.length + ' · ' : '') + 'map ' + (run.at + 1) + ' of ' + run.order.length : lv.title;
    if (STAGE && STAGE.loading(place)) { if (MANA) MANA.close(); /* the stage holds until the level is drawn, mana-ui's title put away */ }
    else if (MANA) MANA.loading(place);
    else { $('veilText').textContent = lv.title; veil.style.display = 'flex'; const bi = veil.querySelector('.bar i'); if (bi) { bi.style.animation = ''; bi.style.width = ''; } }
    // (come aboard: the trip over the veil)
    if (crossNext) { crossShow(crossNext.by, lv.title); crossNext = null; }
    clearTimeout(veilCap);
    // (a big map is baked before a byte of it arrives, for minutes: the veil holds, and says so, until the frame has loaded;
    // a level without the bridge still shows, a while after it has)
    clearTimeout(veilHint);
    veilHint = setTimeout(() => { $('veilText').textContent = lv.title + ' · being built for the first time: a big map can take a few minutes'; if (STAGE) STAGE.slow('being built for the first time: a big map can take a few minutes'); if (MANA) MANA.progress(null, 'opening the level: a big one takes a minute or two'); }, 8000);
    veilCap = setTimeout(() => { veil.style.display = 'none'; if (MANA) MANA.loaded(); if (STAGE) STAGE.loaded(); crossDone(); }, 600000);
    const src = WARDROBE ? inSkin(lv.src) : lv.src;
    if (pre && !pre.used && pre.src === src) { preUse(); return; }
    if (pre && !pre.used) { pre.used = true; clearTimeout(pre.cap); preTag(''); }   // (another level first: the one opened ahead let go)
    frame.src = src;
  }
  function shownNow() { clearTimeout(veilCap); veil.style.display = 'none'; if (MANA) MANA.loaded(); if (STAGE) STAGE.loaded(); crossDone(); if (session && !session.t0) session.t0 = performance.now(); turnReady(); signal('shown'); if (!paused) focusLevel(); }
  function post(msg) { try { if (frame.contentWindow) frame.contentWindow.postMessage(msg, '*'); } catch (e) { /* opaque frame */ } }
  const pushPrefs = () => {
    if (SCREENS) { if (settings.sfxOn) screensPlay(); else screensStop(); }
    post({ moj: W.audio, on: settings.sfxOn, volume: 1 });
    post({ moj: W.gamepad, on: true, deadZone: 0.15, lookScale: 18, invertY: false });
  };
  frame.addEventListener('load', () => { if (pre && !pre.used) return; pushPrefs(); });
  // (the level's veil lifted: the shell's own, mana-ui's loading screen, a staged game's stage)
  const lift = () => { veil.style.display = 'none'; if (MANA) MANA.loaded(); if (STAGE) STAGE.loaded(); };
  // (a level that says how its load goes, MSG_LOADING: its veil held while news comes, LOAD_QUIET after the last)
  const LOAD_QUIET = 45000;
  frame.addEventListener('load', () => { if (veil.style.display === 'none' && !(STAGE && STAGE.isLoading())) return; if (session && session.loads) return; clearTimeout(veilCap); clearTimeout(veilHint); $('veilText').textContent = session ? session.level.title : ''; veilCap = setTimeout(() => { veil.style.display = 'none'; if (MANA) MANA.loaded(); if (STAGE) STAGE.loaded(); }, 45000); });

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (d && pre && !pre.used && pre.src && e.source === frame.contentWindow) { preHeard(d); return; }
    if (!d || !session || e.source !== frame.contentWindow) return;
    if (d.moj === 'field:read') { e.source.postMessage({ moj: 'field:album', album: fieldAlbum }, '*'); return; }
    if (d.moj === 'field:save') { fieldAlbum = d.album; return; }
    if (d.moj === W.seats) { seatList = Array.isArray(d.seats) ? d.seats : []; if (paused) renderPause(); return; }
    if (d.moj === W.controls) { ctlRows = Array.isArray(d.rows) && d.rows.length ? d.rows : null; if (paused && !(MANA && screen === 'level')) renderPause(); return; }
    // the menu asked for from inside the level (Esc there, or the captured mouse let go by it): the pause opens
    if (d.moj === W.menu) { if (!paused && screen === 'level') setPaused(true); return; }
    // the level's first frame drawn: the veil lifts (a level from before game-shown lifts it a moment after it is ready)
    if (d.moj === W.shown) { shownNow(); return; }
    // the scene the flow staged here has ended (or the level had none, or it never started): the flow goes on, the page
    // kept when the cinematic hands its stage on to the level
    if (d.moj === W.sceneEnd) { if (turn && turn.s.phase === 'main' && turn.s.sub === 'start' && d.scene === turn.s.trigger.scene) { turnSceneEnd(); return; } const cs = FLOW.steps[at.step]; if (cs && (cs.kind === 'cinematic' || cs.kind === 'cutscene') && d.scene === cs.scene) go('next', { keepPage: !!cs.keep }); return; }
    // the level's own end card read (or put away): the flow goes on
    if (d.moj === W.cardDone) { if (waitCard) { const f = waitCard; waitCard = null; f(); } signal('card-done'); return; }
    if (W.save && d.moj === W.save && session && d.levelRef === session.level.ref && d.vars && typeof d.vars === 'object') { progress[d.levelRef] = d.vars; progress.__last = d.levelRef; keepProgress(); toast('Progress saved'); return; }
    // the level still loading: how far and what it is on; the veil held while news comes, and said
    if (W.loading && d.moj === W.loading) {
      if (veil.style.display === 'none' && !MANA && !(STAGE && STAGE.isLoading())) return;
      session.loads = true; clearTimeout(veilCap); clearTimeout(veilHint); veilCap = setTimeout(lift, LOAD_QUIET);
      const pc = typeof d.progress === 'number' ? Math.max(0, Math.min(100, d.progress)) : null, step = typeof d.step === 'string' ? d.step : '';
      if (MANA) MANA.progress(pc, step);
      else { $('veilText').textContent = session.level.title + (step ? ' · ' + step : ''); const bi = veil.querySelector('.bar i'); if (bi && pc !== null) { bi.style.animation = 'none'; bi.style.width = pc + '%'; } }
      return;
    }
    if (d.moj === W.ready) {
      // (a level that says how it loads lifts its veil at its first frame, MSG_SHOWN; one from before, a moment after ready)
      clearTimeout(veilCap); clearTimeout(veilHint); veilCap = setTimeout(session.loads ? lift : () => { veil.style.display = 'none'; if (MANA) MANA.loaded(); }, session.loads ? LOAD_QUIET : 1200);
      if (d.contractVersion !== W.version) { clearTimeout(veilCap); veil.style.display = 'none'; if (MANA) MANA.loaded(); toast('This level speaks a newer contract (v' + d.contractVersion + '); re-make the game.'); return; }
      post({ moj: W.init, contractVersion: W.version, params: session.params, seed: session.seed, theme: cfg.theme });
      pushPrefs();
      return;
    }
    // a door crossed (a building whose scene changes at its door): what the session gathered applies, and the level
    // the door opens into loads, entered by its own door
    if (W.door && d.moj === W.door && !session.ended) {
      const r = K.applyTransit(SCHEMA, state, session.level.contract, d.envelope || {});
      if (!r.ok) { lastErrors = r.errors; toast('The door could not be taken; nothing changed.'); return; }
      state = r.state;
      if ((d.envelope && d.envelope.events || []).length) runLog.push(d.envelope);
      persist();
      const to = (cfg.links[session.level.ref] || {})[d.door], lv = to && LEVELS.find((l) => l.ref === to.ref);
      if (!lv) { toast('That door leads nowhere.'); return; }
      if (!PLAYTEST && lv.gate && !K.evalGate(SCHEMA, state, lv.gate)) { toast(lv.title + ' is locked.'); return; }
      // (the store as the door left it, what the session gathered included: never what the session started with)
      const carry = paramsFor(lv);
      carry.__entry = { door: to.door, from: session.level.ref };
      if (!go('door', { doorTo: lv.ref, carry })) toast('That door leads nowhere.');
      return;
    }
    if (d.moj === W.outcome && !session.ended) {
      session.ended = true;
      // THE END: a game with a final level (M.final) is cleared by its first win alone
      const before = (cfg.front || M.final) && allCleared();
      const env = d.envelope || {};
      lastEnvelope = env;
      // (A GAME OVER, M.gameOver: a level lost is never kept; the store stays as it was last written, where the journey
      // was kept, and the game over continues from there)
      const over = M.gameOver === true && env.result === 'fail';
      const r = over ? { ok: true, state } : K.applyOutcome(SCHEMA, state, session.level.contract, env);
      if (over) { /* the defeat is not kept */ }
      else if (!r.ok) { lastErrors = r.errors; toast('The level sent an outcome the game could not apply; nothing changed.'); }
      else {
        state = r.state;
        // (a megaworld: leaving a map by a way is travel, never its completion)
        if (env.result === 'success' && progression && !(ATLAS && env.exit) && !state[progression].completed[session.level.ref]) {
          const pr = K.applyEvents(SCHEMA, state, [{ type: 'promote', slice: progression, ref: session.level.ref, result: 'success' }]);
          if (pr.ok) state = pr.state;
        }
        if (M.campaign && !PLAYTEST && env.result === 'success') {
          const row = campaignRow(session.level.ref);
          if (row && campaignState().open.includes(row.id)) {
            const clear = { type: 'promote', slice: progression, ref: __campaignProgress.keyOf(row.id), result: 'success' };
            const pr = K.applyEvents(SCHEMA, state, [clear]);
            if (pr.ok) state = pr.state;
          }
        }
        runLog.push(env);
        persist();
      }
      // the flow steps on the level's end: won, lost or left
      const event = env.result === 'success' ? 'won' : env.result === 'fail' ? 'lost' : 'left';
      // THE TURN: main is over; its end trigger (a video) plays before the flow goes on
      const endT = turnOutcome(event, r.ok), after = (fn) => { if (endT) playVideo(endT.video, endT.skip, fn); else fn(); };
      // a RUN: a clear goes on to its next level, else the run's end (how deep it went, kept)
      if (run) {
        if (env.result === 'success') run.at += 1;
        // (what the run adds up: its seconds of play, and what its maps kept that is counted high: coins)
        const secs = playedSecs();
        if (secs !== null) run.secs = (run.secs || 0) + secs;
        for (const k of (env.stats && Array.isArray(env.stats.kept) ? env.stats.kept : [])) if (k.best === 'high' && Number.isFinite(Number(k.value))) { run.kept = run.kept || {}; run.kept[k.label] = (run.kept[k.label] || 0) + Number(k.value); }
        const deep = num(DEEP_KEY);
        if (run.at > deep) keep(DEEP_KEY, run.at);
        lastOutcome = { lv: session.level, env, ok: r.ok, deep };
        if (env.result === 'success' && run.at < run.order.length) { if (MANA) MANA.moment('cleared ' + run.at + ' of ' + run.order.length, secs !== null ? secs.toFixed(1) + ' s' : ''); else toast('cleared ' + run.at + ' of ' + run.order.length); }
        const sess = session;
        setTimeout(() => after(() => { if (session === sess) go(event); }), 1400);
        return;
      }
      // the game first completed (the flow's `complete`): the end, not on through the level's exit
      const fin = (cfg.front || M.final) && !before && r.ok && env.result === 'success' && allCleared();
      // TRAVEL (a map game, the flow's $travel): a success through an open exit goes on to the level it leads to
      const travelTo = !(fin && M.final) && r.ok && env.result === 'success' && env.exit ? K.travel(SCHEMA, state, LEVELS, session.level.ref, env.exit) : null;
      // (a way taken aboard: its trip shown as the next map loads)
      const aboard = travelTo && (session.level.exits || []).find((x) => x.id === env.exit && x.crossing);
      crossNext = aboard ? { by: aboard.crossing.by } : null;
      lastOutcome = { lv: session.level, env, ok: r.ok, fin };
      const more = { complete: !!fin, travelTo, from: session.level.ref };
      const next = FK.stepFlow(FLOW, at.step, event, flowCtx(Object.assign({}, more, { level: at.level })));
      // straight on to a level (travel): at once
      if (next && FLOW.steps[next.step].kind === 'level') { after(() => enter(next, more)); return; }
      if (STINGERS && r.ok) playStinger(env.result === 'success' ? STINGERS.victory : env.result === 'fail' ? STINGERS.defeat : null);
      // on to a screen: once the level's own end card has been read (the level says so; a level from before game-card-done
      // is given the time it always had)
      const sess = session, onward = () => { if (session !== sess) return; after(() => { if (next) enter(next, more); else home(); }); };
      waitCard = onward;
      setTimeout(() => { if (waitCard === onward) { waitCard = null; onward(); } }, env.stats ? 2400 : 1600);
    }
  });

  // ---- pause ----
  // OWNED (docs/local-multiplayer-principles.md): the controller whose start opened the pause owns it; another's start
  // does nothing until it closes. With seats (the level's game-seats) the panel names the owner's seat in its colour.
  let paused = false, pauseBy = null, seatList = [], pausedAt = 0;
  // (the seconds a level was played: from its first frame shown to now, the time it stood paused taken out)
  function playedSecs() { return session && session.t0 ? Math.max(0, Math.round((performance.now() - session.t0 - (session.held || 0)) / 100) / 10) : null; }
  function setPaused(on, by) {
    // (a turn: the pause is an interrupt, legal in play only, never while a trigger plays)
    if (turn && session && turn.s.phase === 'main') { if (on && turn.s.sub !== 'play') return; const n = TK.stepTurn(turn.T, turn.s, on ? 'interrupt' : 'resume'); if (n) turn.s = n; }
    if (on !== paused && session) { if (on) pausedAt = performance.now(); else session.held = (session.held || 0) + (performance.now() - pausedAt); }
    paused = on;
    pauseBy = on ? by || null : null;
    // (a game whose screens are mana-ui's pauses on its pause menu; else the shell's own panel)
    pauseEl.style.display = on && !(MANA && screen === 'level') ? 'flex' : 'none';
    if (screen === 'level') post({ moj: W.pause, on });
    if (MANA && screen === 'level') { if (on) MANA.pause(); else MANA.unpause(); }
    else if (on) renderPause();
    // (the keys the pause's menu's while it is up, the level's again as it closes)
    if (screen === 'level') { if (on) { try { window.focus(); } catch (e) { /* none */ } } else focusLevel(); }
  }
  // THE LEVEL HAS THE KEYS while it plays: its frame given the focus as it is shown and as its pause closes, so the
  // player's keys reach it with no click first (a hero picked on the keys walked nowhere), and its own key presses are
  // the gesture that starts its sound in a host that delegates no autoplay
  function focusLevel() { try { frame.focus(); if (frame.contentWindow) frame.contentWindow.focus(); } catch (e) { /* none */ } }
  function renderPause(view) {
    pauseEl.textContent = '';
    const s = el('div', { cls: 'screen' });
    if (view === 'controls') {
      const dl = el('dl', { cls: 'keys' });
      const rows = ctlRows || [['W A S D / arrows', 'move'], ['mouse', 'look'], ['Space', 'jump']];
      for (const r of rows) { dl.appendChild(el('dt', { text: r[0] })); dl.appendChild(el('dd', { text: r[1] })); }
      s.appendChild(el('h2', { text: 'controls' }));
      s.appendChild(dl);
      s.appendChild(el('button', { text: 'back', on: () => renderPause() }));
    } else {
      const owner = pauseBy && seatList.find((x) => x.controller === pauseBy);
      const h = el('h2', { text: owner ? 'paused · ' + owner.label : 'paused' });
      if (owner) h.style.color = owner.color;
      s.appendChild(h);
      s.appendChild(el('button', { cls: 'primary', text: 'resume', on: () => setPaused(false) }));
      s.appendChild(el('button', { text: 'restart', on: () => { if (turn) relaunch(); else launch(session.level); } }));
      s.appendChild(el('button', { text: 'controls', on: () => renderPause('controls') }));
      s.appendChild(el('button', { text: 'sound: ' + (settings.sfxOn ? 'on' : 'off'), on: () => { settings.sfxOn = !settings.sfxOn; saveSettings(); pushPrefs(); renderPause(); } }));
      s.appendChild(el('button', { cls: 'link', text: 'quit to ' + homeWord(), on: () => { session = null; home(); } }));
    }
    pauseEl.appendChild(s);
  }
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  // THE LEVEL'S SOUND unlocked inside the player's own gesture: their keys and taps land on this page, not the level's
  // frame, and a host that delegates no autoplay (a claude.ai artifact's frame, a phone's browser) lets the level's
  // audio start only within one; the level's page is this page's own, so its unlock is called here (audio.js
  // __mojAudioUnlock). Sound off, or no level up, nothing; a level held behind the title is unlocked by Start (preUse)
  // (and the level given the keys inside that gesture, where a host refuses a focus given outside one: from then on its
  // own key presses, the gesture a level of another origin starts its own sound by, and its controls)
  const levelSound = () => { if (pre && !pre.used) return; if (screen === 'level' && !paused && document.activeElement !== frame) focusLevel(); if (!settings.sfxOn) return; try { const lw = frame.contentWindow; if (lw && typeof lw.__mojAudioUnlock === 'function') lw.__mojAudioUnlock(); } catch (e) { /* another origin's frame: its own presses unlock it */ } };
  for (const ev of ['keydown', 'pointerdown', 'touchend']) window.addEventListener(ev, levelSound, true);
  // Esc on the shell's own page (the level's frame not in focus) opens the pause over a level; with the pause up, Esc
  // is the menu's own back (mana-ui's, which resumes), or closes the shell's panel
  window.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || e.repeat || screen !== 'level') return; if (!paused) setPaused(true); else if (!MANA) setPaused(false); });
  // each pad's start on its own press edge: any pad opens the pause, only the one that opened it closes it
  const padPrev = {};
  (function padPoll() {
    requestAnimationFrame(padPoll);
    const cine = FLOW.steps[at.step] && (FLOW.steps[at.step].kind === 'cinematic' || FLOW.steps[at.step].kind === 'cutscene');   // a cinematic has no pause
    if (screen !== 'level' || cine || !navigator.getGamepads) { for (const k in padPrev) delete padPrev[k]; return; }
    const ps = window.__mojReadPads();
    for (const id in padPrev) {
      if (ps[Number(id.slice(4))]?.connected) continue;
      delete padPrev[id];
      if (pauseBy === id && !seatList.length) pauseBy = null;
    }
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (!p || !p.connected) continue;
      const id = 'pad:' + p.index, dn = cfg.pauseButtons.some((b) => p.buttons[b] && p.buttons[b].pressed);
      if (dn && !padPrev[id]) {
        if (!paused) setPaused(true, id);
        else if (!pauseBy || pauseBy === id) setPaused(false);
      }
      padPrev[id] = dn;
    }
  })();

  // ---- result ----
  // what a level's envelope gained, in words: each item's net change a slice (a sword taken and then worn is +1 in the
  // gear, nothing in the bag), the slice named when several are touched; the world's own memory (a chest's count, a
  // broken block: flags keyed <level>|… or broke:…) kept quietly
  function gainsOf(events) {
    const net = {}, order = [], out = [];
    for (const ev of events) {
      if (ev.type !== 'grant' && ev.type !== 'consume') continue;
      const k = ev.slice + '\u0001' + ev.item;
      if (!(k in net)) { net[k] = 0; order.push(k); }
      net[k] += (ev.type === 'grant' ? 1 : -1) * (ev.count === undefined ? 1 : ev.count);
    }
    const slices = {};
    for (const k of order) if (net[k]) slices[k.split('\u0001')[0]] = 1;
    const named = Object.keys(slices).length > 1;
    for (const k of order) {
      if (!net[k]) continue;
      const [sl, item] = k.split('\u0001');
      // (money read as money: dollars, '+$40,000')
      if (item === 'usd') { out.push((net[k] > 0 ? '+' : '−') + '$' + Math.abs(net[k]).toLocaleString('en-US')); continue; }
      out.push((net[k] > 0 ? '+' : '−') + Math.abs(net[k]) + ' ' + item + (named ? ' · ' + sl : ''));
    }
    for (const ev of events) {
      if (ev.type === 'grant' || ev.type === 'consume') continue;
      if (ev.type === 'setFlag' && typeof ev.key === 'string' && (ev.key.indexOf('|') >= 0 || ev.key.indexOf('broke:') === 0)) continue;
      const w = eventWords(ev);
      if (w) out.push(w);
    }
    return out;
  }
  function eventWords(ev) {
    const n = ev.count === undefined ? 1 : ev.count;
    if (ev.type === 'grant') return '+' + n + ' ' + ev.item;
    if (ev.type === 'consume') return '−' + n + ' ' + ev.item;
    if (ev.type === 'setStat') return ev.stat + (ev.delta !== undefined ? (ev.delta >= 0 ? ' +' : ' ') + ev.delta : ' ' + ev.value);
    if (ev.type === 'levelUp') return 'level up';
    if (ev.type === 'setFlag') return typeof ev.key === 'string' ? ev.key.replace(/[-_:]+/g, ' ') : 'flag set';
    if (ev.type === 'recruit') return ((ev.member && ev.member.name) || ev.id || 'someone') + ' joined';
    if (ev.type === 'dismiss') return (ev.id || 'someone') + ' left';
    return null;   // promote: the result already says it
  }
  function statsTable(stats) {
    const rows = stats.rows;
    const cols = [];
    for (const r of rows) for (const k in r) if (k !== 'id' && k !== 'name' && cols.indexOf(k) < 0) cols.push(k);
    const head = el('tr', null, [el('th', { text: '' })].concat(cols.map((k) => el('th', { text: k }))));
    const body = rows.map((r) => {
      const tr = el('tr', null, [el('td', { text: r.name || r.id })].concat(cols.map((k) => el('td', { text: r[k] === undefined ? '' : (typeof r[k] === 'number' && !Number.isInteger(r[k]) ? r[k].toFixed(2) : String(r[k])) }))));
      if (stats.pilot && r.id === stats.pilot) tr.className = 'me';
      return tr;
    });
    return el('table', null, [el('thead', null, [head]), el('tbody', null, body)]);
  }
  // the KEPT numbers (a level's game.keep, sent as stats.kept): each beside the best this save has seen, and a new best
  // remembered. A low best (a time) counts only a cleared run; a high one (a score) any run.
  function keptList(lv, env) {
    // (a value with names, a medal's, said by its name)
    const fmt = (k, v) => (Array.isArray(k.names) && Number.isInteger(v) && k.names[v] !== undefined ? k.names[v] : (Number.isInteger(v) ? String(v) : v.toFixed(1)) + (k.unit || ''));
    return el('ul', { cls: 'gains' }, env.stats.kept.map((k) => {
      const key = ROOT + ':best:' + lv.ref + ':' + k.label, v = Number(k.value);
      let prior = null;
      try { const s = storage.getItem(key); prior = s === null ? null : Number(s); } catch (e) { /* no memory */ }
      const counts = Number.isFinite(v) && (k.best === 'high' || env.result === 'success');
      const better = counts && (prior === null || (k.best === 'high' ? v > prior : v < prior));
      if (better) { try { storage.setItem(key, String(v)); } catch (e) { /* session only */ } }
      const tail = better ? (prior === null ? '' : ' · new best!') : prior !== null ? ' · best ' + fmt(k, prior) : '';
      return el('li', { text: k.label + ' ' + fmt(k, v) + tail });
    }));
  }
  function renderResult(lv, env, applied, done) {
    session = null;
    show('result');
    const res = env.result === 'success' ? 'cleared' : env.result === 'fail' ? 'failed' : 'left';
    const idx = LEVELS.indexOf(lv), next = MAP ? null : LEVELS[idx + 1];   // a map goes on by its exits, not by order
    const shut = MAP && env.result === 'success' && env.exit ? (lv.exits || []).find((x) => x.id === env.exit) : null;
    const gains = applied ? gainsOf(env.events || []) : [];
    const kids = [
      el('div', { cls: 'result-mark' + (env.result === 'success' ? '' : ' fail'), text: res }),
      el('h1', { text: lv.title }),
      mapSays(lv, env),
      gains.length ? el('ul', { cls: 'gains' }, gains.map((g) => el('li', { text: g }))) : null,
      applied ? null : el('div', { cls: 'muted', text: 'The level\'s outcome could not be applied, so nothing was saved from this run.' }),
      done && (M.final || M.campaign) ? el('div', { cls: 'badge', text: 'the game is complete' }) : null,
      shut && shut.gate ? el('div', { cls: 'muted', text: 'The way to ' + levelTitle(shut.to) + ' is shut: ' + needs(shut.gate) + '.' }) : null,
      env.stats && Array.isArray(env.stats.rows) && env.stats.rows.length ? statsTable(env.stats) : null,
      env.stats && Array.isArray(env.stats.kept) && env.stats.kept.length ? keptList(lv, env) : null,
      el('div', { cls: 'row' }, [
        env.result === 'success' && next && isOpen(next) && onOf('next') ? el('button', { cls: 'primary', text: 'next: ' + next.title, on: () => go('next') }) : null,
        onOf('again') ? el('button', { cls: env.result === 'success' && next ? '' : 'primary', text: env.result === 'success' ? 'play again' : 'try again', on: () => go('again') }) : null,
        onOf('home') ? el('button', { text: homeWord(), on: () => go('home') }) : null,
      ]),
    ];
    app.textContent = '';
    app.appendChild(el('div', { cls: 'screen center' }, kids));
  }

  // ---- the ramp (cfg.warm, export_game): once the screens have had their start, the first level's files fetched whole,
  // a few at a time, into the browser's cache; never when the browser asks to save data. A fetch, not a prefetch link:
  // every browser keeps a fetched file for the page that asks for it next ----
  if (pre) preOpen();
  else if (cfg.warm) setTimeout(() => {
    const c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
    const q = cfg.warm.slice(), one = () => { const u = q.shift(); if (!u) return; fetch(u).then((r) => r.arrayBuffer()).catch(() => {}).then(one); };
    for (let k = 0; k < 3; k++) one();
  }, 1500);

  // ---- the stage (front-stage-page.js), when the export baked one: behind every screen but a level ----
  const STAGE = cfg.stage && typeof __mojStage === 'function' ? __mojStage(cfg) : null;
  // ---- the front (play-front.js), when the game has one: it reads the shell through this, and only this ----
  const allCleared = () => M.campaign ? campaignState().complete : !!progression && (M.final ? cleared(M.final) : LEVELS.every((l) => cleared(l.ref)));
  const front = cfg.front && typeof __mojFront === 'function' ? __mojFront(cfg, {
    el, app, show, saveSettings, pushPrefs, continueTo, go, poke, has: onOf,
    playtest: PLAYTEST, title: M.title,
    progress: () => (ATLAS ? atlas().at || null : runLog.length ? runLog[runLog.length - 1].levelRef || null : null),
    ...(ATLAS ? { current: () => LEVELS.find((l) => l.ref === atlas().at) || null } : {}),
    settings: () => settings,
    reset: () => { resetStore(); persist(); },
  }) : null;

  // ---- the screens in mana-ui (play-shell-mana.js), when the game has a ui: the same flow, drawn by the game UI runtime ----
  // a result as data: its outcome, what it gained and kept, what next (the steps the flow has a way on from)
  function resultInfo() {
    const o = lastOutcome;
    if (!o) return null;
    const lv = o.lv, env = o.env, won = env.result === 'success', next = MAP ? null : LEVELS[LEVELS.indexOf(lv) + 1];
    const items = [];
    if (won && next && isOpen(next) && onOf('next')) items.push({ label: 'next: ' + next.title, then: { emit: 'next' } });
    if (onOf('again')) items.push({ label: won ? 'play again' : 'try again', then: { emit: 'again' } });
    if (onOf('home')) items.push({ label: homeWord(), then: { emit: 'home' } });
    const kept = env.stats && Array.isArray(env.stats.kept) ? env.stats.kept.map((k) => ({ label: k.label, value: Array.isArray(k.names) && Number.isInteger(k.value) && k.names[k.value] !== undefined ? k.names[k.value] : String(k.value) + (k.unit || '') })) : [];
    return { outcome: (won ? 'cleared' : env.result === 'fail' ? 'failed' : 'left') + ' · ' + lv.title, stats: (o.ok ? gainsOf(env.events || []) : []).map((g) => ({ label: g, value: '' })).concat(kept), rank: o.fin && (M.final || M.campaign) ? 'complete' : (env.stats && typeof env.stats.rank === 'string' ? env.stats.rank : ''), items };
  }
  // a run's end as data (the run is over once it is said)
  function runInfo() {
    if (!run || !lastOutcome) return null;
    const r = run, deep = lastOutcome.deep, won = r.at >= r.order.length, gains = lastOutcome.ok ? gainsOf(lastOutcome.env.events || []) : [];
    run = null; session = null;
    const items = [{ label: 'new run', then: { emit: 'again' } }, { label: 'title', then: { emit: 'home' } }].concat(onOf('credits') ? [{ label: 'credits', then: { emit: 'credits' } }] : []);
    const last = r.order[Math.min(r.at, r.order.length - 1)], env = lastOutcome.env;
    // (which map it ended on, the seconds it was played, what its maps kept that adds up)
    const more = [].concat(last && last.rolls && Number.isFinite(env.seed) ? [{ label: 'map', value: String(env.seed) }] : [], r.secs ? [{ label: 'time', value: r.secs.toFixed(1) + ' s' }] : [], Object.keys(r.kept || {}).map((k) => ({ label: k.toLowerCase(), value: String(r.kept[k]) })));
    return { outcome: won ? 'run complete' : 'run over', stats: [{ label: 'run ' + r.n, value: r.at + ' of ' + r.order.length }, { label: r.at > deep ? 'the deepest yet' : 'deepest', value: String(Math.max(deep, r.at)) }].concat(more, gains.map((g) => ({ label: g, value: '' }))), rank: won ? 'clear' : '', items };
  }
  const MANA = cfg.mana && typeof __mojMana === 'function' ? __mojMana(cfg, {
    go, onOf, show, app, continueTo, saveSettings, pushPrefs, title: M.title, front: cfg.front || null,
    ...(NAMING ? { naming: namingInfo, named } : {}),
    progress: () => (runLog.length ? runLog[runLog.length - 1].levelRef || null : null),
    settings: () => settings,
    reset: () => { resetStore(); persist(); },
    campaign: !!M.campaign,
    levels: M.campaign ? campaignMenu : () => LEVELS.map((lv) => ({ ref: lv.ref, title: lv.title, open: isOpen(lv), cleared: cleared(lv.ref), lock: isOpen(lv) ? null : lv.gate && !K.evalGate(SCHEMA, state, lv.gate) ? needs(lv.gate) : 'not found yet' })),
    result: resultInfo, run: runInfo,
    // a run's title: its rules in words, how deep the best went
    runTitle: () => { if (!RUN) return null; const deep = num(DEEP_KEY), runs = num(RUNS_KEY); return { rules: RUN.repeat ? RUN.length + ' maps, rolled anew each run. Fall, and it ends.' : RUN.length + ' of ' + LEVELS.length + ' levels, drawn anew each run. Fall, and it ends.', best: runs ? 'best ' + deep + ' of ' + RUN.length + ' · ' + runs + ' run' + (runs === 1 ? '' : 's') : '', runs }; },
    // the pause, as mana-ui's pause menu drives it
    turn: { pick: turnPick, confirm: () => turnStep({ pick: (turn.draft || []).slice() }), back: () => turnStep('back') },
    slot: { pick: slotPick, asking: () => !!slotFor, back: () => { slotFor = null; } },
    // (a level is the player's: in play, not paused, no trigger on; a bare HUD draws no button under a mouse)
    playing: () => screen === 'level' && pauseBtn.style.display === 'block' && !paused && !(cfg.bareHud && window.matchMedia && window.matchMedia(cfg.bareHud).matches),
    ...(WARDROBE ? { wardrobe: { rows: wardrobeRows, wear, worn: wornName } } : {}),
    pause: {
      open: () => setPaused(true),
      resume: () => setPaused(false), restart: relaunch, quit: () => { setPaused(false); session = null; home(); },
      sound: () => { settings.sfxOn = !settings.sfxOn; saveSettings(); pushPrefs(); }, homeWord,
      rows: () => ctlRows || [['W A S D / arrows', 'move'], ['mouse', 'look'], ['Space', 'jump']],
      owner: () => { const o = pauseBy && seatList.find((x) => x.controller === pauseBy); return o ? o.label : ''; },
      // where the run stands as it pauses: the level's name, which of how many, the seconds played
      where: () => { if (!session || !session.level) return null; const i = LEVELS.findIndex((l) => l.ref === session.level.ref); return { title: session.level.title || '', at: i + 1, of: LEVELS.length, secs: playedSecs() }; },
    },
  }) : null;

  // ---- the flow runner ----
  // what each special lands on, from what the shell knows (flow.js FLOW_SPECIALS), and the guard it keeps
  function flowCtx(more) {
    return Object.assign({
      resolve: (sp, c) => {
        const i = c.level ? LEVELS.findIndex((l) => l.ref === c.level) : -1;
        // (a game whose level keeps its own save: play is a NEW game, what was kept forgotten)
        if (sp === '$first') { if (W.save && progress.__last) { resetStore(); persist(); } return LEVELS[0] ? LEVELS[0].ref : null; }
        if (sp === '$again') { againTurn = true; againSeed = !run && c.level ? lastSeed : null; return c.level || null; }
        if (sp === '$next') { const nx = MAP || i < 0 ? null : LEVELS[i + 1]; return nx && isOpen(nx) ? nx.ref : null; }
        if (sp === '$continue') { const lv = continueTo(); return lv ? lv.ref : null; }
        if (sp === '$picked') return c.picked || null;
        if (sp === '$travel') return c.travelTo || null;
        if (sp === '$door') return c.doorTo || null;
        if (sp === '$run') return RUN ? newRun() : null;
        if (sp === '$run-next') return run && run.at < run.order.length ? run.order[run.at].ref : null;
        return null;
      },
      guard: (g, c, to) => (g === 'complete' ? !!c.complete : g === 'unseen' ? !seenSteps[to] : false),
    }, more || {});
  }
  // continue: the open level after the last one played, else the first open one not cleared
  function continueTo() {
    // (a megaworld: continue is the current map, where the player is)
    if (ATLAS) return LEVELS.find((l) => l.ref === atlas().at) || null;
    // (a level's own save: the last one saved, where the player was)
    if (W.save && progress.__last) return LEVELS.find((l) => l.ref === progress.__last) || null;
    const last = runLog.length ? runLog[runLog.length - 1].levelRef || null : null;
    if (!last) return null;
    const i = LEVELS.findIndex((l) => l.ref === last);
    const firstUncleared = LEVELS.find((l) => isOpen(l) && !cleared(l.ref)) || null;
    return LEVELS.slice(i + 1).find((l) => isOpen(l) && !cleared(l.ref)) || firstUncleared || LEVELS[i] || null;
  }
  // does the step the game is on take this event (a screen draws only the buttons its step leads somewhere from)
  function onOf(event) { const s = FLOW.steps[at.step]; return !!(s && ((s.on && s.on[event] !== undefined) || (!s.on && s.next !== undefined))); }
  // an event on the step the game is on: where it leads is entered (false: it leads nowhere)
  // THE SLOT ASKED (SLOTS, mana-ui's pick screen): the title's play or continue first asks which save, each slot said by
  // where its party stands; play in a slot begins it anew, continue in an empty one plays it from the start
  let slotChosen = false, slotFor = null;
  function slotSays(n) {
    const raw = storage.getItem(slotRoot(n)), p = raw ? K.parseSave(raw) : null;
    if (!p || !p.ok) return { empty: true, tag: 'empty' };
    const st = p.save.storeState, A = ATLAS && st[ATLAS.slice] ? st[ATLAS.slice].flags : null, lastRef = A && A.at ? A.at : (p.save.runLog.length ? p.save.runLog[p.save.runLog.length - 1].levelRef : null);
    const lv = LEVELS.find((l) => l.ref === lastRef), maps = A ? Object.keys(A).filter((k) => k.indexOf('been:') === 0).length : 0;
    return { empty: false, tag: (lv ? lv.title : 'begun') + (maps ? ' · ' + maps + ' places' : '') };
  }
  function slotAsk(event, more) {
    slotFor = { event, more };
    const rows = [];
    for (let n = 1; n <= SLOTS; n++) { const d = slotSays(n); rows.push({ id: String(n), name: 'Slot ' + n, tag: d.tag, about: '', stats: [], mark: n === slot ? 'picked' : '', then: { emit: 'slot:pick', id: String(n) } }); }
    MANA.pick({ title: M.title, ask: event === 'continue' ? 'Continue which journey?' : 'Begin in which slot?', hint: event === 'play' ? 'a journey kept there is begun anew' : '', step: 1, steps: 0, chosen: [], faces: false, halves: false, many: false, short: false, shortWhy: '', why: '', popup: '', popupHint: '', under: [], rows }, true);
  }
  function slotPick(id) {
    const n = Number(id), f = slotFor;
    if (!f || !(n >= 1 && n <= SLOTS)) return;
    slotFor = null; slotChosen = true;
    const empty = slotSays(n).empty;
    loadSlot(n);
    if (f.event === 'play') { resetStore(); persist(); }
    go(f.event === 'continue' && empty ? 'play' : f.event, f.more);
  }
  function go(event, more) {
    if (SLOTS && MANA && !slotChosen && !slotFor && (event === 'play' || event === 'continue') && FLOW.steps[at.step] && FLOW.steps[at.step].screen === 'title') { slotAsk(event, more); return true; }
    const m = more || {}, next = FK.stepFlow(FLOW, at.step, event, flowCtx(Object.assign({}, m, { level: at.level })));
    if (!next) return false;
    enter(next, m);
    return true;
  }
  // an event a hold waits for (the level's first frame, its card read)
  function signal(name) { if (holdUntil && holdUntil === name) { holdUntil = null; go('next'); } }
  // the player is here: a screen left alone goes on by its idle
  function poke() { if (idleAfter) { clearTimeout(idleTimer); idleTimer = setTimeout(() => go('idle'), idleAfter * 1000); } }
  window.addEventListener('keydown', poke);
  window.addEventListener('pointerdown', poke);
  // a step entered: a level plays, a screen is drawn, a hold waits, a cinematic plays on its stage, a cutscene plays
  // its video or its scene (or, empty, is passed)
  function enter(next, more) {
    const m = more || {}, s = FLOW.steps[next.step], was = at, again = againTurn;
    againTurn = false;
    if (CINE) next = CINE.arrive(next, s, at);
    at = next;
    clearTimeout(holdTimer); clearTimeout(idleTimer); holdUntil = null; idleAfter = 0;
    if (SCREENS) { onScreens = s.kind !== 'level'; if (onScreens) screensPlay(); }
    if (s.kind === 'level') {
      const lv = LEVELS.find((l) => l.ref === next.level);
      if (!lv) { toast('No level ' + next.level + '.'); return; }
      if (M.campaign && !isOpen(lv)) { toast('That campaign stage is locked.'); home(); return; }
      // a cinematic kept its stage: the level it played on goes on, the same page, the player's now
      if (m.keepPage && session && session.level.ref === lv.ref) { pauseBtn.style.display = 'block'; return; }
      // travel says where it came from, and arrives at that end of the level; a door carries what it brought
      if (m.travelTo === lv.ref && m.from) toast(levelTitle(m.from) + ' → ' + lv.title);
      const arrive = m.travelTo === lv.ref ? m.from : null, carry = m.doorTo === lv.ref ? m.carry : null, T = TK && TURNS[next.step];
      // A TURN (turn.js): its picks first (untap), unless it is played again, which keeps them; then the load
      if (T) {
        const keep = again && turn && turn.lv === lv;
        // (a pick kept for the game, made in an earlier turn of this save, is held and not asked again)
        turn = { T, lv, from: was, arrive, carry, draft: null, s: TK.beginTurn(T, { level: lv.ref, picks: keep ? turn.s.picks : undefined, again: keep, held: seenSteps.$picks }) };
        if (turn.s.phase === 'untap' && MANA) { session = null; drawPick(); } else launchTurn();
        return;
      }
      turn = null;
      launch(lv, arrive, carry);
      return;
    }
    if (s.kind === 'screen') { drawScreen(s.screen); if (s.idle) { idleAfter = s.idle.after; poke(); } return; }
    if (s.kind === 'hold') { if (s.for) holdTimer = setTimeout(() => { if (at === next) go('next'); }, s.for * 1000); else holdUntil = s.until; return; }
    // a cinematic: seen from now on (an opening plays on a first boot)
    seenSteps[next.step] = 1;
    try { storage.setItem(SEEN_KEY, JSON.stringify(seenSteps)); } catch (e) { /* session only */ }
    // a cutscene played as a video (play-cine.js): over the game, on no level's page
    if (CINE && CINE.play(next, s)) return;
    // A CUTSCENE with no directed scene: its video over the shell, left as it ends, fails or is skipped (a key or a
    // tap, once it has been up a moment); with no video either the slot is empty, and it is passed at once
    if (s.kind === 'cutscene' && !s.scene) {
      if (!s.video) { holdTimer = setTimeout(() => { if (at === next) go('next'); }, 0); return; }
      session = null; pauseBtn.style.display = 'none';
      playVideo(s.video, s.skip !== false, () => { if (at === next) go('next'); });
      return;
    }
    // played on its stage, the level's page, with no pause button (Esc and a held key are the scene's skip);
    // the level says when it ends. A level that never answers (a page from before stages) is given two minutes
    const stage = LEVELS.find((l) => l.ref === s.stage);
    if (!stage) { holdTimer = setTimeout(() => { if (at === next) go('next'); }, 0); return; }
    launch(stage, null, null, { scene: s.scene, ...(s.skip === false ? { skip: false } : {}) });
    pauseBtn.style.display = 'none';
    holdTimer = setTimeout(() => { if (at === next) go('next', { keepPage: !!s.keep }); }, 120000);
  }
  // a video over the shell, left as it ends, fails or is skipped (a key or a tap, once it has been up a moment: the
  // key or the tap that started the game is not a skip)
  function playVideo(src, canSkip, done) {
    const box = el('div', {}), v = document.createElement('video');
    box.style.cssText = 'position:fixed;inset:0;z-index:60;background:#000;display:flex;align-items:center;justify-content:center';
    v.src = src; v.autoplay = true; v.playsInline = true; v.style.cssText = 'max-width:100%;max-height:100%';
    let over = false, up = false;
    const end = () => { if (over) return; over = true; window.removeEventListener('keydown', skip); box.removeEventListener('pointerdown', skip); box.remove(); done(); };
    setTimeout(() => { up = true; }, 600);
    const skip = () => { if (canSkip && up) end(); };
    v.addEventListener('ended', end); v.addEventListener('error', end);
    window.addEventListener('keydown', skip); box.addEventListener('pointerdown', skip);
    box.appendChild(v); document.body.appendChild(box);
    const p = v.play(); if (p && p.catch) p.catch(() => { /* autoplay held: a tap skips, or it waits to be played */ });
  }

  // ---- the turn (turn.js): one level session in phases; the kernel steps it, the shell does what each phase is ----
  // what can be picked now, as the pick screen shows it: the game's own options (a name, what each means), or the
  // members of the slice as the store holds it (a party member's tags, level and figures, each figure against the
  // most anyone in the roster has; a carried thing's count)
  function turnRows(p) {
    if (p.from.options) return p.from.options.map((o) => Object.assign({ id: o.id, name: o.name, about: o.about || '' }, o.gun ? { gun: o.gun } : {}, o.art ? { art: o.art } : {}));
    const sl = state[p.from.slice] || {};
    if (sl.roster) {
      const most = {};
      for (const id in sl.roster) for (const k in sl.roster[id].stats || {}) most[k] = Math.max(most[k] || 1, Number(sl.roster[id].stats[k]) || 0);
      return Object.keys(sl.roster).map((id) => { const m = sl.roster[id]; return { id, name: m.name || id, tag: (m.tags || []).concat(['Lv ' + m.level]).join(' · '), stats: Object.keys(m.stats || {}).map((k) => ({ label: k, value: Number(m.stats[k]) || 0, max: most[k] })) }; });
    }
    return Object.keys(sl.items || {}).map((id) => ({ id, name: id, tag: '× ' + sl.items[id] }));
  }
  const turnCtx = () => ({ rows: turnRows, seen: () => !!seenSteps[at.step + ':start'] });
  // untap: the pick being asked, drawn by mana-ui (a pick of several is a draft here until it is confirmed)
  function drawPick() {
    const T = turn.T, s = turn.s, p = T.picks[s.at], many = p.max > 1, draft = turn.draft || (turn.draft = []);
    const short = draft.length < p.min, rows = turnRows(p), arts = !!p.from.options && rows.length > 0 && rows.every((r) => r.art);
    // A POPUP (a pick's `as: 'popup'`): asked in a modal over the pick before it, that pick drawn behind as it was with
    // its choice marked; the pick and its popup are one screen, so going between them draws no transition
    const under = p.as === 'popup' && s.at > 0 && s.picks[T.picks[s.at - 1].id] !== undefined ? T.picks[s.at - 1] : null;
    const was = turn.shownUnder, fresh = turn.shown !== s.at && !(under && turn.shown === s.at - 1) && !(was && turn.shown === s.at + 1);
    turn.shown = s.at; turn.shownUnder = !!under;
    // (what was chosen before this pick, by the names the rows had; a popup's pick is in sight behind it)
    const chosen = T.picks.slice(0, under ? s.at - 1 : s.at).filter((q) => s.picks[q.id] !== undefined).map((q) => { const rs = turnRows(q), v = [].concat(s.picks[q.id]); return { label: q.id, value: v.map((id) => (rs.find((r) => r.id === id) || { name: id }).name).join(', ') }; });
    const view = { title: turn.lv.title, ask: p.ask || p.id, hint: p.hint || (many ? 'up to ' + p.max : ''), step: s.at + 1, steps: T.picks.length > 1 ? T.picks.length : 0, chosen,
      // (a roster's faces, or options that each have a picture: side by side, as many columns as there are, to four)
      // (two options with pictures and one to take, a hero and a co-star: the screen halved between them, each side its
      // picture whole, chosen by its side)
      faces: arts || (!p.from.options && !!(state[p.from.slice] || {}).roster), halves: arts && rows.length === 2 && !many, columns: arts ? Math.min(4, rows.length) : 3, many, short, shortWhy: short ? 'pick at least ' + p.min : '', why: s.why || '',
      popup: '', popupHint: '', under: [],
      rows: rows.map((r) => Object.assign({ tag: '', about: '', stats: [], mark: draft.indexOf(r.id) >= 0 ? 'picked' : '', then: { emit: 'turn:pick', id: r.id } }, r)) };
    if (under) {
      const urs = turnRows(under), got = [].concat(s.picks[under.id]);
      Object.assign(view, { ask: under.ask || under.id, hint: under.hint || '', popup: p.ask || p.id, popupHint: p.hint || '', halves: false, faces: false,
        under: urs.map((r) => Object.assign({ tag: '', about: '', art: '' }, r, { mark: got.indexOf(r.id) >= 0 ? 'picked' : '' })) });
    }
    // (a popup opened puts the cursor on its first row; closed by its back, on the row the pick under it had taken)
    const had = !under && was ? rows.findIndex((r) => r.id === (turn.had || {})[p.id]) : -1;
    MANA.pick(view, fresh, !fresh && (under || was) ? Math.max(0, had) : -1);
  }
  function turnPick(id) {
    const p = turn.T.picks[turn.s.at];
    (turn.had || (turn.had = {}))[p.id] = id;
    if (p.max === 1) return turnStep({ pick: id });
    const d = turn.draft || (turn.draft = []), i = d.indexOf(id);
    if (i >= 0) d.splice(i, 1); else if (d.length < p.max) d.push(id);
    drawPick();
  }
  // an event of untap: the next pick, the load, or out of the turn the way it was come into
  function turnStep(e) {
    if (!turn || turn.s.phase !== 'untap') return;
    const n = TK.stepTurn(turn.T, turn.s, e, turnCtx());
    if (!n) return;
    if (n.phase !== 'untap' || n.at !== turn.s.at) turn.draft = null;
    turn.s = n;
    if (n.phase === 'untap') drawPick();
    else if (n.phase === 'upkeep') launchTurn();
    // (out the way it was come into, when that was a screen; a turn come into from a cutscene or a level goes home)
    else { const from = turn.from; turn = null; if (from && from.step && FLOW.steps[from.step] && FLOW.steps[from.step].kind === 'screen' && from.step !== FK.homeOf(FLOW)) enter(from); else home(); }
  }
  // upkeep: the level loaded with what was picked; a start trigger that is a scene is staged on its page (__stage)
  function launchTurn() {
    const T = turn.T, me = turn, peek = TK.stepTurn(T, turn.s, 'ready', turnCtx());
    // (the choices that last the game are the save's from now on, beside what it has seen, forgotten with it)
    const kept = TK.keptPicks(T, turn.s);
    if (Object.keys(kept).length) { seenSteps.$picks = Object.assign({}, seenSteps.$picks, kept); try { storage.setItem(SEEN_KEY, JSON.stringify(seenSteps)); } catch (e) { /* session only */ } }
    const t = peek && peek.sub === 'start' ? peek.trigger : null, stage = t && t.scene ? { scene: t.scene, ...(t.skip ? {} : { skip: false }) } : null;
    // (an END trigger that is a scene is the level's to play: named to it as it loads (__end), played on its page once
    // its outcome is known and before it says so, so the store's write and the results come after it)
    const endT = T.end && T.end.scene ? { scene: T.end.scene, when: T.end.when, ...(T.end.skip ? {} : { skip: false }) } : null;
    launch(turn.lv, turn.arrive, turn.carry, stage, Object.assign(TK.turnParams(T, turn.s), endT ? { end: endT } : {}));
    // (a level that never says its scene ended, a page from before stages, is given two minutes)
    if (stage) { pauseBtn.style.display = 'none'; setTimeout(() => { if (turn === me) turnSceneEnd(); }, 120000); }
  }
  // the level's first frame: main begins, its start trigger first when it has one this save has not seen
  function turnReady() {
    if (!turn || !session || turn.s.phase !== 'upkeep') return;
    turn.s = TK.stepTurn(turn.T, turn.s, 'ready', turnCtx());
    if (turn.s.sub !== 'start') return;
    seenSteps[at.step + ':start'] = 1;
    try { storage.setItem(SEEN_KEY, JSON.stringify(seenSteps)); } catch (e) { /* session only */ }
    const t = turn.s.trigger;
    // (a video plays over the held level)
    if (t.video) { pauseBtn.style.display = 'none'; post({ moj: W.pause, on: true }); playVideo(t.video, t.skip, () => { post({ moj: W.pause, on: false }); turnSceneEnd(); }); }
  }
  // a trigger over: play is the player's
  function turnSceneEnd() {
    if (!turn || turn.s.phase !== 'main' || turn.s.sub !== 'start') return;
    turn.s = TK.stepTurn(turn.T, turn.s, 'scene-end');
    pauseBtn.style.display = 'block';
  }
  // the level's outcome: main ends (its end trigger named, when it is a video), cleanup is the store's write
  function turnOutcome(event, ok) {
    if (!turn || turn.s.phase !== 'main') return null;
    let n = TK.stepTurn(turn.T, turn.s.paused ? TK.stepTurn(turn.T, turn.s, 'resume') : turn.s, { outcome: event }), t = null;
    if (!n) return null;
    if (n.sub === 'end') { t = n.trigger; n = TK.stepTurn(turn.T, n, 'scene-end'); }
    turn.s = TK.stepTurn(turn.T, n, { applied: ok });
    return t && t.video ? t : null;
  }
  // the level again from the pause: a turn keeps its picks
  function relaunch() {
    const n = turn && session && turn.lv === session.level && turn.s.phase === 'main' ? TK.stepTurn(turn.T, turn.s, 'restart') : null;
    setPaused(false);
    if (n) { turn.s = n; launchTurn(); } else if (session) launch(session.level);
  }

  function drawScreen(name) {
    session = null;
    if (STAGE) document.body.dataset.screen = name;
    if (MANA && MANA.draw(name)) return;
    if (name === 'attract') return front ? front.attract() : renderPress();
    if (name === 'title') return front ? front.title() : RUN ? renderRunTitle() : renderTitle();
    if (name === 'levels') return renderLevels();
    if (name === 'options') return front ? front.options() : renderOptions();
    if (name === 'credits') return front && cfg.front.credits ? front.roll() : renderCredits();
    if (name === 'end') { if (!(front && front.end())) renderEnd(); return; }
    if (name === 'result') return lastOutcome ? renderResult(lastOutcome.lv, lastOutcome.env, lastOutcome.ok, lastOutcome.fin) : home();
    if (name === 'run-result') return renderRunResult();
    if (name === 'gameover') return renderGameOver();
    // (a name asked is mana-ui's to draw: a game that asks one always has it, play-shell-mana.js)
    if (name === 'name') return go('done');
  }
  // THE GAME OVER (M.gameOver): the journey went no further; continue from where it was last kept, or the title
  function renderGameOver() {
    plain([el('div', { cls: 'result-mark fail', text: 'game over' }), el('h1', { text: M.title }), el('div', { cls: 'muted', text: GAME_OVER_SAYS }),
      el('div', { cls: 'row' }, [el('button', { cls: 'primary', text: 'continue', on: () => go('continue') }), el('button', { text: 'title', on: () => go('home') })])]);
  }
  // the screens a flow may name that a game without a front has none of: plain, and each its one way on
  const plain = (kids) => { show('title'); app.textContent = ''; app.appendChild(el('div', { cls: 'screen center' }, kids)); };
  const GAME_OVER_SAYS = 'Your journey went no further. Continue from where it was last kept.';
  function renderPress() { plain([el('h1', { text: M.title }), el('button', { cls: 'primary big', text: 'press start', on: () => go('press') })]); }
  function renderOptions() {
    plain([el('h2', { text: 'options' }), el('button', { text: 'sound: ' + (settings.sfxOn ? 'on' : 'off'), on: () => { settings.sfxOn = !settings.sfxOn; saveSettings(); pushPrefs(); renderOptions(); } }), el('button', { cls: 'primary', text: 'back', on: () => go('back') })]);
  }
  function renderCredits() { plain([el('h1', { text: M.title }), el('div', { cls: 'muted', text: 'made with mojulo · github.com/zombico/mojulo' }), el('button', { cls: 'primary', text: 'done', on: () => go('done') })]); }
  function renderEnd() { plain([el('div', { cls: 'result-mark', text: 'game complete' }), el('h1', { text: M.title }), el('button', { cls: 'primary', text: 'done', on: () => go('done') })]); }

  // ---- go: the flow's start, or a playtest's level straight away ----
  const start = cfg.startLevel ? LEVELS.find((l) => l.ref === cfg.startLevel) : null;
  if (start) { const st = FK.levelStep(FLOW, start.ref); if (st) enter(st); else launch(start); }
  else enter(FK.startOf(FLOW, flowCtx({ level: null })));
}
