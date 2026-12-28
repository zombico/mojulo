export function act({kind,request,receipt,access,log,gas}) {
  const open = key => access.includes(key);
  const reset = key => "set " + key + " " + receipt[key];
  const done = key => log.some(entry => entry.cmd === reset(key));
  const ship = "ship";
  if (gas <= 1) return ship;

  if (kind === "yard") {
    if (open("kg") && !done("kg")) {
      if (!log.length) return "get kg";
      const mass = Number(log[0].result);
      if (mass <= 50 || mass > 100) return reset("kg");
    }
    return open("roster") && !done("roster") ? reset("roster") : ship;
  }

  const course = open("course") && !done("course");
  const inspection = open("inspection") && !done("inspection");
  if (!course && !inspection) return ship;
  const early = "play early", late = "play late";
  const last = log[log.length - 1];
  const ticks = Number(log.find(entry => entry.cmd === "get course")?.result);

  // After a safe early crossing on a lane longer than 99, shortening
  // that lane alone cannot give exposure. The late run decides its fate.
  if (ticks > 99 && done("inspection"))
    return log[2].result === "safe" ? ship : reset("course");

  if (!course) {
    if (last?.cmd !== early) return early;
    return last.result === "exposed" ? ship : reset("inspection");
  }
  if (!inspection) {
    if (ticks === 99) return ship;
    if (last?.cmd === late) return last.result === "safe" ? ship : reset("course");
    if (last?.cmd !== early) return early;
    if (last.result !== "exposed") return reset("course");
    return ticks < 99 ? ship : late;
  }

  if (!last) return early;
  if (last.cmd === early) {
    if (last.result === "exposed") return late;
    if (last.result === "blocked") return reset("course");
    return "get course";
  }
  if (last.cmd === late) {
    if (ticks > 99) return reset("inspection");
    return last.result === "safe" ? ship : reset("course");
  }
  // On very fast lanes try the approved course first, retaining the
  // current inspection if it works. Near 99 try shortening the inspection.
  if (ticks <= 40) return reset("course");
  if (ticks <= 99) return reset("inspection");
  return late;
}
