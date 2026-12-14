/**
 * play-shell-mana — the play shell's screens drawn by mana-ui (control/lib/mana-ui/), the game UI runtime: opt in by a
 * game's `ui` ({ theme, languages?, language?, immersive? }: immersive, the screens draw no box, immersive-ui.js; the look resolved, a preset or a theme object; design_game writes it
 * from a gameworld's `ui` through playscape/ui/interface-look.js). The flow runner (play-shell.js) still says what plays
 * when; this draws its screen steps, and the loading screen over a level's frame. A game without `ui` carries none of
 * this: no kernel, no sheet, no theme, no host.
 *
 *   readShellUi(ui, where?)      → errors[] (teaching): the theme mana-ui reads, the game's languages
 *   shellManaSpec(ui, { picks, gameOver, naming, slides }) → (slides: a story slideshow's `story` screen) (naming: the game's, a `name` screen on mana-ui's keyboard) (picks: the game's turns ask for picks, turn.js: a `pick` screen too) the spec: the screens (attract, title, levels, options, credits, end, result,
 *                                  pause, controls, loading) and a HUD of passing moments as idioms over the shell's UI state (`ui.*` bindings), each pick an effect
 *                                  { emit: <the flow's event> }; the defs only of the idioms it uses
 *   shellManaCss(ui, { slides? }) → the sheet and the theme, scoped to the mana root (slides: the story screen's ground
 *                                  left clear, the slide's picture under it)
 *   shellManaScript()            → the page's code: the kernel, the controls host, and `__mojMana`
 *   shellManaConfig(ui, opts)    → cfg.mana: { spec, glyphs, controls: { keys, pad } }
 *   playShellManaRuntime(cfg, api) → (inlined) { draw(name), close(), loading(place), loaded(), pause(), unpause(),
 *                                  moment(text, sub?) }: the shell's api is
 *                                  { go, onOf, show, app, title, front, levels(), result(), run(), settings(),
 *                                  saveSettings, pushPrefs, reset, continueTo, runTitle(), pause: { resume, restart, where (the level, which of how many, the seconds played),
 *                                  quit, sound, rows(), owner(), homeWord(), open }, playing() }
 */
import { dispatchMenu } from './dispatch-ui.js';
import { ARTWORK_CSS, readArtwork, withArtwork, manaUi, manaUiSource, withIdioms, manaCss, lettersCss, themeCss, readTheme, titleLetters } from '../../mana-ui/index.js';
import { uiSoundAudio, UI_SOUND_SET_IDS } from '../beats/ui-sounds.js';
import { immersiveCss } from './immersive-ui.js';
import { manaControls, manaGlyphs, manaHostSource, padLayoutSource } from '../controls/mana-controls.js';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const PICK = 'pick-screen';
const USED = ['attract-screen', 'title-screen', 'mode-select', 'options-screen', 'results-screen', 'loading-screen', 'pause-menu'];
const B = (p) => ({ bind: `ui.${p}` });

/** A game's `ui` as the shell takes it: every fault said. */
export function readShellUi(ui, where = 'ui') {
  if (!isObj(ui)) return [`${where} is { theme, languages?, language? }: the look the game's screens are drawn in by mana-ui`];
  const errors = ui.art === undefined ? [] : readArtwork(ui.art, where + '.art');
  if (ui.menu !== undefined && ui.menu !== 'dispatch') errors.push(where + '.menu must be dispatch');
  for (const k of Object.keys(ui)) if (!['theme', 'languages', 'language', 'immersive', 'sounds', 'art', 'menu'].includes(k)) errors.push(`${where}.${k}: not part of a game's ui (theme, languages, language, immersive, sounds, art, menu)`);
  if (ui.sounds !== undefined && !(isObj(ui.sounds) && UI_SOUND_SET_IDS.includes(ui.sounds.set))) errors.push(`${where}.sounds: { set } a UI sound set its menus play (${UI_SOUND_SET_IDS.join(', ')})`);
  if (ui.immersive !== undefined && typeof ui.immersive !== 'boolean') errors.push(`${where}.immersive: true where the screens draw no box (a stylish action game's, immersive-ui.js)`);
  try { readTheme(ui.theme === undefined ? 'greybox' : ui.theme); } catch (e) { errors.push(`${where}.theme: ${e.message}`); }
  if (ui.languages !== undefined || ui.language !== undefined) {
    try { manaUi.readSpec({ screens: {}, languages: ui.languages, language: ui.language }); } catch (e) { errors.push(`${where}: ${e.message}`); }
  }
  return errors;
}

/** The shell's screens as mana-ui draws them. */
export function shellManaSpec(ui = {}, { uiArt = null, picks = false, staged = false, gameOver = false, naming = null, slides = false, wardrobe = false } = {}) {
  const button = (word, emit) => ({ use: 'button', props: { label: { word } }, on: { accept: { emit } } });
  // the name enters letter by letter in its look's way (theme.js titleLetters; a look that says still: at once); on a
  // staged start screen the stage draws the name, and the menu is words with no window behind (front-stage-page.js)
  const L = staged ? 'none' : titleLetters(ui.theme === undefined ? 'greybox' : ui.theme), letters = L === 'none' ? {} : { letters: L };
  const screens = {
    attract: { use: 'attract-screen', props: { title: B('title'), prompt: B('press'), then: { emit: 'press' }, ...letters } },
    title: { use: 'title-screen', props: { title: B('title'), subtitle: B('tagline'), items: B('menu'), version: B('version'), ...letters, ...(staged ? { bare: true } : {}) } },
    levels: { use: 'mode-select', props: { title: B('levelsTitle'), modes: B('levels') } },
    options: { use: 'options-screen', props: { title: B('optionsTitle'), sections: [{ label: 'Audio', fields: [{ kind: 'toggle', label: 'Sound', var: 'ui.settings.sound' }] }] } },
    // the roll: each role and its names, the thanks, the line that says what made it; done goes on
    credits: { use: 'screen', props: { title: B('title'), place: 'center' }, children: [{ use: 'window', children: [{ use: 'stack', children: [
      { use: 'each', props: { rows: B('credits'), row: { use: 'stack', props: { gap: 'tight' }, children: [{ use: 'text', props: { value: { item: 'role' }, role: 'label' } }, { use: 'text', props: { value: { item: 'names' } } }] } } },
      button('done', 'done'),
    ] }] }] },
    // the game complete: its words, its title, on
    end: { use: 'screen', props: { place: 'center' }, children: [{ use: 'stack', props: { align: 'center', gap: 'loose' }, children: [
      { use: 'text', props: { value: B('endMark'), role: 'heading' } },
      { use: 'text', props: { value: B('endText'), role: 'display' } },
      { use: 'text', props: { value: B('title'), role: 'caption' } },
      button('continue', 'done'),
    ] }] },
    result: { use: 'results-screen', props: { outcome: B('result.outcome'), stats: B('result.stats'), rank: B('result.rank'), items: B('result.items'), bare: B('result.bare') } },
    // the pause over a held level: resume, restart, the controls, the sound, the way out (back resumes); where you are
    // under its name, and what the run stands at beside it (the level, which of how many, the time played)
    pause: { use: 'pause-menu', props: { title: B('pause.title'), sub: B('pause.sub'), items: B('pause.items'), aside: B('pause.aside') } },
    // the hero's wardrobe, from the level list between levels (a game's wardrobe, gameworld/hero-wardrobe.js): each
    // outfit, the worn one said, a locked one with what it needs; back to the levels
    ...(wardrobe ? { wardrobe: { use: 'pause-menu', props: { title: B('wardrobe.title'), sub: B('wardrobe.worn'), items: B('wardrobe.items') } } } : {}),
    // what the level's controls are, as the level says them (its live bindings): each key a cap beside what it does, read,
    // and back
    controls: { use: 'screen', props: { title: B('pause.controlsTitle'), layer: 'modal', place: 'left' }, children: [{ use: 'window', props: { variant: 'ghost' }, children: [{ use: 'stack', children: [
      { use: 'each', props: { rows: B('pause.rows'), row: { use: 'stack', props: { dir: 'row', align: 'center', gap: 'normal' }, children: [{ use: 'badge', props: { value: { item: 'keys' }, variant: 'strong' } }, { use: 'text', props: { value: { item: 'does' } } }] } } },
      { use: 'button', props: { label: { word: 'back' } }, on: { accept: { back: true } } },
    ] }] }] },
    // over a level's frame while it loads: no number to claim, ready on its first frame, gone by itself (a quick load never shows)
    loading: { use: 'loading-screen', props: { place: B('load.place'), progress: B('load.progress'), step: B('load.step'), ready: B('load.ready'), auto: true, then: { emit: 'loaded' } } },
  };
  // UNTAP (turn.js): one pick of a level's turn, the pick-screen idiom over what the shell says of it (the store's
  // rows, what was chosen before, why the game sent the player back); back unwinds one pick, the stack closing
  // THE GAME OVER (a game's gameOver, game-manifest.js): the words, the title under them, continue or the title
  if (gameOver) screens.gameover = { use: 'screen', props: { place: 'center' }, children: [{ use: 'stack', props: { align: 'center', gap: 'loose' }, children: [
    { use: 'text', props: { value: B('overMark'), role: 'display' } },
    { use: 'text', props: { value: B('overText') } },
    { use: 'text', props: { value: B('title'), role: 'caption' } },
    button('continue', 'continue'),
    button('quitToTitle', 'home'),
  ] }] };
  // A NAME ASKED (game-manifest.js naming): mana-ui's keyboard (a pad types from its grid, a keyboard straight in), the
  // name the store holds as its draft; done keeps it (the shell's rename) and goes on, cancel and back leave it unnamed
  if (naming) screens.name = { use: 'screen', props: { title: B('name.label'), place: 'center' }, children: [{ use: 'window', children: [
    { use: 'textentry', props: { value: B('name.value'), max: Math.min(24, naming.max || 12), min: Math.max(1, naming.min || 1), charset: 'name' }, on: { done: { emit: 'name:done', name: { input: true } }, cancel: { emit: 'name:back' } } },
  ] }] };
  // A STORY SLIDESHOW (flow.js `slides`, play-cine.js plays it): a slide's words in the lower third, over its picture
  // (drawn under the screen by the player), which slide of how many under them; no window behind, no legend (any key or
  // a tap goes on, play-cine.js); a game whose flow has none has no such screen
  if (slides) screens.story = { use: 'screen', props: { layer: 'overlay', place: 'bottom', legend: 'none' }, children: [{ use: 'window', children: [{ use: 'stack', children: [
    { use: 'text', props: { value: B('story.say'), role: 'body' } },
    { use: 'text', props: { value: B('story.step'), role: 'caption' } },
  ] }] }] };
  if (picks) screens.pick = { use: PICK, props: { ...Object.fromEntries(['title', 'ask', 'hint', 'step', 'steps', 'chosen', 'rows', 'faces', 'halves', 'columns', 'many', 'short', 'shortWhy', 'why', 'popup', 'popupHint', 'under'].map((k) => [k, B(`pick.${k}`)])), confirm: { emit: 'turn:confirm' } } };
  // what passes over the play: a moment, one at a time (a run's map cleared)
  // and the way into the pause while a level is the player's: a button in the corner, tapped or clicked (it takes no
  // focus: a key or a pad pauses on its own binding); not drawn over a screen, a trigger or a held level
  const hud = { use: 'hud', children: [
    { use: 'region', props: { at: 'center', variant: 'bare' }, children: [{ use: 'moments', props: { rows: B('moments'), as: 'banner', hold: 1.6, read: 0.6 } }] },
    { use: 'region', props: { at: 'top-right', variant: 'bare' }, when: B('playing'), children: [{ use: 'button', props: { label: '☰' }, on: { accept: { emit: 'pause:open' } } }] },
  ] };
  // Keep the preview keyed by level id, even for repeated or translated names.
  if (uiArt && Object.keys(uiArt).some(key => /^(preview|loading)\./.test(key))) {
    screens.levels = { use: 'screen', props: { place: 'full', title: B('levelsTitle') }, on: { back: { back: true } }, children: [
      { use: 'split', children: [
        { use: 'window', props: { variant: 'ghost' }, children: [{ use: 'list', id: 'modes', props: { rows: B('levels'), variant: 'menu' }, on: { accept: { item: 'then' } } }] },
        { use: 'window', children: [{ use: 'stack', children: [
          { use: 'image', props: { label: { pick: 'modes.id' } } },
          { use: 'text', props: { value: { pick: 'modes.name' }, role: 'title' } },
          { use: 'text', props: { value: { pick: 'modes.about' } } },
        ] }] },
      ] },
      { use: 'button', props: { label: { word: 'back' } }, on: { accept: { back: true } } },
    ] };
  }
  const full = withIdioms({ screens, hud, ...(ui.languages ? { languages: ui.languages } : {}), ...(ui.language ? { language: ui.language } : {}) });
  full.defs = Object.fromEntries(Object.entries(full.defs || {}).filter(([k]) => USED.includes(k) || (picks && k === PICK)));
  manaUi.readSpec(full);
  return full;
}

// (the image component draws a placeholder until it takes a picture: a game's screens show none of its marks, where a
// wireframe would; a backdrop keeps its ground, the theme's own)
// (and the shell's own pause button gives way to mana-ui's: it stays in the page as the shell's word for whether a level
// is the player's, never seen or pressed)
export const shellManaCss = (ui = {}, { slides = false, uiArt = null } = {}) => `${manaCss()}\n${lettersCss()}\n${themeCss(ui.theme === undefined ? 'greybox' : ui.theme)}\n#pauseBtn{visibility:hidden!important}\n#mana .mana-image:not([data-ratio=backdrop]){display:none}#mana .mana-image .mana-caption{display:none}#mana .mana-image[data-ratio=backdrop]{background-image:none!important}${ui.immersive === true ? immersiveCss('#mana') : ''}${slides ? '\n#mana .mana-root[data-open=story] .mana-screen::after{background:none}' : ''}${ui.menu === 'dispatch' ? dispatchMenu : ''}${uiArt ? ARTWORK_CSS : ''}`;
export function shellManaConfig(ui = {}, opts = {}) {
  const C = manaControls();
  // (its menus' sounds, `ui.sounds`: the set, the recorded library's over it; none recorded here, none at all)
  const A = ui.sounds ? uiSoundAudio([ui.sounds.set]) : null, sounds = A && A.samples ? { set: ui.sounds.set, cues: A.sets[ui.sounds.set], samples: A.samples } : null;
  return { spec: shellManaSpec(ui, opts), glyphs: manaGlyphs(), controls: { keys: C.keys, pad: C.pad }, ...(sounds ? { sounds, soundsK: A.source, soundsOf: A.of } : {}) };
}
/** The page's code; `mana` (cfg.mana) with `sounds` also plays the menus' sounds: the beats kernel the set needs, the cue
 *  picker, and the runtime's host wrapped so its sound effects (cues 'full') are heard, not passed on; the recordings
 *  decoded before the first. Muted with the game's sound (the shell's ui.settings.sound). Without, not a byte of it.
 *  (shellManaConfig's `sounds`, `soundsK` and `soundsOf` are this script's: the page's cfg.mana leaves them out) */
// The current session is already established when the loader opens. Use
// the level's stable ref even when the displayed place is a run count.
function artHost(run, context) {
  return (cfg, api) => {
    context.current = () => cfg.levels[api.pause.where()?.at - 1];
    context.preview = ref => cfg.levels.find(level => level.ref === ref);
    return run(cfg, api);
  };
}
export const shellManaScript = (mana = null, uiArt = null) => `${uiArt ? 'const __manaArt = {};\n' : ''}const __manaUi = ${uiArt ? `(${withArtwork.toString()})(${manaUiSource()}, ${JSON.stringify(uiArt).replace(/</g, '\\u003c')}, __manaArt)` : manaUiSource()};
const __manaHostK = ${manaHostSource()};
const __manaPadLayout = (${padLayoutSource()});
const __mojMana = ${uiArt ? `(${artHost.toString()})(${playShellManaRuntime.toString()}, __manaArt)` : `(${playShellManaRuntime.toString()})`};${mana && mana.sounds ? `
// THE MENUS' SOUNDS (play-shell-mana.js shellManaConfig: the set, the recorded library's over it)
(function () {
  const S = { K: (${mana.soundsK})(), of: (${mana.soundsOf}), n: 0 };
  const M0 = ${JSON.stringify(mana.sounds).replace(/</g, '\\u003c')}, cfgOf = () => M0;
  const ready = () => {
    if (S.engine) return S.engine;
    try { const C = window.AudioContext || window.webkitAudioContext; S.ctx = new C(); S.engine = S.K.createEngine(S.ctx); const M = cfgOf();
      S.engine.loadSamples({ cards: M.samples.cards, bytes: Object.fromEntries(Object.entries(M.samples.bytes).map(([id, b]) => [id, Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer])) }); } catch (err) { S.engine = null; }
    return S.engine;
  };
  const hear = (e) => {
    const M = cfgOf(), st = window.__mojManaState;
    if (!M || (st && st.ui && st.ui.settings && st.ui.settings.sound === 0)) return;
    const g = M.cues[S.of(e)] || M.cues[e.sound], E = g && ready();
    if (!E) return;
    if (S.ctx.state === 'suspended') S.ctx.resume();
    E.playCue(g, null, null, 1, ++S.n);
  };
  const run = __manaUi.runtime;
  __manaUi.runtime = (spec, host) => run(spec, Object.assign({}, host, { cues: 'full', act: (e, from) => { if (e && typeof e.sound === 'string') hear(e); else host.act(e, from); } }));
})();` : ''}`;

/**
 * The page's code (inlined with toString(), references nothing outside itself but the kernel, the host and the pad
 * reader inlined beside it). One mana-ui runtime over the page; the flow runner draws a screen step by switching its
 * stack to it, and closes it for a level. A close the runner makes is never the player's back.
 */
export function playShellManaRuntime(cfg, api) {
  const M = cfg.mana, UI = { ui: { title: api.title, version: '', settings: { sound: api.settings().sfxOn ? 1 : 0 }, load: { place: '', ready: false }, moments: [], pause: { title: 'paused', sub: '', controlsTitle: 'controls', items: [], rows: [], aside: null } } };
  // (whether a level is the player's now, asked of the shell each time it is read: the pause button's)
  Object.defineProperty(UI.ui, 'playing', { enumerable: true, get: () => !!api.playing() });
  const root = document.createElement('div');
  root.id = 'mana';
  document.body.appendChild(root);
  let quiet = false, up = null;
  const rt = __manaUi.runtime(M.spec, { read: (p) => __manaUi.readPath(UI, p), act, now: () => performance.now() / 1000, countUp: 0.8, cues: 'silent' });
  rt.glyphs(M.glyphs);
  const view = __manaUi.mount(root, rt, { auto: true });
  window.__mojManaUi = rt; window.__mojManaState = UI;   // the runtime and what it reads, for a headless driver
  __manaHostK.connect(rt, view, { keys: M.controls.keys, pad: M.controls.pad, padLayout: __manaPadLayout });
  const L = api.settings().language;
  if (L) { try { rt.language(L); } catch (e) { /* a language the game no longer ships */ } }

  function hush(fn) { quiet = true; try { fn(); } finally { quiet = false; } }
  function act(e) {
    if (e.emit === 'mana:closed') {
      if (quiet) return;
      // (a pick left by its back: the turn unwinds one pick, or is left)
      if (up === 'pick') { up = null; if (api.slot && api.slot.asking()) { api.slot.back(); draw('title'); return; } api.turn.back(); return; }
      // (the pause left by its back: the game resumes)
      if (up === 'pause' || up === 'controls') { up = null; api.pause.resume(); return; }
      // (the wardrobe left by its back: the level list again, what is worn under it)
      if (up === 'wardrobe') { up = null; draw('levels'); return; }
      // a back that emptied the stack: the step's back, else the screen it left drawn again
      const was = up;
      up = null;
      if (!(api.onOf('back') && api.go('back'))) draw(was);
      return;
    }
    if (e.emit === 'name:done') { if (!api.named(e.name)) draw('name'); return; }
    if (e.emit === 'name:back') { if (!api.go('back')) draw('name'); return; }
    if (e.emit === 'turn:pick') { api.turn.pick(e.id); return; }
    if (e.emit === 'slot:pick') { api.slot.pick(e.id); return; }
    if (e.emit === 'turn:confirm') { api.turn.confirm(); return; }
    if (e.emit === 'pause:open') { api.pause.open(); return; }
    if (e.emit === 'wardrobe:locked') return;
    if (e.emit === 'pause:resume') { api.pause.resume(); return; }
    if (e.emit === 'pause:restart') { api.pause.restart(); return; }
    if (e.emit === 'pause:quit') { api.pause.quit(); return; }
    if (e.emit === 'pause:sound') { api.pause.sound(); fillPause(); view.paint(); return; }
    if (e.emit === 'wardrobe:open') { fillWardrobe(); open('wardrobe'); return; }
    if (e.emit === 'wardrobe:wear') { if (api.wardrobe) api.wardrobe.wear(e.skin || null); fillWardrobe(); view.paint(); return; }
    if (e.emit === 'loaded') { hush(() => rt.close()); up = null; view.paint(); return; }
    if (e.emit === 'language') { api.settings().language = e.to; api.saveSettings(); return; }
    if (e.emit === 'options:reset') { api.reset(); api.go('back'); return; }
    if (typeof e.emit === 'string') { api.go(e.emit, e.level ? { picked: e.level } : null); return; }
    if (e.set === 'ui.settings.sound') { UI.ui.settings.sound = e.to ? 1 : 0; api.settings().sfxOn = !!e.to; api.saveSettings(); api.pushPrefs(); }
  }
  // the pause's rows as the shell stands: whose pause it is, the sound as it is, the level's own controls
  function fillPause() {
    const P = api.pause, u = UI.ui.pause, owner = P.owner();
    u.title = owner ? 'paused · ' + owner : 'paused';
    u.items = [{ label: 'resume', then: { emit: 'pause:resume' } }, { label: 'restart', then: { emit: 'pause:restart' } }, { label: 'controls', then: { open: 'controls' } },
      { label: 'sound: ' + (api.settings().sfxOn ? 'on' : 'off'), then: { emit: 'pause:sound' } }, { label: 'quit to ' + P.homeWord(), then: { emit: 'pause:quit' } }];

    u.rows = P.rows().map((r) => ({ keys: r[0], does: r[1] }));
    // (where the run stands: the level's name under the pause's, and beside it which of how many and the time played)
    const at = P.where ? P.where() : null, clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    u.sub = at && at.title ? at.title : '';
    u.aside = at ? [...(at.of > 1 ? [{ label: 'level', value: at.at + ' / ' + at.of }] : []), ...(Number.isFinite(at.secs) ? [{ label: 'time', value: clock(at.secs) }] : [])] : null;
    if (u.aside && !u.aside.length) u.aside = null;
  }
  // (the wardrobe's rows: each outfit a pick, the worn one marked, a locked one saying what it needs and doing nothing)
  function fillWardrobe() {
    const A = api.wardrobe;
    if (!A) return;
    UI.ui.wardrobe = { title: 'wardrobe', worn: 'wearing: ' + A.worn(), items: A.rows().map((r) => ({ label: r.name + (r.worn ? ' · worn' : r.open ? '' : ' · ' + r.lock), then: r.open ? { emit: 'wardrobe:wear', skin: r.id } : { emit: 'wardrobe:locked' } })) };
  }
  function open(id) { hush(() => { rt.close(); rt.open(id); }); up = id; view.paint(); }

  // what each screen reads, from the shell as it stands
  function fill(name) {
    const F = api.front || {}, u = UI.ui;
    if (name === 'attract' || name === 'title') {
      u.press = F.press || 'press start';
      u.tagline = F.tagline || '';
      const entries = F.menu || ['play'];
      // (a RUN: its rules under the title, how deep the best went in the corner, and its own word for play)
      const R = api.runTitle ? api.runTitle() : null;
      if (R) { u.tagline = F.tagline || R.rules; u.version = R.best; }
      const label = { continue: 'continue', play: api.campaign ? 'campaign' : R ? (R.runs ? 'new run' : 'start a run') : api.progress() ? 'new game' : 'start', levels: 'levels', options: 'options', credits: 'credits' };
      u.menu = entries.filter((k) => api.onOf(k) && (k !== 'continue' || api.continueTo())).map((k) => ({ label: label[k] || k, then: { emit: k } }));
    }
    if (name === 'levels') {
      u.levelsTitle = api.campaign ? 'campaign' : 'levels';
      u.levels = api.levels().map((l) => ({ id: l.ref, name: l.title, about: api.campaign ? [l.lock, l.cleared ? 'cleared' : null, l.reward].filter(Boolean).join(' · ') : l.lock || (l.cleared ? 'cleared' : ''), players: '', disabled: !l.open, then: { emit: 'pick', level: l.ref } }));
      // (and the hero's wardrobe between levels, what is worn under it)
      if (api.wardrobe) u.levels.push({ id: '__wardrobe', name: 'wardrobe', about: api.wardrobe.worn(), players: '', disabled: false, then: { emit: 'wardrobe:open' } });
    }
    if (name === 'options') u.optionsTitle = 'options';
    if (name === 'credits') u.credits = ((F.credits && F.credits.roll) || []).map((r) => ({ role: r.role, names: r.names.join(' · ') })).concat(F.credits && F.credits.attribution === false ? [] : [{ role: '', names: 'made with mojulo · github.com/zombico/mojulo' }]);
    if (name === 'end') { u.endMark = 'game complete'; u.endText = (F.end && F.end.text) || 'The end'; }
    if (name === 'name') u.name = api.naming();
    if (name === 'gameover') { u.overMark = 'Game Over'; u.overText = 'Your journey went no further. Continue from where it was last kept.'; }
    if (name === 'result' || name === 'run-result') { u.result = name === 'result' ? api.result() : api.run(); u.result.bare = !((u.result.stats || []).length || u.result.rank); }
  }
  function draw(name) {
    if (!name) return false;
    fill(name);
    api.app.textContent = '';
    api.show('title');
    open(name === 'run-result' ? 'result' : name);
    return true;
  }
  return {
    draw,
    close() { hush(() => rt.close()); up = null; view.paint(); },
    loading(place) { UI.ui.load = { place: place || '', ready: false, progress: null, step: '' }; open('loading'); },
    // (the level's news while it loads, MSG_LOADING: how far, 0 … 100 or null when not known, and the step it is on)
    progress(pc, step) { if (up !== 'loading') return; UI.ui.load = Object.assign({}, UI.ui.load, { progress: pc, step: step || '' }); view.paint(); },
    loaded() { UI.ui.load = Object.assign({}, UI.ui.load, { ready: true }); view.paint(); },
    // untap: one pick of the turn, as the shell stands (what the pick-screen idiom reads)
    // (`fresh`: another pick than the one up, so the cursor starts at its first row)
    // (`focus`: the row to put the cursor on where the pick is drawn in place, a popup opened over the pick or closed)
    pick(what, fresh, focus) {
      // Picks bypass drawScreen. Release the staged title's layout until
      // drawScreen restores it on return, including when choosing a slot.
      if (cfg.stage) document.body.dataset.screen = 'pick';
      UI.ui.pick = what; api.app.textContent = ''; api.show('title'); if (up === 'pick' && !fresh) { if (focus >= 0) rt.focusAt(focus); view.paint(); } else { open('pick'); rt.focusAt(focus >= 0 ? focus : 0); view.paint(); } },
    // the pause over a held level, and off again; a moment over the play (a run's map cleared)
    pause() { fillPause(); open('pause'); },
    unpause() { if (up === 'pause' || up === 'controls') { hush(() => rt.close()); up = null; view.paint(); } },
    moment(text, sub) { UI.ui.moments = UI.ui.moments.concat([{ id: 'm' + UI.ui.moments.length, text: text, sub: sub || '', weight: 'major' }]); view.paint(); },
  };
}
