export function act({kind,request,receipt,access,log,gas}) {
  const opened = field => access.includes(field);
  const result = cmd => log.find(entry => entry.cmd === cmd)?.result;
  const done = cmd => log.some(entry => entry.cmd === cmd);
  const restore = field => 'set ' + field + ' ' + receipt[field];

  if (kind === 'yard') {
    for (const field of ['kg', 'roster']) {
      if (!opened(field) || done(restore(field))) continue;
      const read = 'get ' + field;
      const value = result(read);
      if (value === undefined) return read;
      if (field === 'kg' ? +value <= 50 || +value > 100 : value !== 'free')
        return restore(field);
    }
    return 'ship';
  }

  const lane = restore('course');
  const turn = restore('inspection');
  if (!opened('course') && !opened('inspection')) return 'ship';

  // The late departure tracks the turn. A failed late run needs a new lane.
  if (opened('course') && !done(lane)) {
    const late = result('play late');
    if (late === undefined) return 'play late';
    if (late !== 'safe') return lane;
  }

  // With the approved lane and inspection, both outcomes are already known.
  const fixedLane = !opened('course') || done(lane);
  const fixedTurn = !opened('inspection') || done(turn);
  if (fixedLane && fixedTurn) return 'ship';

  const last = log[log.length - 1];
  if (last?.cmd !== 'play early') return 'play early';
  if (last.result === 'exposed') return 'ship';
  // Try the shorter inspection before discarding a lane that works late.
  return fixedTurn ? lane : turn;
}
