// In-page script: WHAT IS IN HAND's menu (worlds/controllable/carry.js) — the held menus a pilot who carries this way
// opens, and what the screen shows of them. Emitted only into a page whose world has a rule with `carry`, after the
// gunplay view's and the aim's (it wraps __readInput after them), so every other page keeps every byte.
//
//   equip   held: G, the D-pad's up: the weapon menu (nothing in hand, then each weapon)
//   item    held: H, the D-pad's left: the item menu (the consumables left)
//   the look steps it (the mouse, the right stick); the wheel steps it too. Let go: the place stepped to.
// The keys and the wheel that switched a kit's slots are held off: the menu alone says what is in hand.
// Input adapter for the operative's held menus. A stick must cross neutral before
// another step. Wheel events are pulses, so consecutive ticks never eat one another.
export function carryNavigation() {
  let menu = '', since = 0, blocked = false, pad = false, arrow = 0, latched = false;
  return function read({ now, equip, item, fromPad, disconnected, cancel, x, y, direction, wheel }) {
    const next = equip ? 'weapon' : item ? 'item' : '';
    if (cancel || (pad && disconnected)) blocked = true;
    if (blocked) {
      blocked = !!next;
      menu = ''; pad = false;
      return { cancelCarry: 1 };
    }
    if (!next) {
      const quickCarry = menu === 'weapon' && now - since < 200;
      menu = ''; pad = false;
      return { quickCarry };
    }
    const axis = Math.abs(y) >= Math.abs(x) ? y : x;
    if (menu !== next) {
      since = now; menu = next; arrow = 0; latched = false;
    }
    pad = fromPad;
    let step = direction && direction !== arrow ? direction : wheel;
    arrow = direction;
    if (Math.abs(axis) < .32) latched = false;
    if (!latched && Math.abs(axis) > .62) { step ||= Math.sign(axis); latched = true; }
    return { equipHold: +equip, itemHold: +item, carryStep: step };
  };
}

export function carryScript() {
  return `
// ── WHAT IS IN HAND ──
const __cvNav = (${carryNavigation.toString()})();
const __CV = { wheel: 0, cancel: false, pad: false, settle: false, since: 0, menu: '' };
__canvas.addEventListener('wheel', (ev) => { if (ev.deltaY) __CV.wheel = Math.sign(ev.deltaY); }, { passive: true });
window.addEventListener('blur', () => { __CV.cancel = true; __CV.wheel = 0; });
const __cvRead0 = __readInput;
__readInput = function () {
  const inp = __cvRead0();
  const p = __world.pilotId && __world.byId[__world.pilotId];
  if (!p || !p.rule.carry) return inp;
  const g = __padNow(), gr = g ? __CTL.gamepadRead(g, __DEV) : null, pb = (id) => !!gr && __CTL.held(__BIND, id, 'gamepad', gr);
  const equip = __k('equip') || pb('equip'), item = __k('item') || pb('item');
  const menu = equip ? 'weapon' : item ? 'item' : '', now = performance.now();
  const wheel = __CV.wheel; __CV.wheel = 0;
  inp.cycle = 0; inp.slot = 0;
  if (!p.rule.carry.quick) {
    if (!window.__mojMenuOpen) { inp.equipHold = +equip; inp.itemHold = +item; inp.step = menu ? wheel : 0; }
    return inp;
  }
  const direction = (__kbRead('ArrowDown') || __kbRead('ArrowRight')) ? 1 : (__kbRead('ArrowUp') || __kbRead('ArrowLeft')) ? -1 : 0;
  const x = g?.axes[2] || 0, y = g?.axes[3] || 0;
  const fromPad = pb('equip') || pb('item');
  const nav = __cvNav({ now, equip, item, fromPad, disconnected: !g, x, y, wheel, direction,
    cancel: __CV.cancel || window.__mojMenuOpen || (!!menu && (__kbRead('Backspace') || pb('reload'))) });
  if (menu && menu !== __CV.menu) __CV.since = now;
  if (__CV.menu && !menu) __CV.settle = true;
  if (__CV.settle) {
    if (Math.max(Math.abs(x), Math.abs(y)) < .32) __CV.settle = false;
    else inp.lookDX = inp.lookDY = 0;
  }
  if (menu || __CV.menu) {
    // Consume menu navigation on the release frame too, before the camera resumes.
    if (direction) inp.forward = inp.turn = inp.strafe = 0;
    if (!menu || nav.cancelCarry || direction || wheel || Math.max(Math.abs(x), Math.abs(y)) > .12) inp.lookDX = inp.lookDY = 0;
    inp.reload = inp.aim = inp.fire = inp.melee = 0;
  }
  __CV.menu = menu; __CV.pad = fromPad; __CV.cancel = false;
  return Object.assign(inp, nav);
};
const __cvEl = document.createElement('div');
__cvEl.style.cssText = 'position:fixed;left:50%;bottom:16%;transform:translateX(-50%);display:none;z-index:7;pointer-events:none;font:17px/1.2 ui-monospace,monospace;color:#e8e6e1;text-align:center';
document.body.appendChild(__cvEl);
let __cvKey = '';
// The stored rule still owns all slots when the live rule switches to empty hands.
function __cvRows(p, C) { return __CW.carryPlaces(p, C.menu); }
{ const own = window.__mojWc && window.__mojWc.view;
  window.__mojWc = { view: () => {
    const p = __world.pilotId && __world.byId[__world.pilotId], C = p && p.carry;
    if (!C || !C.menu || !window.__mojHud) return own ? own() : { open: false, rows: [] };
    const P = __cvRows(p, C), n = Math.max(1, P.length);
    if (p.rule.carry.quick) {
      const gear = C.menu === 'weapon', active = C.holstered ? 0 : (p.loadoutIdx || 0) + 1;
      if (gear && !C.browsed && performance.now() - __CV.since < 200) return { open: false, rows: [] };
      const hint = __CV.pad ? 'Right stick  /  B or ○ cancels' : '↑ ↓  or wheel  /  Backspace cancels';
      const action = gear ? 'Release to equip' : 'Release to use';
      return { open: true, title: (gear ? 'Equipment' : 'Items') + '   ·   ' + (P.length ? action : 'Empty'),
        rows: (P.length ? P : [{ name: 'No items' }]).map((x, i) => ({
          side: gear ? 'right' : 'left', name: x.name, on: i === C.sel,
          key: gear && i === active ? 'CURRENT' : '', count: x.count ? '×' + x.count : '', sub: hint,
        })) };
    }
    return { open: true, title: (C.menu === 'weapon' ? 'in hand' : 'use') + ' · look to step · let go to choose', rows: P.map((x, i) => ({ name: x.name, at: (360 * i) / n, key: '', on: i === C.sel, count: x.count ? '\u00d7' + x.count : '', sub: x.count ? '\u00d7' + x.count : '' })) };
  } };
}
(function __cvFrame() {
  requestAnimationFrame(__cvFrame);
  const p = __world.pilotId && __world.byId[__world.pilotId], C = p && p.carry;
  if (!C || !C.menu || window.__mojHud) { if (__cvKey) { __cvKey = ''; __cvEl.style.display = 'none'; } return; }
  const P = __cvRows(p, C);
  const key = C.menu + ':' + C.sel + ':' + P.map((x) => x.name + (x.count || '')).join(',');
  if (key === __cvKey) return;
  __cvKey = key;
  __cvEl.style.display = 'block';
  __cvEl.innerHTML = '<div style="opacity:.7;margin-bottom:6px;letter-spacing:.08em">' + (C.menu === 'weapon' ? 'IN HAND' : 'USE') + ' · look to step · let go to choose</div>'
    + (P.length ? P.map((x, i) => '<span style="display:inline-block;margin:0 6px;padding:12px 20px;border:1px solid ' + (i === C.sel ? '#e8e6e1' : '#4a4d55') + ';background:' + (i === C.sel ? 'rgba(232,230,225,.16)' : 'rgba(14,15,18,.72)') + '">' + x.name + (x.count ? ' ×' + x.count : '') + '</span>').join('') : '<span style="opacity:.7">nothing left</span>');
})();
`;
}
