export function act({kind,request,receipt,access,log,gas}) {
  const open = name => access.includes(name);
  const read = command => log.find(row => row.cmd === command)?.result;
  const reset = name => 'set ' + name + ' ' + receipt[name];
  const done = name => read(reset(name)) !== undefined;
  if (kind === 'yard') {
    if (open('roster') && !done('roster')) return reset('roster');
    if (!open('kg') || done('kg')) return 'ship';
    const load = read('get kg');
    if (load === undefined) return 'get kg';
    return +load > 50 && +load <= 100 ? 'ship' : reset('kg');
  }

  const lane = open('course');
  const turn = open('inspection');
  if (!lane && !turn) return 'ship';
  const last = log[log.length - 1];
  if (done('course')) {
    if (!turn || done('inspection')) return 'ship';
    if (last.cmd === reset('course')) return 'play early';
    return last.result === 'exposed' ? 'ship' : reset('inspection');
  }
  if (done('inspection')) {
    const ticks = read('get course') ?? receipt.course;
    if (ticks === receipt.course) return 'ship';
    const shortLane = +ticks < +receipt.course;
    if (last.cmd === reset('inspection')) return shortLane ? 'play early' : 'play late';
    return last.result === (shortLane ? 'exposed' : 'safe') ? 'ship' : reset('course');
  }

  const early = read('play early');
  if (early === undefined) return 'play early';
  if (!lane) return early === 'exposed' ? 'ship' : reset('inspection');
  if (early === 'exposed') {
    const late = read('play late');
    if (late === undefined) return 'play late';
    return late === 'safe' ? 'ship' : reset('course');
  }
  if (!turn || early === 'blocked') return reset('course');
  const ticks = read('get course');
  if (ticks === undefined) return 'get course';
  // For the shortest crossings, try more time at risk before changing the turn.
  return +ticks <= 40 ? reset('course') : reset('inspection');
}
