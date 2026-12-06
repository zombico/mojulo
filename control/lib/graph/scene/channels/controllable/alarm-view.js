// In-page script: THE ALARM, SHOWN — a garrison's state of alert (worlds/controllable/alarm.js) as the player reads it,
// at the top of the screen in place of a sighting's SEEN. Emitted only into a page whose watchers carry an alarm, so every
// other page keeps every byte.
//
//   clear             nothing
//   THREAT DETECTED   orange: something was glimpsed, heard or found. Its bar drains while nothing new happens; empty,
//                     the team stands down
//   THREAT FOUND      red: a guard was sure and the call went through. Its bar is full while any guard sees you and
//                     drains only while none does: hide, and it dies down to orange
//   the call          while a guard radios it in, a line under the state says so with its progress: put it down first
//   backup            at red, when backup was sent, the line says so
//   SPOTTED           cold white: a guard saw you up close and the reflex's window is open (alarm.js `reflex`, the world
//                     slowed): its bar drains over the window, the line says the seconds left to put him down, and a
//                     mark stands over the guard who saw you
// The screen's edge takes the state's colour, faintly. It reads the world and draws; it changes nothing.
export function alarmScript() {
  return `
// ── THE ALARM, SHOWN ──
const __AL = { el: null, bar: null, sub: null, edge: null, mark: null, key: '' };
(function () {
  const d = (css) => { const x = document.createElement('div'); x.style.cssText = css; return x; };
  __AL.el = d('position:fixed;left:50%;top:5%;transform:translateX(-50%);z-index:12;pointer-events:none;display:none;text-align:center;font:700 22px/1 ui-monospace,monospace;letter-spacing:.16em;text-shadow:0 2px 0 rgba(0,0,0,.55)');
  __AL.label = d(''); __AL.track = d('margin:8px auto 0;width:240px;height:5px;background:rgba(255,255,255,.18)'); __AL.bar = d('height:100%;width:100%');
  __AL.sub = d('margin-top:7px;font:600 13px/1.2 ui-monospace,monospace;letter-spacing:.08em;color:#f2f2f2');
  __AL.track.appendChild(__AL.bar); __AL.el.append(__AL.label, __AL.track, __AL.sub); document.body.appendChild(__AL.el);
  __AL.edge = d('position:fixed;inset:0;z-index:6;pointer-events:none;display:none'); document.body.appendChild(__AL.edge);
  // (the reflex's mark over the guard who saw you)
  __AL.mark = d('position:fixed;z-index:12;pointer-events:none;display:none;transform:translate(-50%,-100%);font:800 34px/1 ui-monospace,monospace;color:#f4fbff;text-shadow:0 0 10px rgba(170,215,255,.9),0 2px 0 rgba(0,0,0,.6)');
  __AL.mark.textContent = '!'; document.body.appendChild(__AL.mark);
})();
(function __alFrame() {
  requestAnimationFrame(__alFrame);
  const A = __world.alarm; if (!A) return;
  // THE REFLEX: a window open on any team, shown over every other state (the world is slowed for it)
  let RX = null; for (const k in A) if (A[k].reflex) RX = A[k].reflex;
  if (RX) {
    const left = Math.max(0, RX.of - RX.t), g = __world.byId[RX.by], col = '#eaf5ff';
    __AL.el.style.display = 'block'; __AL.edge.style.display = 'block';
    __AL.label.textContent = 'SPOTTED'; __AL.label.style.color = col;
    __AL.bar.style.background = col; __AL.bar.style.width = (RX.of > 0 ? (left / RX.of) * 100 : 0).toFixed(1) + '%';
    __AL.sub.textContent = 'put him down · ' + left.toFixed(1) + ' s';
    __AL.edge.style.boxShadow = 'inset 0 0 160px rgba(190,225,255,.34)';
    if (g && typeof camera !== 'undefined' && typeof THREE !== 'undefined') {
      const v = (__AL.v = __AL.v || new THREE.Vector3()).set(g.transform.pos[0], g.transform.pos[1], g.transform.pos[2] + 2.1).project(camera);
      const R = renderer.domElement.getBoundingClientRect(), vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      __AL.mark.style.display = vis ? 'block' : 'none';
      if (vis) { __AL.mark.style.left = (R.left + (v.x + 1) / 2 * R.width).toFixed(1) + 'px'; __AL.mark.style.top = (R.top + (1 - v.y) / 2 * R.height).toFixed(1) + 'px'; }
    } else __AL.mark.style.display = 'none';
    return;
  }
  __AL.mark.style.display = 'none';
  // (the team whose state is highest: found over detected over clear)
  let S = null; for (const k in A) { const x = A[k]; if (!S || (x.phase === 'found' ? 2 : x.phase === 'detected' ? 1 : 0) > (S.phase === 'found' ? 2 : S.phase === 'detected' ? 1 : 0) || (x.call && !S.call)) S = x; }
  const on = S && (S.phase !== 'clear' || S.call);
  __AL.el.style.display = on ? 'block' : 'none'; __AL.edge.style.display = on ? 'block' : 'none';
  if (!on) return;
  const red = S.phase === 'found', col = red ? '#ff3b30' : '#ff9a2e';
  __AL.label.textContent = red ? 'THREAT FOUND' : 'THREAT DETECTED'; __AL.label.style.color = col;
  __AL.bar.style.background = col; __AL.bar.style.width = (S.full > 0 ? Math.max(0, Math.min(1, S.left / S.full)) * 100 : 100).toFixed(1) + '%';
  __AL.sub.textContent = S.call ? 'a guard is radioing it in · ' + Math.round(Math.min(1, S.call.t / S.call.of) * 100) + '%' : red && S.backup ? 'backup called · stay out of sight' : red ? 'stay out of sight' : '';
  __AL.edge.style.boxShadow = 'inset 0 0 ' + (red ? 140 : 90) + 'px ' + (red ? 'rgba(255,59,48,.38)' : 'rgba(255,154,46,.26)');
})();
`;
}
