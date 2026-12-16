// Side-map lives are authored against the initial pilot. Selection happens
// after the bus is constructed, before the other forms leave the world.
export function bindSidePilot(bus, sources, from, to) {
  for (const source of sources) {
    if (source.zone === 'side-fall' && source.watch === from) source.watch = to;
  }
  for (const r of bus.reactions) {
    if (r.on === 'hit:' + from && r.do === 'inc' && r.var === 'energy') r.on = 'hit:' + to;
    if (r.on === 'drained' && r.do === 'move' && r.target === from) r.target = to;
  }
}

export const pilotSelection = `    if (cur && __world.camera?.rule?.type === 'side-map' && typeof __busState !== 'undefined' && typeof __SOURCES !== 'undefined') {
      (${bindSidePilot.toString()})(__busState, __SOURCES, cur.id, want);
    }
    __world.pilotId = want;`;

// Vertical directions already belong to other actions.
export const padMovement = `  const [stickX, my] = __padStick(g.axes[0] || 0, g.axes[1] || 0);
  const mx = (__world.camera?.rule?.type === 'side-map' && (Number(b(15)) - Number(b(14)))) || stickX;`;
