import { buildBus } from '../../worlds/event-bus.js';
import { colorCss, fmtDelta, hudSubst, normalizeHud, styleVars } from '../../game/hud-widgets.js';
import { safeJson } from '../emit-util.js';
import { registerCss, cleanDials, dialsAt } from '../../playscape/ui/register.js';
import { UI_STATES } from '../../playscape/ui/parts.js';
import { borderCss, cleanBorder } from '../../playscape/ui/borders.js';
import { inventoryCss } from '../../playscape/ui/inventory-dress.js';
import { MENU_CSS, menuScript, reachScript, usesOf, seatReachScript, seatUsesOf } from './interact-channel.js';
import { sceneScript, sceneTakesOn, sceneTempoOn, sceneVoicesOn } from './scene-channel.js';
import { questScript } from './quest-channel.js';
import { libraryScript } from './library-channel.js';
import { rpgScript } from './rpg-channel.js';
import { minigameScript } from './minigame-channel.js';
import { statusElements, statusScript, transitKinds, FADE_KINDS } from './status-channel.js';
import { momentKinds, momentScript, CEL_GLYPHS, VOXEL_GLYPHS } from './moment-channel.js';
import { titleScript, titleHex, titleBlock } from './title-channel.js';
import { titleMaterial } from '../../game/title-material.js';
import { beamSpecs, beamScript } from './beam-channel.js';
import { fxLightScript } from '../effect-light.js';
import { rimScript } from '../effect-rim.js';
import { swingTrailScript } from './trail-channel.js';
import { styleEvents, styleExplosion } from '../effect-style.js';
import { EXPLOSIONS } from '../../playscape/elements/explosions.js';
import { juiceFloor } from '../juice-style.js';
import { listensForHits } from '../../playscape/ui/cast.js';
import { buildStats } from '../../playscape/stats/kernel.js';
import { gameHudCss } from '../../../mana-ui/theme.js';
import { screenFxOn, screenFxScript } from './screen-fx.js';
import { warningOn, warningScript } from './warning.js';

export { MENU_CSS };   // the menus' sheet lives with their runtime (interact-channel.js); the board's specimens read it here

// The HUD widget layer's stylesheet (hud-widgets.js): one absolutely-positioned column per slot
// over #wrap (the corners + the centre line), a widget per row, kinds styled by class. Every
// color and family is a `--moj-*` token so the game shell's theme (game-init sidecar) or the
// world's own `events.style` skins it; the fallbacks are today's look. Emitted ONLY when the
// world carries hud rows — a hud-less events world is byte-identical. A settled play direction's
// `events.register` (playscape/ui/register.js) lays its dials' sheet over this one, and its stylized
// border and pixel tuning (borders.js) over that, from closed words only; absent, not a byte is
// added. A world's HUD look (`events.look`, a mana-ui theme: mana-ui/theme.js gameHudCss) lays its sheet last: a bare
// HUD's parts on the scene itself, never a card. Exported for the UI board's specimens.
export const HUD_CSS = [
  '.moj-hud{position:absolute;inset:0;pointer-events:none;z-index:12;font-family:var(--moj-font);color:var(--moj-ink)}',
  '.moj-hud-col{position:absolute;display:flex;flex-direction:column;gap:8px;max-width:46%}',
  '.moj-hud-top-left{left:12px;top:12px}.moj-hud-top-right{right:12px;top:12px;align-items:flex-end}',
  '.moj-hud-top{left:50%;top:12px;transform:translateX(-50%);align-items:center}',
  '.moj-hud-center{left:50%;top:50%;transform:translate(-50%,-50%);align-items:center}',
  '.moj-hud-bottom-left{left:12px;bottom:12px}.moj-hud-bottom-right{right:12px;bottom:12px;align-items:flex-end}',
  '.moj-hud-bottom{left:50%;bottom:12px;transform:translateX(-50%);align-items:center}',
  '.moj-w{background:var(--moj-panel-a);border:1px solid var(--moj-line);border-radius:8px;padding:6px 12px;font:600 16px/1.3 var(--moj-font);letter-spacing:.5px;white-space:nowrap;transition:opacity .18s ease}',
  '.moj-w-text .moj-lbl{opacity:.75;margin-right:.5em}.moj-w-text .moj-lbl:empty{display:none}',
  '.moj-w-clock .moj-val{font-variant-numeric:tabular-nums}',
  '.moj-w-counter{display:flex;flex-direction:column;align-items:center;min-width:72px;padding:6px 14px}',
  '.moj-w-counter .moj-val{font-size:30px;font-weight:700;line-height:1.05;font-variant-numeric:tabular-nums}',
  '.moj-w-counter .moj-lbl{font-size:10px;letter-spacing:2px;text-transform:uppercase;opacity:.7}',
  '.moj-w-bar{display:flex;align-items:center;gap:8px;min-width:180px}',
  '.moj-w-bar .moj-lbl,.moj-w-bar .moj-val{color:var(--moj-ink);font-size:12px;letter-spacing:1px;text-transform:uppercase}',
  '.moj-w-bar .moj-val{opacity:.8;font-variant-numeric:tabular-nums;text-transform:none}',
  '.moj-w-bar .moj-track{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.15);overflow:hidden}',
  '.moj-w-bar .moj-fill{display:block;height:100%;width:0;background:currentColor;transition:width .12s linear}',
  '.moj-w-banner{font-size:34px;font-weight:800;letter-spacing:3px;text-transform:uppercase;padding:10px 26px;text-shadow:0 0 18px currentColor}',
  '.moj-w-toast{font-size:22px;font-weight:800;padding:2px 10px;background:none;border:0;text-shadow:0 0 12px currentColor;will-change:transform,opacity}',
  '.moj-w-legend{font-size:12px;font-weight:500;opacity:.85;letter-spacing:.3px}',
  '.moj-hidden{opacity:0}',
].join('');
// a part a cue hid (ui-<id> = 0, or the state hidden) or one out of its phase, and the states a cue restates it to;
// emitted only when a row carries a part id or phases (a HUD without them is byte-identical)
const GATE_CSS = [
  '.moj-off{display:none}',
  '.moj-w[data-st=disabled]{opacity:.4}',
  '.moj-w[data-st=alert]{color:var(--moj-harm)!important;border-color:var(--moj-harm)}',
  '.moj-w[data-st=focus],.moj-w[data-st=active]{border-color:var(--moj-accent);box-shadow:0 0 0 1px var(--moj-accent)}',
].join('');

// the in-page widget block. Widgets arrive normalized (kind / slot / as filled); each carries a
// pre-resolved `css` color so the page never interprets an author string as CSS. Banners watch
// the bus LOG delta each step (the same read-only observation the game channel makes) and hide
// on the frame clock `t` — real time never enters the bus, so a capture run stays deterministic.
// Toasts spawn one element per firing (capped per widget) that rises + fades on the same clock;
// an event toast reads its `{event.*}` fields from the frame's INCOMING list (the log keeps type
// only), a var toast from the var's change since the last frame (first frame seeds, never fires).
// `titles` (game/title-carve.js carveTitles, carried as events.titles) splices the title channel: the title widgets' words as
// 3D letters (title-channel.js), their colour resolved here to the hex the letters are baked in. Absent ⇒ not a byte.
function hudScript(widgets, style, register, menus = null, titles = null, juice = null, look = null) {
  // default colors: banners, event toasts and bars take the accent; a var toast with no color
  // takes NONE here — the page picks harm / goal by the sign of the change at fire time.
  const accentDefault = (w) => w.kind === 'banner' || w.kind === 'title' || (w.kind === 'toast' && !w.var) || (w.kind === 'readout' && w.as === 'bar');
  const titleRow = (w) => {
    const hex = titleHex(w.color, style), mat = w.material ? titleMaterial(w.material, { cel: juice !== 'western' }) : null;
    // a block's sides: the row's colour, or the face's own darkened (a metal's: the sweep under its horizon)
    const blk = w.block ? titleBlock(w.block, mat && mat.metal ? mat.stops[5][1] : hex, w.blockColor ? titleHex(w.blockColor, style) : null) : null;
    return { hex, ...(mat ? { mat } : {}), ...(blk ? { blk } : {}) };
  };
  const rows = widgets.map((w) => ({ ...w, css: colorCss(w.color, accentDefault(w) ? 'var(--moj-accent)' : ''), ...(w.kind === 'title' && titles ? titleRow(w) : {}) }));
  const gated = widgets.some((w) => w.id || w.when);
  // (a count drawn as stars, the wanted level's: absent, not a byte)
  const starred = widgets.some((w) => w.kind === 'readout' && w.as === 'stars');
  const pressed = widgets.some((w) => w.kind === 'button');   // a level with a button row
  const on = (x) => (gated ? ` && __hudOn(${x})` : '');
  const titled = !!titles && widgets.some((w) => w.kind === 'title');
  return `// HUD: the screen-space widget layer (hud-widgets.js) — a column per slot, a widget per row.
const __HUD = ${safeJson(rows)};
const __hudEls = [], __hudBanners = [], __hudTimed = [], __hudToasts = [], __hudLive = [], __hudCols = {};${gated ? `
const __hudGated = [], __UI_STATES = ${JSON.stringify(UI_STATES)};` : ''}${titled ? `
const __hudTitles = [];   // the carved banners: fired and stepped by the title channel below` : ''}
const __TOAST_CAP = 8, __TOAST_RISE = 28;
(function () {
  const st = document.createElement('style'); st.textContent = ${JSON.stringify(`:root{${styleVars(style)}}${HUD_CSS}${gated ? GATE_CSS : ''}${menus ? MENU_CSS : ''}${register ? registerCss(cleanDials(register)) + borderCss({ ...cleanBorder(register), plate: { ...dialsAt(0), ...cleanDials(register) }.plate }) : ''}${menus && register && register.inventory ? inventoryCss(register.inventory) : ''}${look ? gameHudCss(look) : ''}`)}; document.head.appendChild(st);
  const layer = document.createElement('div'); layer.className = 'moj-hud';
  const cols = __hudCols;
  const col = (slot) => { if (!cols[slot]) { const c = document.createElement('div'); c.className = 'moj-hud-col moj-hud-' + slot; layer.appendChild(c); cols[slot] = c; } return cols[slot]; };
  const span = (cls) => { const s = document.createElement('span'); s.className = cls; return s; };
  __HUD.forEach((w) => {
    const el = document.createElement('div');
    el.className = 'moj-w moj-w-' + w.kind + (w.kind === 'readout' ? ' moj-w-' + w.as : '');
    if (w.css) el.style.color = w.css;
    if (w.kind === 'readout') {
      const lbl = span('moj-lbl'), val = span('moj-val'); lbl.textContent = w.label;
      let fill = null;
      if (w.as === 'bar') { const track = span('moj-track'); fill = span('moj-fill'); track.appendChild(fill); el.appendChild(lbl); el.appendChild(track); el.appendChild(val); }
      else if (w.as === 'counter') { el.appendChild(val); el.appendChild(lbl); }
      else { el.appendChild(lbl); el.appendChild(val); }
      __hudEls.push({ w: w, val: val, fill: fill });
    } else if (w.kind === 'banner') { el.textContent = w.text; el.classList.add('moj-hidden'); __hudBanners.push({ w: w, el: el, until: 0 }); }
    else if (w.kind === 'toast') { col(w.slot); __hudToasts.push({ w: w, prev: null, n: 0 }); return; }   // spawns per firing; no standing element${titled ? `
    else if (w.kind === 'title') { __hudTitles.push({ w: w, run: null, seq: 0 }); return; }   // carved letters in the scene; no element` : ''}
${pressed ? `    else if (w.kind === 'button') {   // a thing to press: its event on the bus, or its key pressed; one for a touch screen alone stands while the pad does
      el.textContent = w.label; el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer';
      el.addEventListener('pointerdown', function (e) { e.preventDefault(); if (w.key) { ['keydown', 'keyup'].forEach(function (t) { window.dispatchEvent(new KeyboardEvent(t, { key: w.key, code: w.code || w.key, bubbles: true, cancelable: true })); }); } else __inputQueue.push({ type: w.press }); });
      if (w.touch) { el.style.display = 'none'; setInterval(function () { el.style.display = window.__mojTouch && window.__mojTouch.on() && !window.__mojMenuOpen ? '' : 'none'; }, 400); }
    }
` : ''}    else { el.textContent = w.text; if (w.ttl) __hudTimed.push({ el: el, until: w.ttl * 1000 }); }
${gated ? `    if (w.id || w.when) __hudGated.push({ w: w, el: el });
` : ''}    col(w.slot).appendChild(el);
  });
  wrap.appendChild(layer);
})();
${gated ? `// a gated row stands while its part is not hidden (ui-<id>, ui-<id>-state) and the phase is one of its own
function __hudOn(w) {
  const v = __busState.vars;
  if (w.id && (v['ui-' + w.id] === 0 || v['ui-' + w.id + '-state'] === 0)) return false;
  if (w.when && w.when.indexOf(typeof v.phase === 'number' ? v.phase : 0) < 0) return false;
  return true;
}
` : ''}function __hudClock(n) { const s = Math.max(0, Math.ceil(n)); const m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
${hudSubst.toString()}
${fmtDelta.toString()}
function __hudSubst(text, ctx) { return hudSubst(text, __busState.vars, ctx); }   // "{name}" reads a bus var — "TIME! {score}" at game over
function __hudToast(tw, text, t, sign) {   // one rising, fading element per firing; the oldest goes past the cap
  const el = document.createElement('div');
  el.className = 'moj-w moj-w-toast'; el.textContent = text;
  el.style.color = tw.w.css || (sign < 0 ? 'var(--moj-harm)' : sign > 0 ? 'var(--moj-goal)' : 'var(--moj-accent)');
  __hudCols[tw.w.slot].appendChild(el);
  tw.n++; if (tw.n > __TOAST_CAP) { for (let i = 0; i < __hudLive.length; i++) if (__hudLive[i].tw === tw) { __hudLive[i].el.remove(); __hudLive.splice(i, 1); tw.n--; break; } }
  __hudLive.push({ tw: tw, el: el, born: t || 0, until: (t || 0) + tw.w.ttl * 1000 });
}
function __hudGlob(str, pat) {   // the game.on / fx.on glob: '*' spans, literals anchor at both ends
  str = String(str); if (pat === '*') return true;
  const parts = pat.split('*'); if (parts.length === 1) return str === pat;
  let pos = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; if (!p) continue;
    const at = str.indexOf(p, pos); if (at < 0 || (i === 0 && at !== 0)) return false;
    pos = at + p.length;
  }
  return !parts[parts.length - 1] || pos === str.length;
}
let __hudLogN = __busState.log ? __busState.log.length : 0, __hudT0 = -1;
function __syncHud(t, incoming) {
  if (__hudT0 < 0) __hudT0 = t || 0;${gated ? `
  for (const g of __hudGated) {
    g.el.classList.toggle('moj-off', !__hudOn(g.w));
    const st = g.w.id ? __UI_STATES[__busState.vars['ui-' + g.w.id + '-state']] : null;
    if (st) g.el.dataset.st = st; else delete g.el.dataset.st;
  }` : ''}
  for (const h of __hudEls) {
    const raw = __busState.vars[h.w.var], n = raw != null ? raw : 0;
    if (h.fill) {
      const mx = typeof h.w.max === 'string' ? (__busState.vars[h.w.max] || 0) : h.w.max;
      const pct = mx > 0 ? Math.max(0, Math.min(1, n / mx)) : 0;
      h.fill.style.width = (pct * 100).toFixed(1) + '%'; h.val.textContent = Math.ceil(n) + '/' + Math.ceil(mx);
    } else h.val.textContent = h.w.as === 'clock' ? __hudClock(n) : ${starred ? `h.w.as === 'stars' ? '\u2605'.repeat(Math.max(0, Math.min(h.w.max, Math.round(n)))) + '\u2606'.repeat(Math.max(0, h.w.max - Math.max(0, Math.min(h.w.max, Math.round(n))))) : ` : ''}String(n);
  }
  const log = __busState.log || [];
  if (log.length < __hudLogN) __hudLogN = 0;
  for (let i = __hudLogN; i < log.length; i++) {
    const ev = log[i]; if (!ev || !ev.type) continue;
    for (const b of __hudBanners) if (__hudGlob(ev.type, b.w.on)${on('b.w')}) { b.el.textContent = __hudSubst(b.w.text); b.el.classList.remove('moj-hidden'); b.until = (t || 0) + b.w.ttl * 1000; }${titled ? `
    for (const tt of __hudTitles) if (__hudGlob(ev.type, tt.w.on)${on('tt.w')}) __ttFire(tt, __hudSubst(tt.w.text), t);` : ''}
    for (const tw of __hudToasts) if (tw.w.on && __hudGlob(ev.type, tw.w.on)${on('tw.w')}) {
      let src = null; const inc = incoming || [];   // the firing event's fields: the last incoming of that type this frame
      for (let k = inc.length - 1; k >= 0; k--) if (inc[k] && inc[k].type === ev.type) { src = inc[k]; break; }
      __hudToast(tw, __hudSubst(tw.w.text, { event: src || {} }), t, 0);
    }
  }
  __hudLogN = log.length;
  for (const tw of __hudToasts) if (tw.w.var) {   // the var toast: fires on change, seeds silently on the first frame
    const raw = __busState.vars[tw.w.var], v = typeof raw === 'number' ? raw : 0;
    if (tw.prev === null) tw.prev = v;
    else if (v !== tw.prev) { const d = v - tw.prev; tw.prev = v; ${gated ? 'if (__hudOn(tw.w)) ' : ''}__hudToast(tw, __hudSubst(tw.w.text, { delta: fmtDelta(d), value: v }), t, d < 0 ? -1 : 1); }
  }
  for (let i = __hudLive.length - 1; i >= 0; i--) {   // rise + fade on the frame clock, reap past ttl
    const l = __hudLive[i], p = Math.min(1, ((t || 0) - l.born) / (l.until - l.born || 1));
    if (p >= 1) { l.el.remove(); l.tw.n--; __hudLive.splice(i, 1); continue; }
    l.el.style.opacity = String(1 - p * p); l.el.style.transform = 'translateY(' + (-__TOAST_RISE * p).toFixed(1) + 'px)';
  }
  for (const b of __hudBanners) if (b.until && (t || 0) >= b.until) { b.el.classList.add('moj-hidden'); b.until = 0; }
  for (const l of __hudTimed) if (l.until >= 0 && (t || 0) - __hudT0 >= l.until) { l.el.classList.add('moj-hidden'); l.until = -1; }${titled ? `
  __ttStep(t || 0);` : ''}
}${titled ? titleScript(titles, { register: juice, material: widgets.some((w) => w.kind === 'title' && w.material), block: widgets.some((w) => w.kind === 'title' && w.block) }) : ''}`;
}

// In-page script: the EVENTS channel — the in-world bus (event-bus.plan.md). This is the MEMBRANE
// between mechanism and policy: the physics step emits physical FACTS (contact / rest), the bus
// assigns MEANING via declarative reactions + scope-keyed sequences, and the result is reflected
// onto marker meshes. Compute is truth, render is a projection of it — by the time __syncBus runs,
// the reaction has already decided what happened; the mesh just shows the foregone conclusion.
//
// Single source of truth: the reducer is the SAME code as the node module event-bus.js, emitted via
// buildBus.toString() — no second, drifting browser copy (same discipline as physics/controllable).
// Determinism: deriveEvents is EDGE-TRIGGERED off the integrator's per-step detections, and the first
// frame seeds dt 0 (frame zero → no events), so a frozen still / ?t render is the initial condition.
// Reaction VERBS reflected here are the non-physics ones — spawn (a marker appears), toggle (.on →
// mesh visibility), move (reposition). Reaching back INTO physics (impulse on a body) is Phase 5b.
export function eventsChannelScript(events0, { timedDelivery = false, current = false, fxDay = null, rollItems = false, facts: factsAsked = false, questMana = null, manaShared = null } = {}) {
  // the style floor (`fxStyle`, scene/effect-style.js): every beam and explosion raised to it before the page reads them;
  // a composed one (juice-style.js: the game's register and its game type's time) at its own numbers
  const fxs = events0 && events0.fxStyle;
  const floor = fxs && typeof fxs === 'object' ? juiceFloor(fxs) : null;
  const events = fxs === true ? styleEvents(events0) : floor ? styleEvents(events0, floor) : events0;
  // (a cue's screen effects, playscape/ui/cues.js: the page's screen layer, only where its vars are)
  const screenFx = screenFxOn(events), warnOn = warningOn(events);
  // on the flow (rupa-vayo, a composed floor's `flow`): the world's bursts go off as the flow's blast, its air the world's wind
  const flowBlast = floor && floor.flow ? styleExplosion(EXPLOSIONS.blast, 'blast', floor) : null;
  const { widgets } = normalizeHud(events.hud, { register: events.register });   // the title rows dressed by the play direction's register
  const menus = Array.isArray(events.menus) && events.menus.length ? events.menus : null;
  const cast = events.cast === true;   // the world's cues reach its characters (cast ops down, their happenings up)
  // the characters' happenings are read (a hit counts there too; and a page whose audio hears them asks, `facts`)
  const facts = cast || listensForHits(events) || factsAsked;
  const stats = !!(events.stats && typeof events.stats === 'object');   // play.stats: the stats kernel takes its ops off the ctrl queue
  const uses = usesOf(events.sources);   // usable places (a cue's use): the reach prompt and the interact press
  const reach = Object.keys(uses).length ? reachScript(uses) : '';
  const seatUses = seatUsesOf(events.sources), seatReach = Object.keys(seatUses).length ? seatReachScript(seatUses) : '';   // seats 2 … their own places (a seated shift)
  // (a contest of the seats' presses, mechanics.js mash: the bus hears each seat's `press:<n>`, sent by the seats' own reads)
  const presses = (events.reactions || []).some((r) => r && typeof r.on === 'string' && /^press:[1-4]$/.test(r.on));
  // the statuses its cues put on the cast, drawn on their bodies in their looks; and those its bodies are born under
  const els = [...(cast ? statusElements(events) : []), ...(Array.isArray(events.born) ? events.born : [])].filter((n, i, a) => a.indexOf(n) === i);
  const trs0 = cast ? transitKinds(events) : [];   // how its cast comes and goes (spawn / vanish with, transfigure)
  // and how its downed bodies go (`vanish`, the fades the world-scene lays: gameworld/vanish.js), cast or not
  const trs1 = Array.isArray(events.vanish) ? [...trs0, ...events.vanish.filter((k) => FADE_KINDS.includes(k) && !trs0.includes(k))] : trs0;
  // and how a summoner's summons arrive (`arrive`, the transits its call lays: worlds/controllable/summon.js)
  const trs = Array.isArray(events.arrive) ? [...trs1, ...events.arrive.filter((k) => !trs1.includes(k))] : trs1;
  const mos0 = cast ? momentKinds(events) : [];   // the moments its cues put down (a puff's kinds, the camera's shake)
  const mos = flowBlast && !mos0.includes('explosion') ? [...mos0, 'explosion'] : mos0;
  const bms = cast ? beamSpecs(events) : [];   // the attacks its cast fires
  // the effect light (`fxLight`, scene/effect-light.js): what its beams and moments throw on the world. Absent ⇒ none
  // the effect rim (a composed floor's `rim`, scene/effect-rim.js): the characters lit at their edges by the same lights, so
  // it gathers them even where the world is not lit by them
  const rimOn = !!(cast && events.rim && events.rim.k > 0) && (mos.length > 0 || bms.length > 0);
  const fxl = (events.fxLight === true || rimOn) && (mos.length > 0 || bms.length > 0);
  // a weapon's swing trail (a composed floor's `trail`, trail-channel.js): the characters' hands watched for a blade's tip
  const trailOn = !!(cast && events.trail && events.trail.life > 0);
  // a composed style floor's drawings a second on the moments it styled (a puff's spec, a beam's impact, a battle's)
  const fpsOf = (X) => !!(X && X.fps), rpgBeams = Object.values((events.rpg && events.rpg.juice && events.rpg.juice.fx && events.rpg.juice.fx.beams) || {});
  const mfps = (flowBlast && !!flowBlast.fps) || mos.length > 0 && ((events.reactions || []).some((r) => r && (r.op === 'puff' ? fpsOf(r.spec) : r.op === 'beam' && r.spec ? fpsOf(r.spec.impactSpec) : false)) || rpgBeams.some((B) => fpsOf(B.impactSpec)));
  // and its cel glyphs (a cel look's flat puffs and bands)
  const celOf = (X) => !!(X && Array.isArray(X.parts) && X.parts.some((p) => CEL_GLYPHS.includes(p.glyph)));
  const mcel = (flowBlast && celOf(flowBlast)) || mos.length > 0 && ((events.reactions || []).some((r) => r && (r.op === 'puff' ? celOf(r.spec) : r.op === 'beam' && r.spec ? celOf(r.spec.impactSpec) : false)) || rpgBeams.some((B) => celOf(B.impactSpec)));
  // and its auras (a cel look's blast drawn as spirit onions)
  const auraOf = (X) => !!(X && X.aura);
  const maura = mos.length > 0 && ((events.reactions || []).some((r) => r && (r.op === 'puff' ? auraOf(r.spec) : r.op === 'beam' && r.spec ? auraOf(r.spec.impactSpec) : false)) || rpgBeams.some((B) => auraOf(B.impactSpec)));
  // and a fidelity's: its voxel glyph, its light's pool, its bloom (scene/juice-style.js JUICE_FIDELITIES)
  const usesX = (test) => mos.length > 0 && ((events.reactions || []).some((r) => r && (r.op === 'puff' ? test(r.spec) : r.op === 'beam' && r.spec ? test(r.spec.impactSpec) || test(r.spec) : false)) || rpgBeams.some((B) => test(B.impactSpec)));
  const mvox = usesX((X) => !!(X && ((Array.isArray(X.parts) && X.parts.some((p) => VOXEL_GLYPHS.includes(p.glyph))) || (X.sparks && VOXEL_GLYPHS.includes(X.sparks.glyph)))));
  const mpool = !!(flowBlast && flowBlast.pool) || usesX((X) => !!(X && X.pool)), mbloom = !!(flowBlast && flowBlast.bloom) || usesX((X) => !!(X && X.bloom));
  const moments = mos.length ? momentScript(mos, { fx: fxl, ...(mfps ? { fps: true } : {}), ...(mcel ? { cel: true } : {}), ...(maura ? { aura: true } : {}), ...(mvox ? { voxel: true } : {}), ...(mpool ? { pool: true } : {}), ...(mbloom ? { bloom: true } : {}), ...(floor && floor.flow ? { flow: { wind: events.flowWind || [0, 0], blast: flowBlast } } : {}) }) : '';
  const beams = bms.length ? beamScript(bms, { fx: fxl }) : '';
  // and its destroyed bodies (`wreck`, a downed body's destruction the world-scene lays: wreck-channel.js), cast or not
  const wreck = events.wreck === true, layer0 = events.layer0 === true;   // (and its layer-0 foes: their looks on the body they wear now, docs/foes.md)
  const status = els.length || trs.length || wreck ? statusScript(Object.fromEntries(els.filter((n) => events.looks && events.looks[n]).map((n) => [n, events.looks[n]])), trs, { current, ...(wreck ? { wreck } : {}), ...(layer0 ? { layer0 } : {}), ...(floor && floor.flow ? { flow: { wind: events.flowWind || [0, 0] } } : {}) }) : '';
  const scenes = Array.isArray(events.scenes) && events.scenes.length > 0;   // play.scenes: the runner, the bars, the box
  const quests = Array.isArray(events.quests) && events.quests.length > 0;   // play.quests: the journal
  const library = Array.isArray(events.library) && events.library.length > 0;   // play.library: the shelf and its reader
  const rpg = !!(events.rpg && typeof events.rpg === 'object');   // play.rpg: party battles and the party menu
  const minigames = !!(events.minigames && typeof events.minigames === 'object');   // play.minigames: the games inside the game
  // the carved titles (events.titles, game/title-carve.js): the glyph atlas rides its own constant in the title channel, not
  // the bus's EVENTS; the letters are baked in the composed floor's register (anime unless the floor says western)
  const { titles = null, ...evPage } = events;
  const hiddenMarkers = (events.entities || []).filter((e) => e?.marker === false).map((e) => e.id);
  const juiceRegister = titles && titles.register === 'western' ? 'western' : fxs && typeof fxs === 'object' && fxs.register === 'western' ? 'western' : 'anime';
  const hudBlock = widgets.length || menus ? hudScript(widgets, events.style, events.register, menus, titles, juiceRegister, events.look ?? null) + (menus ? menuScript(menus) : '') : 'function __syncHud() {}';
  return `
const EVENTS = ${safeJson(titles ? evPage : events)};
const __BUS = (${buildBus.toString()})();
const __busState = __BUS.createBusState(EVENTS, EVENTS.entities || []);${stats ? `
const __STATS = (${buildStats.toString()})();   // levels, resources, purchases, epochs, tech ranks; scalings on the cast's ops` : ''}
const __SOURCES = EVENTS.sources || [];${rollItems ? `
// a level's ROLL may leave some of its pickups out (worlds/controllable/roll.js items): an unlaid one's zone leaves the
// sources (nothing is found where it would have lain) and its marker is off. Taken at once if the roll came first.
window.__mojUnlay = function (zones) {
  const gone = {};
  for (const z of zones || []) gone[z] = true;
  for (let k = __SOURCES.length - 1; k >= 0; k--) if (__SOURCES[k] && __SOURCES[k].type === 'zone' && gone[__SOURCES[k].zone]) __SOURCES.splice(k, 1);
  for (const e of __busState.entities) if (gone[e.id]) e.on = false;
};
if (window.__mojUnlaid) window.__mojUnlay(window.__mojUnlaid);` : ''}
// INPUT as a source (the 4th, beside physics facts / timers / watches): bind key/pointer to a bus
// event. Listeners push onto a queue drained each frame, so a conceptual world is clickable.
const __inputQueue = [];${presses ? `
window.__mojPresses = true;   // (the seats' presses wanted: controllable/index.js __withSeats sends press:<n>)` : ''}
const __markerMeshes = {};        // bus entity id → mesh (spawn/toggle/move reflect onto these)
const __MARKER_COLOR = 0x7ad1ff;
const __pickRay = new THREE.Raycaster();
const __pickNdc = new THREE.Vector2();
// raycast the VISIBLE marker meshes under the pointer; return the nearest entity id, or null.
function __pickEntity(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  __pickNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  __pickNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  __pickRay.setFromCamera(__pickNdc, camera);
  const meshes = Object.values(__markerMeshes).filter((m) => m.visible);
  const hits = __pickRay.intersectObjects(meshes, false);
  return hits.length ? hits[0].object.__entityId : null;
}
// 'fire' is a line-of-sight laser. By DEFAULT it shoots CAMERA-forward (first-person: crosshair =
// screen-center). With a "from" entity id on the input it shoots from that CONTROLLABLE entity's OWN
// line of sight — origin at its head (transform + "eye" height, default 1.4), direction along its
// heading/pitch — so a THIRD-PERSON character aims where IT faces, not where the camera looks. Either
// way it raycasts ALL scene geometry and takes the NEAREST hit, so walls/obstacles occlude for free.
function __shotRay(inp) {                                            // → { origin, dir } or null
  if (inp && inp.from) {
    const ctrl = window.__mojCtrl && window.__mojCtrl.world;
    const e = ctrl && ctrl.byId ? ctrl.byId[inp.from] : null;
    if (!e) return null;
    const p = e.transform.pos, h = e.transform.heading || 0, pit = inp.level ? 0 : (e.transform.pitch || 0);   // level → pure-yaw aim
    const eye = inp.eye != null ? inp.eye : 1.4;
    return { origin: new THREE.Vector3(p[0], p[1], p[2] + eye), dir: new THREE.Vector3(Math.cos(pit) * Math.cos(h), Math.cos(pit) * Math.sin(h), Math.sin(pit)).normalize() };
  }
  return { origin: camera.position.clone(), dir: camera.getWorldDirection(new THREE.Vector3()) };
}
// nearest scene intersection along a ray, started slightly IN FRONT of the origin so a character never
// shoots its own body. Returns { start, hit } (hit is the THREE intersection, or null on a miss).
function __rayHit(ray) {
  const start = ray.origin.clone().add(ray.dir.clone().multiplyScalar(0.6));
  __pickRay.set(start, ray.dir);
  const hits = __pickRay.intersectObjects(scene.children, true);    // recursive: walls/obstacles occlude
  return { start, hit: hits.length ? hits[0] : null };
}
// a brief laser BEAM from the muzzle to where the shot landed (a marker, a wall, or far). A pure
// visual flash OUTSIDE the bus (no determinism impact — the timeout/render is not the tick).
let __beam = null;
function __laserFlash(from, to) {
  if (!__beam) { __beam = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff5a4d, transparent: true, opacity: 0.9 })); __beam.frustumCulled = false; scene.add(__beam); }
  __beam.geometry.setFromPoints([from, to]);
  __beam.visible = true;
  clearTimeout(__beam.__t); __beam.__t = setTimeout(() => { if (__beam) __beam.visible = false; }, 90);
}
// aim SIGHT: a fixed screen-center reticle for CAMERA-fire; a world-space dot at the character's
// line-of-sight point for from-fire (updated each frame in stepEvents so you SEE where it aims).
const __fireInputs = (EVENTS.inputs || []).filter((i) => i && i.on === 'fire');
if (__fireInputs.some((i) => !i.from)) {
  const __sight = document.createElement('div');
  __sight.style.cssText = 'position:fixed;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#ff5a4d;box-shadow:0 0 8px 2px rgba(255,90,77,.85),0 0 0 1px rgba(255,255,255,.55);pointer-events:none;z-index:11';
  document.body.appendChild(__sight);
}
const __losInput = __fireInputs.find((i) => i.from);
let __aimDot = null;
if (__losInput) { __aimDot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe000 })); __aimDot.frustumCulled = false; scene.add(__aimDot); }   // bright yellow reticle, distinct from red targets
function __updateAim() {   // park the aim dot where the character is looking (nearest hit, or far along the ray)
  if (!__aimDot || !__losInput) return;
  const ray = __shotRay(__losInput); if (!ray) return;
  const { start, hit } = __rayHit(ray);
  __aimDot.position.copy(hit ? hit.point : start.clone().add(ray.dir.clone().multiplyScalar(40)));
}
(EVENTS.inputs || []).forEach((inp) => {
  if (!inp || !inp.emit) return;
  if (inp.on === 'key') window.addEventListener('keydown', (ev) => { if ((inp.once && ev.repeat) || (inp.key && ev.key !== inp.key)) return; __inputQueue.push(Object.assign({}, inp.emit)); });
  else if (inp.on === 'pointer') renderer.domElement.addEventListener('pointerdown', () => __inputQueue.push(Object.assign({}, inp.emit)));
  // 'pick' raycasts the marker the pointer is over and stamps its id into the event (default 'target').
  else if (inp.on === 'pick') renderer.domElement.addEventListener('pointerdown', (ev) => {
    const id = __pickEntity(ev);
    if (id == null) return;                     // a miss is no deed — score stays tied to a real hit
    const e = Object.assign({}, inp.emit); e[inp.into || 'target'] = id; __inputQueue.push(e);
  });
  // 'fire' is the LOS laser (left-click): raycast camera-forward, flash a beam to wherever it landed,
  // and stamp the hit target. An occluded or missed shot flashes but is no deed — same "score stays
  // tied to a real hit" discipline as pick.
  else if (inp.on === 'fire') renderer.domElement.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;                // left-click only
    const ray = __shotRay(inp); if (!ray) return;
    const { start, hit } = __rayHit(ray);
    __laserFlash(start, hit ? hit.point : start.clone().add(ray.dir.clone().multiplyScalar(100)));   // beam, hit or miss
    const id = hit && hit.object.__entityId != null ? hit.object.__entityId : null;
    if (id == null) return;
    const e = Object.assign({}, inp.emit); e[inp.into || 'target'] = id; __inputQueue.push(e);
  });
});
function __ensureMarker(e) {
  if (__markerMeshes[e.id]) return __markerMeshes[e.id];
  // a SEAL that knows its doorway's facing (game/wave-gauntlet.js: the way back into the room): a barrier across the
  // doorway, a veil of its colour glowing from the floor and fading up, breathing; any other marker, its sphere
  if (e.type === 'seal' && Array.isArray(e.facing)) {
    const W = Number.isFinite(e.w) ? e.w : 2.8, H = Number.isFinite(e.h) ? e.h : 3.4, col = new THREE.Color(e.color != null ? e.color : '#7a1f1a').multiplyScalar(2.2);
    const U = { uC: { value: col }, uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uC; uniform float uT; varying vec2 vU; void main() { float edge = smoothstep(0.0, 0.08, vU.x) * smoothstep(1.0, 0.92, vU.x); float up = pow(1.0 - vU.y, 1.6); float vein = 0.5 + 0.5 * sin(vU.y * 26.0 - uT * 3.0 + sin(vU.x * 9.0 + uT) * 1.5); float a = edge * (0.18 + 0.5 * up) * (0.75 + 0.25 * sin(uT * 2.4)) * (0.7 + 0.3 * vein); gl_FragColor = vec4(uC * a, a); }' });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
    // (the plane stood up across the doorway: its face along the way in, its foot on the floor)
    mesh.geometry.rotateX(Math.PI / 2); mesh.geometry.translate(0, 0, H / 2);
    mesh.rotation.z = Math.atan2(e.facing[1], e.facing[0]) + Math.PI / 2;
    mesh.onBeforeRender = () => { U.uT.value = performance.now() / 1000; };
    mesh.__entityId = e.id; mesh.renderOrder = 2; scene.add(mesh); __markerMeshes[e.id] = mesh;
    return mesh;
  }
  const r = Number.isFinite(e.radius) ? e.radius : 0.4;
  const col = e.color != null ? new THREE.Color(e.color) : new THREE.Color(__MARKER_COLOR);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), new THREE.MeshBasicMaterial({ color: col }));
  mesh.__entityId = e.id;
  scene.add(mesh);
  __markerMeshes[e.id] = mesh;
  return mesh;
}
${hudBlock}${reach}${seatReach}${status}${fxl ? fxLightScript({ ...(fxDay == null ? {} : { day: fxDay }), ...(events.fxLight === true ? {} : { world: false }), ...(events.rim || events.trail ? { blows: true } : {}) }) : ''}${rimOn ? rimScript(events.rim) : ''}${trailOn ? swingTrailScript(events.trail) : ''}${moments}${beams}
// Read-only projection of bus ENTITY state onto meshes. The bus decides WHAT is true; this shows it.
// Physics body PROXIES (Phase 5b link) are skipped — they already render via the physics channel.
${hiddenMarkers.length ? 'const __hiddenMarkers = new Set(' + safeJson(hiddenMarkers) + ');\n' : ''}function __syncBus() {
  for (const e of __busState.entities) {
    if (__busState._linked && __busState._linked[e.id]) continue;${hiddenMarkers.length ? '\n    if (__hiddenMarkers.has(e.id)) continue;' : ''}
    const m = __ensureMarker(e);
    m.position.set(e.position[0], e.position[1], e.position[2]);
    m.visible = e.on !== false;   // toggle flips .on → hide/show; default shown
  }
}
// Phase 5b bridge: register physics bodies so reactions can impulse/move them, then seed any
// one-shot startup events (e.g. arming a rig saga). Runs once, before the loop (physics block ran
// first, so window.__mojSim is already present).
if (window.__mojSim) __BUS.linkPhysics(__busState, window.__mojSim.state);
if (EVENTS.initial) __BUS.processEvents(__busState, EVENTS.initial);
let __busPrev, __busPrevT = 0, __zonePrev;${facts ? ' let __castPrev;' : ''}
${timedDelivery ? `// Keep the delivery clock and control legend at zero while the shell preloads and the player reads.
let __departure, __departedAt;
` : ''}stepEvents = (t) => {${timedDelivery ? `
  if (__departedAt === undefined) {
    const world = window.__mojCtrl?.world;
    const pos = world?.byId[world.pilotId]?.transform.pos;
    if (pos && (!__departure || window.__mojWaitInit)) __departure = pos.slice(0, 2);
    if (!window.__mojWaitInit && pos && Math.hypot(pos[0] - __departure[0], pos[1] - __departure[1]) > 0.05) {
      __departedAt = t;
      window.__mojBus.waitingForWalk = false;
    }
  }
  t = __departedAt === undefined ? 0 : t - __departedAt;` : ''}
  const dtSec = __busPrevT && !window.__mojFreeze ? Math.min((t - __busPrevT) / 1000, 0.05) : 0; __busPrevT = t;  // frame 0 → dt 0; a menu up stops the clock
  if (window.__mojSim) __BUS.syncFromBodies(__busState, window.__mojSim.state);   // fresh body reads
  const incoming = [];
  while (__inputQueue.length) incoming.push(__inputQueue.shift());   // input → bus events this frame
  if (window.__mojSim) {            // physics FACTS → events (edge-triggered), only if physics is live
    const d = __BUS.deriveEvents(window.__mojSim.state, __busPrev, __SOURCES);
    __busPrev = d.prev;
    for (const ev of d.events) incoming.push(ev);
  }
  if (window.__mojCtrl) {           // ZONE FACTS → enter/exit events for the walking player (M0-pre)
    const z = __BUS.deriveZoneEvents(window.__mojCtrl.world.entities, __zonePrev, __SOURCES);
    __zonePrev = z.prev;
    for (const ev of z.events) incoming.push(ev);${reach ? `
    __stepReach(z.events, incoming);` : ''}${seatReach ? `
    __stepSeatReach(z.events, incoming);` : ''}
  }${facts ? `
  if (window.__mojCtrl && window.__mojCtrl.facts) {   // CAST FACTS → down / gone / spawned / arrive / stuck / hit:<id>
    const c = window.__mojCtrl.facts(__castPrev);
    __castPrev = c.prev;
    for (const ev of c.events) incoming.push(ev);
  }` : ''}
  if (incoming.length) __BUS.processEvents(__busState, incoming);
  __watchFix();                                      // conceptual predicates (vars/entities/counts)
  const ticks = __BUS.tickTimers(__busState, dtSec); // recurring world heartbeats (spawners, countdowns)
  if (ticks.length) __BUS.processEvents(__busState, ticks);
  const timed = __BUS.stepTime(__busState, dtSec);   // one-shot sequence awaits
  if (timed.length) __BUS.processEvents(__busState, timed);
  __watchFix();                                      // re-check after timer effects settle
  if (window.__mojSim) __BUS.syncToBodies(__busState, window.__mojSim.state);     // apply impulse/move back
${stats ? '  if (window.__mojCtrl) __STATS.applyBodies(__busState, window.__mojCtrl.world);   // stats bound to bodies (hpMax, speed)\n' : ''}  if (window.__mojCtrl) __BUS.syncToCtrl(__busState, window.__mojCtrl.world.entities${cast ? ', window.__mojCtrl.cast' : ''}); // apply respawn/teleport warps${cast ? ' + cast ops' : ''}
  __syncBus(); __syncHud(t, incoming);${screenFx ? ' __stepScreen();' : ''}${warnOn ? ' __stepWarning();' : ''}${menus ? ' __syncMenus();' : ''}${status ? ' __stepStatus();' : ''}${moments ? ' __stepMoments();' : ''}${beams ? ' __stepBeams();' : ''}${fxl ? ' __stepFxLight();' : ''}${rimOn ? ' __stepRim();' : ''}${trailOn ? ' __stepSwing();' : ''}${scenes ? ' __stepScenes(dtSec);' : ''}${quests ? ' __stepQuests(dtSec);' : ''}${library ? ' __stepLibrary(dtSec);' : ''}${rpg ? ' __stepRpg(t);' : ''}${minigames ? ' __stepMinigames(t);' : ''} __updateAim();
};
// loop watches→reactions to a fixed point so a reaction's var write can trip a watch the same frame.
function __watchFix() { let g = 0; while (g++ < 8) { ${stats ? 'const st = __STATS.step(EVENTS.stats, __busState); if (st.length) __BUS.processEvents(__busState, st); ' : ''}const w = __BUS.watchEvents(__busState); if (!w.length${stats ? ' && !st.length' : ''}) break; __BUS.processEvents(__busState, w); } }
window.__mojBus = { ${timedDelivery ? 'waitingForWalk: true, ' : ''}bus: __BUS, state: __busState, markers: __markerMeshes, sync: __syncBus };${screenFx ? screenFxScript() : ''}${warnOn ? warningScript() : ''}${widgets.some((w) => w.kind === 'button' && w.press) || (events.reactions || []).some((r) => r && typeof r.on === 'string' && (r.on.startsWith('app:') || r.on.startsWith('mayhem:'))) ? `
// a HUD button pressed (a level's button row, drawn here or by the mana-ui HUD): its event on the bus this frame
window.__mojBus.press = function (type) { __inputQueue.push({ type: String(type) }); };` : ''}${scenes ? sceneScript({ breakup: events.scenes.some(s => s.beats.some(b => b.shot?.breakup)), takes: sceneTakesOn(events.scenes), tempo: sceneTempoOn(events.scenes), voices: sceneVoicesOn(events) }) : ''}${quests ? questScript(questMana ? { mana: questMana, ...(manaShared ? { shared: manaShared } : {}) } : {}) : ''}${library ? libraryScript() : ''}${minigames ? minigameScript(events.minigames) : ''}${rpg ? rpgScript(events.rpg) : ''}`;
}

