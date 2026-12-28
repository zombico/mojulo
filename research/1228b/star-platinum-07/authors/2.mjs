export function act({kind,request,receipt,access,log,gas}) {
  const open = field => access.includes(field);
  const reset = field => 'set ' + field + ' ' + receipt[field];
  const done = field => log.some(entry => entry.cmd === reset(field));
  if (gas <= 1) return 'ship';

  if (kind === 'yard') {
    if (open('kg') && !done('kg')) {
      const read = log.find(entry => entry.cmd === 'get kg');
      if (!read) return 'get kg';
      const mass = Number(read.result);
      if (mass <= 50 || mass > 100) return reset('kg');
    }
    if (open('roster') && !done('roster')) return reset('roster');
    return 'ship';
  }

  const course = open('course') && !done('course');
  const inspection = open('inspection') && !done('inspection');
  if (!course && !inspection) return 'ship';

  // Only reuse runs from the current settings.
  let early, late;
  for (const {cmd,result} of log) {
    if (cmd.startsWith('set ')) early = late = undefined;
    if (cmd === 'play early') early = result;
    if (cmd === 'play late') late = result;
  }
  if (!early) return 'play early';
  if (early !== 'exposed') {
    if (early === 'safe' && inspection) return reset('inspection');
    return reset(course ? 'course' : 'inspection');
  }
  if (!late) {
    if (gas === 2) return 'ship';
    return 'play late';
  }
  if (late !== 'safe') return reset(course ? 'course' : 'inspection');
  return 'ship';
}
