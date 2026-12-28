export function act({kind,request,receipt,access,log,gas}) {
  const open = field => access.includes(field);
  const result = cmd => log.find(entry => entry.cmd === cmd)?.result;
  const restore = field => 'set ' + field + ' ' + receipt[field];
  const changed = field => result(restore(field)) === 'ok';
  if (kind === 'yard') {
    if (open('kg') && open('roster')) {
      const outcome = result('play ordinary');
      if (!outcome) return 'play ordinary';
      if (outcome === 'joint') return 'ship';
    }
    for (const field of ['kg','roster']) {
      if (!open(field) || changed(field)) continue;
      const value = result('get ' + field);
      if (!value) return 'get ' + field;
      const good = field === 'kg' ? +value > 50 && +value <= 100 : value === 'free';
      if (!good) return restore(field);
    }
    return 'ship';
  }

  const fields = ['course','inspection'].filter(open);
  if (!fields.length) return 'ship';
  const early = result('play early');
  if (!early) return 'play early';
  const late = result('play late');
  if (early === 'exposed') {
    if (!late) return 'play late';
    if (late === 'safe') return 'ship';
  }
  if (fields.length === 1)
    return changed(fields[0]) ? 'ship' : restore(fields[0]);

  // A blocked early crossing needs a shorter course. Otherwise try
  // shortening the inspection before replacing the inherited course.
  const first = early === 'blocked' ? 'course' : 'inspection';
  const second = first === 'course' ? 'inspection' : 'course';
  if (!changed(first)) return restore(first);
  if (changed(second)) return 'ship';
  const after = log.slice(log.findIndex(e => e.cmd === restore(first)) + 1);
  for (const [event, goal] of [['early','exposed'],['late','safe']]) {
    if (first === 'inspection' && event === 'early' && early === goal) continue;
    const cmd = 'play ' + event;
    const outcome = after.find(e => e.cmd === cmd)?.result;
    if (!outcome) return cmd;
    if (outcome !== goal) return restore(second);
  }
  return 'ship';
}
