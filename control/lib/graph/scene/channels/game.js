import { CONTRACT_VERSION as GAME_CONTRACT_VERSION, MSG_INIT as GAME_MSG_INIT, MSG_HOLD as GAME_MSG_HOLD, MSG_OUTCOME as GAME_MSG_OUTCOME, MSG_READY as GAME_MSG_READY, MSG_DOOR as GAME_MSG_DOOR, MSG_SAVE as GAME_MSG_SAVE, MSG_SHOWN as GAME_MSG_SHOWN, MSG_CARD_DONE as GAME_MSG_CARD_DONE, MSG_SCENE_END as GAME_MSG_SCENE_END, MSG_LOADING as GAME_MSG_LOADING } from '../../game/level-contract.js';
import { FONTS } from '../../game/hud-widgets.js';
import { safeJson } from '../emit-util.js';
import { openingScript, resultsScript } from './game-screens.js';

// game channel (game-metacontext.plan.md): the level-contract bridge. Emitted when the payload
// carries `game` — a LEVEL is a pure function (params, seed, ticks) → outcome envelope, and this
// block is its I/O surface. Params arrive from a hosting game shell via versioned postMessage
// (level posts game-ready, shell replies game-init); with no shell — opened standalone, or a
// capture run — the contract's presets.default feeds the level so it stays playable/auditable.
// ONE envelope leaves per session via __mojGame.end(); in a shell it posts game-outcome, always
// it lands on __mojGame.envelope so capture probes can assert it (the completability audit).
// The store lives in the shell, never here. Emitted in capture runs too (unlike audio): the
// bridge is inert I/O there — no DOM, no messaging — but the envelope must be observable.
/**
 * THE GRACE a hosted level gives its shell before it starts on its presets: `wait` ms in which the shell COULD have
 * answered. A shell in the same window shares the level's thread, so while the level builds its world the shell can
 * neither hear `game-ready` nor have its `game-init` delivered; time the thread was busy is no time the shell had. The
 * wait is counted in ticks, and a tick that fires late (the thread was busy through it) counts for nothing, so an
 * answer queued behind the level's own build is always heard before the presets run in its place. (Counted on the clock
 * alone, a build that ended near the 1.5 s mark started the level on its presets and seed 1 with the shell's answer
 * still queued: the game's params and its seed were dropped.) Import-free: the page runs this source.
 *
 *   awaitShell({ started, fallback, wait?, tick?, slack?, now?, later? })   now, later: the clock and the timer (tests)
 */
export function awaitShell({ started, fallback, wait = 1500, tick = 100, slack = 50, now = () => performance.now(), later = (fn, ms) => setTimeout(fn, ms) }) {
  let had = 0;
  (function next(due) {
    later(() => {
      if (started()) return;
      if (now() - due <= slack) had += tick;
      if (had >= wait) fallback(); else next(now() + tick);
    }, tick);
  })(now() + tick);
}

import { rankOf, levelRank } from '../../game/rank.js';
/** When a level is WARM, so the shell's veil lifts (MSG_SHOWN): `frames` frames in a row each no slower than `ratio` ×
 *  the quickest of them plus `slack` ms (steady, whatever the machine's own speed); at the latest `most` ms after its
 *  first frame. A land that has not drawn (form-land.js `__formReady` false: its grass still being placed) holds it, up to
 *  `landMost` ms. The shell is told it is warming up from that first frame (MSG_LOADING at `progress`). */
export const GAME_WARM = Object.freeze({ frames: 8, ratio: 2, slack: 20, most: 20000, landMost: 60000, progress: 95 });
// (inlined by its source: the page's own frames watched until they steady, then the shell told)
export function warmWatch(W) {
  const say = (m) => { try { window.parent.postMessage(m, '*'); } catch (e) { /* opaque parent */ } };
  let t0 = null, last = null;
  const D = [];
  const tick = (t) => {
    if (t0 === null) { t0 = t; say({ moj: W.loading, progress: W.progress, step: 'warming up' }); }
    if (last !== null) { D.push(t - last); if (D.length > W.frames) D.shift(); }
    last = t;
    // (a land still placing its grass, form-land.js __formReady, is not warm however steady its frames: up to landMost;
    // nor a page whose shaders are still being built ahead, its frames not drawn, scene-three.js __mojLoop)
    const land = window.__formReady !== false && window.__mojCompiling !== true;
    if ((land && ((D.length === W.frames && Math.max(...D) <= W.ratio * Math.min(...D) + W.slack) || t - t0 > W.most)) || t - t0 > W.landMost) { say({ moj: W.shown }); return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
export function gameChannelScript(game, { shownOnStart = false, deliveryParcels = 0 } = {}) {
  // a level left by one of several named exits (reach-exit `exit`, on `{ end, exit }`): only then does the envelope carry
  // `exit`, so a level without one keeps its bytes
  const exits = !!(game && game.on && Object.values(game.on).some((a) => a && typeof a.exit === 'string'));
  // the numbers it keeps (game.keep: a score, a time), read off the bus at the end and sent as stats.kept: only then
  const keeps = !!(game && Array.isArray(game.keep) && game.keep.length);
  // an emit that names its event ({event}: a broken block's broke:<id> kept as a flag of that name): only then
  const named = !!(game && game.on && Object.values(game.on).some((a) => a && a.emit && Object.values(a.emit).some((v) => v === '{event}')));
  // a level that is ranked (game.rank: { par? }, game/rank.js): as it is won, the rank and its figures join its stats;
  // only then
  const ranks = !!(game && game.rank && typeof game.rank === 'object');
  return `
// ---- game channel (level contract bridge, opt-in) ----
${ranks ? `${rankOf.toString()}
const __levelRank = ${levelRank.toString()};
` : ''}const __GAME = ${safeJson(game)};
(function () {${resultsScript()}${game && game.opening ? openingScript() : ''}
  const __CV = ${GAME_CONTRACT_VERSION};
  // the style tokens (hud-widgets.js) a hosting shell sends beside game-init: set as --moj-* vars
  // on the root so the HUD widgets and the result card adopt the game's skin. Hex-only, re-guarded
  // here so a shell (or a hand-poked frame) can never inject into a CSS context.
  const __FONTS = ${safeJson(FONTS)};
  const __HEX = /^#[0-9a-fA-F]{3,8}$/;
  function __rgba(hex) { let h = hex.slice(1); if (h.length < 6) h = h.split('').map((c) => c + c).join(''); return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',.72)'; }
  function __applyStyle(tk) {
    if (!tk || typeof tk !== 'object') return;
    const rs = document.documentElement.style;
    for (const k of ['accent', 'accent2', 'ink', 'bg', 'panel', 'line']) {
      if (typeof tk[k] === 'string' && __HEX.test(tk[k])) { rs.setProperty('--moj-' + k, tk[k]); if (k === 'panel') rs.setProperty('--moj-panel-a', __rgba(tk[k])); }
    }
    if (typeof tk.font === 'string' && __FONTS[tk.font]) rs.setProperty('--moj-font', __FONTS[tk.font]);
  }
  const hosted = (function () { try { return window.parent && window.parent !== window; } catch (e) { return false; } })();
  const capture = _capture;
  const st = { params: null, seed: 1, started: false, ended: false, events: [], envelope: null, onStart: [] };
  function start(params, seed) {
    if (st.started) return;
    st.started = true;
    st.params = params || {};
    if (typeof seed === 'number' && isFinite(seed)) st.seed = seed;
    st.onStart.splice(0).forEach((cb) => { try { cb(st.params, st.seed); } catch (e) { console.error('game onStart', e); } });
    // the level is up: its scenes may start (a scene on its start waited for the shell's params)
    window.__mojWaitInit = false;
    // a STAGE: the shell's flow plays a cinematic here (params.__stage: { scene, skip? }); the scene channel plays it and
    // says when it ends. A level with no scenes says so at once, so the flow never waits on it
    const sg = st.params.__stage;
    if (sg && typeof sg.scene === 'string' && sg.scene) {
      if (window.__mojScenes) window.__mojStage = { scene: sg.scene, skip: sg.skip !== false, t: 0, on: false, asked: 0 };
      else if (hosted) { try { window.parent.postMessage({ moj: '${GAME_MSG_SCENE_END}', scene: sg.scene, missing: true }, '*'); } catch (e) { /* opaque parent */ } }
    }
  }
  function emit(ev) { if (!st.ended && ev && typeof ev === 'object' && ev.type) st.events.push(ev); }
  function end(result, stats${exits ? ', exit' : ''}) {
    if (st.ended) return st.envelope;
    // (a scene up as the level is won or lost, a moment at its exit: the level ends as the scene closes, never under it.
    // A moment's zone and the exit's may fire on one frame, the scene up the next: a quarter second's grace first, on a
    // page with scenes. A capture run, the audit's, ends at once)
    if (!capture && window.__mojScenes) {
      if (!st.graced) { st.graced = true; setTimeout(function () { end(result, stats${exits ? ', exit' : ''}); }, 250); return null; }
      if (window.__mojScenes.on()) {
        if (!st.held) st.held = setInterval(function () { if (!window.__mojScenes.on()) { clearInterval(st.held); st.held = null; end(result, stats${exits ? ', exit' : ''}); } }, 150);
        return null;
      }
    }
${game.wins ? `    // (what its win grants, the level's \`wins\`: an operation's reward, its parts; on a success only)
    if ((result || 'success') === 'success' && Array.isArray(__GAME.wins)) for (const w of __GAME.wins) emit(w);
` : ''}    st.ended = true;
    st.envelope = { contractVersion: __CV, levelRef: __GAME.levelRef, seed: st.seed, result: result || 'success', events: st.events.slice() };${exits ? `
    // the way the level was left, when it has several (a map game travels by it)
    if (typeof exit === 'string' && exit) st.envelope.exit = exit;` : ''}
    // optional SCORE payload (additive — validateEnvelope ignores it; shells without a score
    // screen simply never read it): { pilot, rows: [{ id, name, kills, deaths, dmg, shots, hits }] }.
${ranks ? `    // THE RANK (game/rank.js), on a level won: read off the style meter, the world's clock and the par
    if (st.envelope.result === 'success' && window.__mojStyle) {
      const W = window.__mojCtrl && window.__mojCtrl.world, R = __levelRank(window.__mojStyle.now(), W ? W.time : 0, __GAME.rank.par);
      if (R) stats = Object.assign({}, stats, { rank: R.rank, kept: ((stats && stats.kept) || []).concat(R.kept) });
    }
` : ''}    if (stats && typeof stats === 'object') { try { st.envelope.stats = JSON.parse(JSON.stringify(stats)); } catch (e) { /* non-serializable stats are dropped, never fatal */ } }
    if (hosted && !capture) { try { window.parent.postMessage({ moj: '${GAME_MSG_OUTCOME}', envelope: st.envelope }, '*'); } catch (e) { console.error('game outcome post', e); } }
    // the RESULTS (game-screens.js: the end said as a screen, in the level's look; game.complete: false hides it, { text }
    // retitles it)
    if (!capture && __GAME.complete !== false) __mojResults(st.envelope, { hosted });
    // the card read: its time (longer with a table to read), or a press after its first moment; none, at once. The shell's
    // flow goes on to its next screen when it hears it
    if (hosted && !capture) {
      let said = false;
      const done = () => { if (said) return; said = true; try { window.parent.postMessage({ moj: '${GAME_MSG_CARD_DONE}' }, '*'); } catch (e) { /* opaque parent */ } };
      if (__GAME.complete === false) done();
      else {
        setTimeout(done, stats ? 2400 : 1600);
        setTimeout(() => { window.addEventListener('keydown', done, { once: true }); window.addEventListener('pointerdown', done, { once: true }); }, 450);
      }
    }
    return st.envelope;
  }
${game.party && game.party.slice ? `  // THE NAMES THE PLAYER GAVE (the party mechanic's roster, a member renamed: the store's rename, named): the page's
  // lines say them (window.__mojNames, read by the scene channel), and the RPG's menus (its own copy of the roster)
  st.onStart.push(function (params) {
    const s = params && params[__GAME.party.slice], r = (s && s.roster) || {}, N = window.__mojNames = window.__mojNames || {};
    for (const id in r) if (r[id] && r[id].named === true && typeof r[id].name === 'string') N[id] = r[id].name;
  });
` : ''}${game.save ? `  // THE SAVE (game.save: { vars: [prefixes], on: [event prefixes] }, a level that keeps its own progress: the open city).
  // As an event it names passes, what the bus keeps under its prefixes (numbers, none of them nought) goes to the shell;
  // a continue hands it back (params.__resume): set on the bus as the level starts, then 'resumed' raised so what was
  // under way picks up. Standalone, nothing is sent and nothing comes back
  const __SAVE = __GAME.save;
  let __saveN = 0;
  function __keeps() { const B = window.__mojBus, V = B && B.state && B.state.vars, out = {}; if (!V) return out; for (const k in V) if (typeof V[k] === 'number' && V[k] !== 0 && __SAVE.vars.some(function (p) { return k.indexOf(p) === 0; })) out[k] = V[k]; return out; }
  if (hosted && !capture) setInterval(function () {
    const B = window.__mojBus, L = B && B.state && B.state.log;
    if (!L || !st.started || st.ended) return;
    if (L.length < __saveN) __saveN = 0;
    let due = false;
    for (let i = __saveN; i < L.length; i++) { const ty = L[i] && L[i].type; if (ty && __SAVE.on.some(function (p) { return ty.indexOf(p) === 0; })) due = true; }
    __saveN = L.length;
    if (due) { try { window.parent.postMessage({ moj: '${GAME_MSG_SAVE}', levelRef: __GAME.levelRef, vars: __keeps() }, '*'); } catch (e) { /* opaque parent */ } }
  }, 500);
  st.onStart.push(function (params) {
    const R = params && params.__resume;
    if (!R || typeof R !== 'object') return;
    (function put(n) {
      const B = window.__mojBus;
      if (!B || !B.state) { if (n < 200) setTimeout(function () { put(n + 1); }, 50); return; }
      for (const k in R) if (typeof R[k] === 'number' && __SAVE.vars.some(function (p) { return k.indexOf(p) === 0; })) B.state.vars[k] = R[k];
      __saveN = (B.state.log || []).length;
      B.bus.processEvents(B.state, [{ type: 'resumed' }]);
    })(0);
  });
` : ''}${game.doors ? `  // a DOOR crossed (the door mechanic): leave by it once, carrying what the session gathered (result 'transit');
  // the shell loads the level it links to. With no shell, the door stays shut and says so.
  function door(id) {
    if (st.ended || st.leaving) return;
    const env = { contractVersion: __CV, levelRef: __GAME.levelRef, seed: st.seed, result: 'transit', events: st.events.slice() };
    if (hosted && !capture) { st.leaving = true; try { window.parent.postMessage({ moj: '${GAME_MSG_DOOR}', levelRef: __GAME.levelRef, door: id, envelope: env }, '*'); } catch (e) { console.error('game door post', e); } }
    else st.doorTried = id;
  }
  // entered BY a door (params.__entry): the pilot stands at that door's spawn, facing in (the controllable world
  // is built after this block, so it is looked for until it is up)
  st.onStart.push(function (params) {
    const e = params && params.__entry, d = e && (__GAME.doors || []).find((x) => x.id === e.door);
    if (!d) return;
    (function place(n) {
      const W = window.__mojCtrl && window.__mojCtrl.world, P = W && W.byId && W.byId[W.pilotId];
      if (!P) { if (n < 100) setTimeout(function () { place(n + 1); }, 50); return; }
      P.transform.pos = [d.spawn[0], d.spawn[1], d.spawn[2] + ((P.rule && P.rule.eye) || 0)];
      P.transform.heading = d.heading;
    })(0);
  });
` : ''}  window.__mojGame = {
    contract: __GAME,${game.doors ? `
    // the door this level was entered by (the shell's game-init params.__entry), and its end: where to stand
    get entry() { const e = st.params && st.params.__entry; return (e && (__GAME.doors || []).find((d) => d.id === e.door)) || null; },` : ''}
    get params() { return st.params; },
    get seed() { return st.seed; },
    get events() { return st.events.slice(); },
    get envelope() { return st.envelope; },
    onStart: function (cb) { if (st.started) cb(st.params, st.seed); else st.onStart.push(cb); },
    emit: emit,
    end: end,
  };
  // declarative bus → game mapping (mirrors audio.on): observe the drained event stream by
  // wrapping the reducer entry — reads only, so bus determinism (hash → replay) is untouched.
  if (__GAME.on && typeof __BUS !== 'undefined') {
    const glob = (str, pat) => {
      if (pat === '*') return true;
      if (pat.indexOf('*') < 0) return String(str) === pat;
      return new RegExp('^' + pat.split('*').map((s) => s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&')).join('.*') + '$').test(String(str));
    };
${keeps ? `    // the KEPT numbers (game.keep), as the level ends: each var off the bus, scaled, beside how the shell keeps its best
    const __kept = (state) => ({ kept: __GAME.keep.map((k) => ({ label: k.label, value: Math.round((Number(state.vars[k.var]) || 0) * (k.scale || 1) * 1000) / 1000, best: k.best, ...(k.unit ? { unit: k.unit } : {}), ...(k.names ? { names: k.names } : {}) })) });
` : ''}    const prev = __BUS.processEvents;
    __BUS.processEvents = function (state, events) {
      // Match against state.log's DELTA, not the incoming array: the reducer cascades
      // reaction-emitted events (goal:reached, pickup:*) INTERNALLY (frontier=next), so they
      // never re-enter this wrapper as arguments. Every processed event — incoming facts AND
      // cascaded emissions — lands in the durable log, so the delta is the complete drained
      // stream. Read-only on bus state: determinism (hash → replay) is untouched.
      const n0 = state.log.length;
      const out = prev(state, events);
      for (let i = n0; i < state.log.length; i++) {
        const ev = state.log[i];
        if (!ev || !ev.type) continue;   // cap/noop markers carry no type
        for (const pat in __GAME.on) {
          if (!glob(ev.type, pat)) continue;
          const act = __GAME.on[pat];
          if (act.emit) ${named ? "{ const o = JSON.parse(JSON.stringify(act.emit)); for (const k in o) if (o[k] === '{event}') o[k] = ev.type; emit(o); }" : 'emit(JSON.parse(JSON.stringify(act.emit)));'}
          else if (act.end) end(act.end${keeps ? ', __kept(state)' : exits ? ', undefined' : ''}${exits ? ', act.exit' : ''});${game.doors ? `
          else if (act.door) door(act.door);` : ''}
          break;
        }
      }
      return out;
    };
  }
${game.chapters ? `  // CHAPTERS carried in (playscape/ui/chapters.js): a chapter whose flag the store already holds is applied at
  // once. The bus takes it as an input on its first frame (deferred: the events channel may load after this block).
  st.onStart.push(function (params) {
    const s = params && params[__GAME.chapters.slice], flags = (s && s.flags) || {};
    const due = __GAME.chapters.carried.filter((c) => flags[c.key]).map((c) => ({ type: c.event }));
    if (due.length) setTimeout(function () { try { __inputQueue.push.apply(__inputQueue, due); } catch (e) { console.error('chapters carried', e); } }, 0);
  });
` : ''}${game.powers ? `  // POWERS (a map game's power keys): a power gives its holder a move, a change to its rule. The ones the consumed slice
  // holds apply at start; one picked up here applies the moment the bus hears pickup:<power>. Reads only from the bus.
  const __pw = { on: {} };
  function __grant(id) {
    const g = __GAME.powers.grants[id], w = window.__mojCtrl && window.__mojCtrl.world, e = w && w.byId[${game.powers.target === '$pilot' ? 'w.pilotId' : '__GAME.powers.target'}];
    if (!g || !e || __pw.on[id]) return;
    __pw.on[id] = true;
    if (e.rule) Object.assign(e.rule, g${game.powers.target === '$pilot' ? ', g.airJumps === undefined ? {} : { airJumps: Math.max(e.rule.airJumps || 0, g.airJumps) }' : ''});
    if (e.pilotRule && e.pilotRule !== e.rule) Object.assign(e.pilotRule, g${game.powers.target === '$pilot' ? ', g.airJumps === undefined ? {} : { airJumps: Math.max(e.pilotRule.airJumps || 0, g.airJumps) }' : ''});
  }
  st.onStart.push(function (params) {
    const s = params && params[__GAME.powers.slice], items = (s && s.items) || {};
    setTimeout(function () { for (const id in items) if (items[id] > 0) { try { __grant(id); } catch (e) { console.error('power', e); } } }, 0);
  });
  if (typeof __BUS !== 'undefined') {
    const prevP = __BUS.processEvents;
    __BUS.processEvents = function (state, events) {
      const n0 = state.log.length, out = prevP(state, events);
      for (let i = n0; i < state.log.length; i++) { const ev = state.log[i]; if (ev && typeof ev.type === 'string' && ev.type.indexOf('pickup:') === 0) __grant(ev.type.slice(7)); }${game.powers.bought ? `
      // (a power gained by the stats, its node bought or carried in at a rank: its move the moment the bus holds it)
      for (const id in __GAME.powers.grants) if (!__pw.on[id] && ((state.vars && state.vars[__GAME.powers.bought + '.' + id]) || 0) >= 1) __grant(id);` : ''}
      return out;
    };
  }
` : ''}${game.flags ? `  // FLAGS carried in (playscape/ui/scenes.js): each held flag reaches the bus on its first frame, then flags-ready, which
  // a scene on the level's start waits for, so its conditions read what was carried in (deferred, as chapters are).
  st.onStart.push(function (params) {
    const s = __GAME.flags.slice && params && params[__GAME.flags.slice], held = (s && s.flags) || {};
    const evs = __GAME.flags.names.filter((n) => held[n]).map((n) => ({ type: 'flag-carried:' + n }));
    // items held in the carried inventories, and levels the campaign records completed
    const I = __GAME.flags.items, D = __GAME.flags.done;
    if (I) for (const n of I.names) if (I.slices.some((sl) => { const v = params && params[sl]; return v && v.items && v.items[n] > 0; })) evs.push({ type: 'has-carried:' + n });
    if (D) { const c = params && params[D.slice], dn = (c && c.completed) || {}; for (const k in D.levels) if (dn[D.levels[k]]) evs.push({ type: 'done-carried:' + k }); }
    evs.push({ type: 'flags-ready' });
    setTimeout(function () { try { __inputQueue.push.apply(__inputQueue, evs); } catch (e) { console.error('flags carried', e); } }, 0);
  });
` : ''}${game.bag ? `  // the BAG carried (the bag mechanic): the level starts with the slice's items in its bag (the bus's held:bag:<item>
  // vars, set as the bus comes up), what is worn in its worn slice (held:worn:<item>, and each one's equipped:<item> said
  // so its on effects are done again), what its chests hold as the holders' flags left them; and each in:<holder>:<item>:<n>
  // / out:… the bus says goes back: the bag's and the worn's as grant / consume, a chest's as its count now (setFlag)
  const __hk = (h, item) => __GAME.levelRef + '|' + h + ':' + item;
  st.onStart.push(function (params) {
    const sl = (n) => (n && params && params[n]) || {};
    const bag = sl(__GAME.bag.slice).items || {}, worn = sl(__GAME.bag.worn).items || {}, fl = sl(__GAME.bag.holders).flags || {};
    (function fill(n) {
      const B = window.__mojBus;
      if (!B) { if (n < 100) setTimeout(function () { fill(n + 1); }, 50); return; }
      for (const k in bag) if (bag[k] > 0) B.state.vars['held:bag:' + k] = bag[k];
${deliveryParcels ? `      // Older saves may contain receipts and no parcels. Override only the round items.
      B.state.vars['held:bag:parcel'] = ${deliveryParcels};
      B.state.vars['held:bag:receipt'] = 0;
` : ''}      const on = [];
      for (const k in worn) if (worn[k] > 0) { B.state.vars['held:worn:' + k] = worn[k]; on.push({ type: 'equipped:' + k }); }
      const pre = __GAME.levelRef + '|';
      for (const k in fl) if (k.indexOf(pre) === 0 && typeof fl[k] === 'number') B.state.vars['held:' + k.slice(pre.length)] = fl[k];
      if (on.length) try { __inputQueue.push.apply(__inputQueue, on); } catch (e) { console.error('worn', e); }
    })(0);
  });
  if (typeof __BUS !== 'undefined') {
    const prevB = __BUS.processEvents;
    __BUS.processEvents = function (state, events) {
      const n0 = state.log.length, out = prevB(state, events);
      for (let i = n0; i < state.log.length; i++) {
        const ev = state.log[i];
        const m = ev && typeof ev.type === 'string' ? /^(in|out):([a-z][a-z0-9-]*):([a-z0-9-]+):(\\d+)$/.exec(ev.type) : null;
        if (!m) continue;
        const h = m[2], into = h === 'bag' ? __GAME.bag.slice : h === 'worn' ? __GAME.bag.worn : null;
${deliveryParcels ? `        if (h === 'bag' && (m[3] === 'parcel' || m[3] === 'receipt')) continue;
` : ''}        if (h === 'worn' && !into) continue;   // worn, and the game keeps no worn slice: this level's alone
        if (into) emit({ type: m[1] === 'in' ? 'grant' : 'consume', slice: into, item: m[3], count: Number(m[4]) });
        else if (__GAME.bag.holders) emit({ type: 'setFlag', slice: __GAME.bag.holders, key: __hk(h, m[3]), value: Number(state.vars['held:' + h + ':' + m[3]]) || 0 });
      }
      return out;
    };
  }
` : ''}${game.aftermath ? `  // AFTERMATH carried in (the aftermath mechanic): each block a flag in the slice says broke here before is taken away at
  // the start, without the shatter (the controllable world is built after this block: it is looked for until it is up)
  st.onStart.push(function (params) {
    const s = params && params[__GAME.aftermath.slice], fl = (s && s.flags) || {};
    const ids = Object.keys(fl).filter((k) => fl[k] && k.indexOf('broke:') === 0).map((k) => k.slice(6));
    if (!ids.length) return;
    (function restore(n) {
      const C = window.__mojCtrl;
      if (!C || !C.restore) { if (n < 100) setTimeout(function () { restore(n + 1); }, 50); return; }
      for (const id of ids) C.restore(id);
    })(0);
  });
` : ''}${game.journey ? `  // the JOURNEY carried in (the journey mechanic): what the hero gained in the castle's segments before (a relic, a
  // boss felled, a gate, the map, a node, a foe's souls) put back as it stood (held-gates.js carryIn), once the
  // controllable world is up
  st.onStart.push(function (params) {
    const s = params && params[__GAME.journey.slice], fl = (s && s.flags) || {};
    const keys = Object.keys(fl).filter((k) => fl[k] && k.indexOf('journey:') === 0);
    if (!keys.length) return;
    (function carry(n) {
      const C = window.__mojCtrl;
      if (!C || !C.carryIn) { if (n < 100) setTimeout(function () { carry(n + 1); }, 50); return; }
      C.carryIn(keys);
    })(0);
  });
` : ''}${game.pins ? `  // the PINS carried in (the pins mechanic): the marks the player set on this map on its pages before, handed to its
  // map (scene/channels/map-channel.js reads window.__mojPinsIn)
  st.onStart.push(function (params) {
    const s = params && params[__GAME.pins.slice], fl = (s && s.flags) || {};
    window.__mojPinsIn = Object.keys(fl).filter((k) => fl[k] && (k.indexOf('pin:') === 0 || k.indexOf('unpin:') === 0));
  });
` : ''}${Array.isArray(game.arrive) && game.arrive.length ? `  // ARRIVAL (a map game): the shell names the level travelled in from; the bus hears arrive:<ref> on its first frame
  // and the level's own events move the pilot to that end (deferred, as chapters are: the events channel may load later).
  st.onStart.push(function (params) {
    const from = params && params.arrive;
    if (typeof from === 'string' && __GAME.arrive.indexOf(from) >= 0) setTimeout(function () { try { __inputQueue.push({ type: 'arrive:' + from }); } catch (e) { console.error('arrive', e); } }, 0);
  });
` : ''}  // handshake: hosted levels announce and await params; standalone/capture runs fall back to
  // the contract's default preset (a 1.5 s grace for a slow shell; capture never waits).
  function fallback() { start((__GAME.presets && __GAME.presets.default) || {}, ${shownOnStart ? '__aloneSeed()' : '1'}); }${shownOnStart ? `
  // (a level that rolls, opened with no shell: its seed is the page's own ?seed=, a whole number, else 1: the reference roll)
  function __aloneSeed() { try { const n = Number(new URLSearchParams(location.search).get('seed')); return Number.isInteger(n) && n > 0 ? n : 1; } catch (e) { return 1; } }` : ''}
  if (hosted && !capture) {
    // hosted: the level's scenes wait for the shell's params (a scene on the level's start, a stage the shell asks for)
    window.__mojWaitInit = true;${game && game.opening ? `
    // (its opening is the shell's, its title and its loading; its chapter's card laid over the level as it begins, and
    // the opening gone once it has faded, as a level played alone has it: what waits on the opening, a radio call, comes)
    if (__GAME.opening) st.onStart.push(function () { __mojChapterCard(); });` : ''}
    window.addEventListener('message', (e) => {
      const d = e.data;
      // (opened ahead behind the shell's title, play-shell.js cfg.preload: held, it waits for its init however long)
      if (d && d.moj === '${GAME_MSG_HOLD}') { window.__mojHeld = true; return; }
      if (!d || d.moj !== '${GAME_MSG_INIT}') return;
      if (d.contractVersion !== __CV) { console.error('game: shell contract v' + d.contractVersion + ' ≠ level v' + __CV + ' — running presets'); fallback(); return; }
      __applyStyle(d.theme);   // presentation sidecar (unversioned): the shell's skin reaches the level
      start(d.params, d.seed);
    });
    try { window.parent.postMessage({ moj: '${GAME_MSG_READY}', contractVersion: __CV, levelRef: __GAME.levelRef }, '*'); } catch (e) { /* opaque parent */ }
    // shown: the level drawn and WARM (GAME_WARM): its frames steady, the last few none much slower than the quickest of
    // them, so the shell's veil lifts on a level that plays and never on one still compiling its shaders, uploading its
    // banks or building the people near it (the shell told it is warming up the while, MSG_LOADING); a level that never
    // steadies says it at the cap${shownOnStart ? `. A level whose seed changes what is there (its roll) watches only
    // once it has started, so the veil never lifts on the level as it was before its roll` : ''}
    ${shownOnStart ? 'st.onStart.push(() => ' : ''}(${warmWatch.toString()})(${safeJson({ ...GAME_WARM, shown: GAME_MSG_SHOWN, loading: GAME_MSG_LOADING })})${shownOnStart ? ')' : ''};
    // (the grace is 1.5 s the shell could have answered in, not 1.5 s on the clock: awaitShell below; framed with no shell
    // that answers, an artifact host's frame, a level with an OPENING shows its title screen as it would alone: the press
    // that starts it is the gesture its sound waits for)
    (${awaitShell.toString()})({ started: () => st.started || !!window.__mojHeld, fallback: ${game && game.opening ? '__GAME.opening ? () => __mojOpening(fallback) : fallback' : 'fallback'} });
  } else {${game && game.opening ? `
    // (a level with an OPENING, played on its own: its title screen loads it, and it starts once the player presses;
    // its scenes wait for that start)
    if (!capture && __GAME.opening) { window.__mojWaitInit = true; __mojOpening(fallback); } else` : ''}
    fallback();
  }
})();`;
}
