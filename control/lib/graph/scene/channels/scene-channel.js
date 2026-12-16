/**
 * The SCENE channel: a level's scenes (playscape/ui/scenes.js) played on the page by the scene runner
 * (playscape/ui/scene-runner.js, shipped by toString, the same code the tests run). Emitted inside the events channel
 * only when the events carry `scenes`, so a world without scenes keeps every byte.
 *
 * Each frame, after the bus settles: the runner hears the bus log since the last frame, steps (its events go to the
 * bus, its camera ops to the cast), and the page draws the letterbox bars and the text box. While a scene plays the
 * player's input is held through the menus' freeze (`window.__mojMenuOpen`), and the foes with it: the world's AI switch
 * (`aiEnabled`) is off until the scene ends, then given back as the scene found it. Space, Enter, E or a click advance a line;
 * holding the key skips, as does Esc. A choice lists its answers under the question: the arrows (or W/S) move, a number
 * picks, Space/Enter/E or a click takes one.
 *
 * Hosted in a shell, the scenes wait for the shell's params (window.__mojWaitInit, the game channel's): what is heard
 * meanwhile waits its turn, so a scene on the level's start starts once the level is up. A STAGE (window.__mojStage, the
 * game channel's, from the shell's flow): the scene it asks for plays, unskippable when it says so, and the shell is told
 * as it ends (game-scene-end), or at once when the level has no such scene, or after a second when it never started.
 *
 * THE VOICES (`voices`: the page carries recorded lines, playscape/ui/talk-lines.js, their bytes in EVENTS.voices): a
 * recorded line's audio plays as its take begins, the words `at` into it, and stops as the line goes (the next line, a
 * skip, the scene's end); a press that shows the words whole lets it play on. A browser plays no sound before the page
 * has had a press, so the audio is decoded on the first one, and a line already under way is taken up where its take
 * has got to. `window.__mojVoice` ({ playing(), context() }) for a headless driver.
 */
import { breakupEffects } from './breakup.js';
import { buildSceneRunner } from '../../playscape/ui/scene-runner.js';
import { MSG_SCENE_END } from '../../game/level-contract.js';

export const SCENE_CSS = `
.moj-scene-bar{position:fixed;left:0;right:0;height:0;background:#000;z-index:30;pointer-events:none}
.moj-scene-bar.top{top:0}.moj-scene-bar.bottom{bottom:0}
.moj-scene-box{position:fixed;left:50%;transform:translateX(-50%);width:min(720px,calc(100vw - 32px));box-sizing:border-box;background:var(--moj-panel-a,rgba(12,16,26,.92));border:1px solid var(--moj-line,#2a3b58);border-radius:10px;padding:12px 16px 14px;color:var(--moj-ink,#dfe8f8);font:16px/1.45 var(--moj-font,system-ui);z-index:31;display:none;cursor:pointer}
.moj-scene-who{color:var(--moj-accent,#8fa5c8);font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:4px}
.moj-scene-more{position:absolute;right:12px;bottom:8px;font-size:12px;opacity:.7}
.moj-scene-on .moj-hud,.moj-scene-on .moj-hg,.moj-scene-on #moj-mana-hud,.moj-scene-on .moj-c-hp,.moj-scene-on .moj-c-radar,.moj-scene-on .moj-c-gauge,.moj-scene-on .moj-c-weapon{visibility:hidden}
.moj-scene-opts{margin-top:8px;display:flex;flex-direction:column;gap:4px}
.moj-scene-opt{padding:5px 10px;border-radius:6px;border:1px solid transparent;color:var(--moj-ink,#dfe8f8);opacity:.75}
.moj-scene-opt.sel{border-color:var(--moj-accent,#8fa5c8);background:rgba(143,165,200,.14);opacity:1}
.moj-scene-opt b{color:var(--moj-accent,#8fa5c8);margin-right:8px;font-weight:600}
.moj-scene-hint{position:fixed;right:16px;z-index:31;font:11px var(--moj-font,system-ui);color:#9aa4b4;pointer-events:none;display:none}
`;

/** Whether a page's scene program plays takes: a line of it names its script's clip (scene-script.js). */
export const sceneTakesOn = (program) => (program || []).some((sc) => !!sc.performance || (sc.beats || []).some((b) => b && b.kind === 'line' && b.take && typeof b.take.clip === 'string'));

/** Whether a page's events carry recorded lines to play: a line with a voice and a take, and its bytes (talk-lines.js). */
export const sceneVoicesOn = (events) => !!(events && events.voices && Object.keys(events.voices).length) && (events.scenes || []).some((sc) => (sc.beats || []).some((b) => b && b.kind === 'line' && b.voice && b.take && events.voices[b.voice.recording]));

/** Whether a page's scene program has tempo beats (the world clock's: scenes.js), which the scene channel hands the clock. */
export const sceneTempoOn = (program) => (program || []).some((sc) => (sc.beats || []).some((b) => b && b.kind === 'tempo'));

export function sceneScript({ breakup = false, takes = false, tempo = false, voices = false } = {}) {
  return `
// SCENES: the runner (playscape/ui/scene-runner.js), the bars, the box, the keys
const __SCN = (${buildSceneRunner.toString()})();
const __scn = __SCN.create(EVENTS.scenes);${breakup ? `
const __breakup = (${breakupEffects.toString()})(THREE, scene);` : ''}
// (a line's speaker called by the name the player gave them, where the page was told one: window.__mojNames)
const __scnView = () => { const v = __SCN.view(__scn), N = window.__mojNames; if (v.line && N && typeof N[v.line.who] === 'string') v.line = Object.assign({}, v.line, { name: N[v.line.who] }); return v; };
const __scnSt = document.createElement('style'); __scnSt.textContent = ${JSON.stringify(SCENE_CSS)}; document.head.appendChild(__scnSt);
const __scnTop = document.createElement('div'); __scnTop.className = 'moj-scene-bar top'; document.body.appendChild(__scnTop);
const __scnBot = document.createElement('div'); __scnBot.className = 'moj-scene-bar bottom'; document.body.appendChild(__scnBot);
const __scnBox = document.createElement('div'); __scnBox.className = 'moj-scene-box';
__scnBox.innerHTML = '<div class="moj-scene-who"></div><div class="moj-scene-say"></div><div class="moj-scene-opts"></div><div class="moj-scene-more">\\u25b8</div>';
document.body.appendChild(__scnBox);
const __scnHint = document.createElement('div'); __scnHint.className = 'moj-scene-hint'; __scnHint.textContent = 'hold Space or Esc to skip'; document.body.appendChild(__scnHint);
const __scnWho = __scnBox.querySelector('.moj-scene-who'), __scnSay = __scnBox.querySelector('.moj-scene-say'), __scnMore = __scnBox.querySelector('.moj-scene-more'), __scnOpts = __scnBox.querySelector('.moj-scene-opts');
const __SCN_KEYS = { Space: 1, Enter: 1, KeyE: 1 }, __SCN_MOVE = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };
let __scnSeen = 0, __scnNext = false, __scnHeld = false, __scnSkip = false, __scnHolding = false, __scnShown = '', __scnMove = 0, __scnPick = -1;
let __scnAi = null;   // (the world's AI switch as the scene found it, given back as it ends)
window.addEventListener('keydown', (ev) => {
  if (!__scnHolding) return;
  const digit = /^Digit[1-4]$/.test(ev.code) ? +ev.code.slice(5) - 1 : -1;
  if (__SCN_KEYS[ev.code]) { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) __scnNext = true; __scnHeld = true; }
  else if (ev.code === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); __scnSkip = true; }
  else if (__SCN_MOVE[ev.code]) { ev.preventDefault(); ev.stopImmediatePropagation(); __scnMove = __SCN_MOVE[ev.code]; }
  else if (digit >= 0) { ev.preventDefault(); ev.stopImmediatePropagation(); __scnPick = digit; }
}, true);
window.addEventListener('keyup', (ev) => { if (__SCN_KEYS[ev.code]) __scnHeld = false; }, true);${voices ? `
// THE VOICES (see the header): a recorded line's audio on its take's clock
const __VOX = {}, __voxBuf = {};
for (const sc of EVENTS.scenes) for (const b of sc.beats) if (b && b.kind === 'line' && b.voice && b.take && EVENTS.voices[b.voice.recording]) __VOX[b.take.clip] = b.voice;
let __voxCtx = null, __voxSrc = null, __voxClip = null, __voxOn = false;
function __voxWake() {
  if (!__voxCtx) { try { __voxCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  if (__voxCtx.state === 'suspended') __voxCtx.resume();
  for (const id in EVENTS.voices) if (!(id in __voxBuf)) {
    __voxBuf[id] = null;
    const s = atob(EVENTS.voices[id]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    __voxCtx.decodeAudioData(u.buffer).then((b) => { __voxBuf[id] = b; }, () => {});
  }
}
window.addEventListener('pointerdown', __voxWake, true); window.addEventListener('keydown', __voxWake, true);
function __voxStop() { if (__voxSrc) { try { __voxSrc.stop(); } catch (e) { /* already done */ } __voxSrc = null; } __voxOn = false; }
function __voxStep(v) {
  const T = v.on && v.line && v.line.take, clip = T ? T.clip : null;
  if (clip !== __voxClip) { __voxStop(); __voxClip = clip; }
  const V = clip && __VOX[clip];
  if (!V || __voxOn || !__voxCtx || __voxCtx.state !== 'running' || !__voxBuf[V.recording]) return;
  const buf = __voxBuf[V.recording], into = T.t - V.at;   // (how far into the words the take has got)
  __voxOn = true;
  if (into >= buf.duration) return;
  const src = __voxCtx.createBufferSource(); src.buffer = buf; src.connect(__voxCtx.destination);
  if (into > 0) src.start(0, into); else src.start(__voxCtx.currentTime - into);
  __voxSrc = src;
}
window.__mojVoice = { playing: () => (__voxSrc ? __voxClip : null), context: () => (__voxCtx ? __voxCtx.state : null) };` : ''}
window.addEventListener('pointerdown', (ev) => {
  if (!__scnHolding) return;
  const opt = ev.target && ev.target.closest ? ev.target.closest('.moj-scene-opt') : null;
  if (opt) __scnPick = +opt.dataset.k; else __scnNext = true;
}, true);
function __stepScenes(dtSec) {
  const types = [];
  for (let i = __scnSeen; i < __busState.log.length; i++) { const ev = __busState.log[i]; if (ev && ev.type) types.push(ev.type); }
  __scnSeen = __busState.log.length;
  __SCN.hear(__scn, types);
  if (window.__mojWaitInit) return;   // hosted: the scenes wait for the shell's params, what is heard kept for them
  const __stg = window.__mojStage, __noSkip = !!(__stg && __stg.on && !__stg.skip);
  // the stage's scene heard two frames after the level is up, its carried flags on the bus by then (its conditions read
  // them), behind whatever was heard before it
  if (__stg && __stg.asked < 2 && ++__stg.asked === 2) __SCN.hear(__scn, ['scene:' + __stg.scene]);
  // the bus vars: a scene's conditions are read against them as its happening comes
  const o = __SCN.step(__scn, dtSec, { next: __scnNext, held: __noSkip ? false : __scnHeld, skip: __noSkip ? false : __scnSkip, vars: __busState.vars, move: __scnMove, ...(__scnPick >= 0 ? { pick: __scnPick } : {}) });
  // the stage: started, ended (or missing, or never started) — the shell's flow goes on as it hears it
  if (__stg) {
    if (o.started.indexOf(__stg.scene) >= 0) __stg.on = true;
    if (!__stg.on) __stg.t += dtSec;
    const missing = !__scn.byId[__stg.scene], over = o.ended.indexOf(__stg.scene) >= 0;
    if (over || missing || (!__stg.on && __stg.t > 1)) {
      window.__mojStage = null;
      if (window.parent !== window) { try { window.parent.postMessage(Object.assign({ moj: '${MSG_SCENE_END}', scene: __stg.scene }, missing ? { missing: true } : !over ? { skipped: true } : {}), '*'); } catch (e) { /* opaque parent */ } }
    }
  }
  __scnNext = false; __scnSkip = false; __scnMove = 0; __scnPick = -1;
  // the beats' events first, and the cast ops they queue (a walk) handed down, so a skip's finish lands them too
  if (o.fire.length) { __BUS.processEvents(__busState, o.fire.map((type) => ({ type }))); __watchFix(); if (window.__mojCtrl) __BUS.syncToCtrl(__busState, window.__mojCtrl.world.entities, window.__mojCtrl.cast); }
  if (o.ops.length && window.__mojCtrl && window.__mojCtrl.cast) window.__mojCtrl.cast(o.ops);${tempo ? `
  // the world clock (worlds/controllable/world-clock.js): a scene's moments fired, or ended early (a page without a clock
  // has none to fire)
  if (o.tempo.length && window.__mojTempo) for (const x of o.tempo) { if (x.end) window.__mojTempo.end(x.on); else window.__mojTempo.fire(x.on); }` : ''}
  const arrival = window.__mojCtrl?.surveyArrival;
  if (arrival) {
    if (o.ended.includes('opening')) window.__mojCtrl.cast([{ op: 'stop', who: 'player' }, { op: 'stop', who: 'cole' }]);
    arrival(__scn.active, dtSec);
  }
  const v = __scnView(), bar = (v.bars * 11).toFixed(2) + 'vh';${breakup ? `
  __breakup(v.on, dtSec, o.ops.find(op => op.shot?.breakup)?.shot.breakup);` : ''}${voices ? `
  __voxStep(v);` : ''}${takes ? `
  // THE TAKES (scene-takes.js): while a script's line plays, its cast plays the script's clip at the line's phase; held
  // (played out, waiting on the press) or between lines, each goes back to its own clips, the idle's breath and blink
  const __tk = v.line && v.line.take && v.line.take.clip && !v.line.take.held ? v.line.take : v.performance || null;
  if (window.__mojCtrl) window.__mojCtrl.world.take = __tk ? { clip: __tk.clip, u: __tk.u } : null;` : ''}
  __scnTop.style.height = bar; __scnBot.style.height = bar;
  __scnBox.style.bottom = 'calc(' + bar + ' + 16px)';
  __scnHint.style.top = 'calc(' + bar + ' + 8px)';
  const manaTalk = document.getElementById('moj-mana-talk');
  __scnHint.style.display = v.on && !(manaTalk && (v.line || v.choice)) ? 'block' : 'none';
  const key = (v.line ? v.line.name + '|' + v.line.text + '|' + v.line.full : '') + (v.choice ? '|' + v.choice.sel + '|' + v.choice.options.join('|') : '');
  if (key !== __scnShown) {
    __scnShown = key;
    __scnBox.style.display = !manaTalk && (v.line || v.choice) ? 'block' : 'none';
    __scnWho.textContent = v.line ? v.line.name : ''; __scnSay.textContent = v.line ? v.line.text : '';
    __scnMore.style.visibility = v.line && v.line.full && !v.choice ? 'visible' : 'hidden';
    __scnOpts.innerHTML = '';
    if (v.choice) v.choice.options.forEach((t, k) => {
      const d = document.createElement('div'); d.className = 'moj-scene-opt' + (k === v.choice.sel ? ' sel' : ''); d.dataset.k = k;
      const b = document.createElement('b'); b.textContent = k + 1; d.appendChild(b); d.appendChild(document.createTextNode(t));
      __scnOpts.appendChild(d);
    });
  }
  __scnHint.textContent = v.choice ? 'choose: \\u2191\\u2193 or 1\\u2013' + v.choice.options.length + ', then Space' : __noSkip ? '' : 'hold Space or Esc to skip';
  // the player's input is held while a scene plays (the menus' freeze); given back when it ends
  if (v.on) window.__mojMenuOpen = true; else if (__scnHolding) window.__mojMenuOpen = false;
  if (v.on !== __scnHolding) document.body.classList.toggle('moj-scene-on', v.on);   // the level's HUD steps aside
  // and the foes hold too: the world's AI switch is off while a scene plays (no mind seeks, swings or fires; the scene's
  // own walks and blows are the cast's, and play on), and given back as the scene found it when it ends
  const __scnW = window.__mojCtrl && window.__mojCtrl.world;
  if (__scnW && (__scnW.camera?.heldRule || __scnW.camera?.rule)?.frameDirection === 'cinematic') {
    __scnW.cinematic = !!v.on;
    if (v.on && !__scnHolding) {
      const cam = __scnW.camera;
      cam.flipMix = 0;
      (cam.heldRule || cam.rule).reverse = false;
      if (__scnW.projectiles) __scnW.projectiles = __scnW.projectiles.filter(p => __scnW.byId[p.owner]?.team !== 'foes');
    }
    // Finish skipped routes before giving the pilot back to the controls.
    if (!v.on && __scnHolding && __scnW.byId[__scnW.pilotId]?.held)
      window.__mojCtrl.cast([{ op: 'stop', who: __scnW.pilotId }]);
  }
  if (__scnW && v.on && !__scnHolding) { __scnAi = __scnW.aiEnabled; __scnW.aiEnabled = false; }
  else if (__scnW && !v.on && __scnHolding && __scnAi !== null) { __scnW.aiEnabled = __scnAi; __scnAi = null; }
  if (!v.on) __scnHeld = false;
  __scnHolding = v.on;
}
window.__mojScenes = { on: () => __SCN.view(__scn).on, view: () => __scnView(), next: () => { __scnNext = true; }, skip: () => { __scnSkip = true; }, pick: (k) => { __scnPick = k; } };`;
}
