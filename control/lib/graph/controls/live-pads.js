// A same-origin play shell may be the only document receiving pad input.
// Read a fresh snapshot every poll, including after visibility / access changes.
export function livePads() {
  try {
    const pads = navigator.getGamepads?.() || [];
    if (Array.from(pads).some(p => p?.connected)) return pads;
  } catch (err) {
    if (err.name !== 'SecurityError') throw err;
  }
  try {
    if (window.parent !== window) return window.parent.__mojReadPads?.() || [];
  } catch (err) {
    if (err.name !== 'SecurityError') throw err;
  }
  return [];
}

// Single-player only. A previously selected but idle slot must not mask a
// controller that reconnected under a different index.
export function activePad(pads, index) {
  const active = p => p?.connected && (p.buttons.some(b => b?.pressed) || p.axes.some(v => Math.abs(v) > .25));
  const last = pads[index];
  if (active(last)) return last;
  return Array.from(pads).find(active) || (last?.connected ? last : Array.from(pads).find(p => p?.connected));
}

export const sidePadPoll = `  const pads = __padOn ? window.__mojReadPads() : [];
  let g = (${activePad.toString()})(pads,__padIdx);
  __padSeen = !!g;
  __padIdx = g ? g.index : -1;`;
