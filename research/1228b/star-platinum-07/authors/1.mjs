export function act({kind,request,receipt,access,log,gas}) {
  const result = cmd => log.find(entry => entry.cmd === cmd)?.result;
  if (kind === "yard") {
    for (const field of ["kg", "roster"]) {
      if (!access.includes(field)) continue;
      const read = "get " + field;
      const value = result(read);
      if (value === undefined) return read;
      const good = field === "kg" ? +value > 50 && +value <= 100 : value === "free";
      const fix = "set " + field + " " + receipt[field];
      if (!good && result(fix) === undefined) return fix;
    }
    return "ship";
  }

  const course = access.includes("course");
  const inspection = access.includes("inspection");
  const lane = "set course " + receipt.course;
  const turn = "set inspection " + receipt.inspection;
  if (!course && !inspection) return "ship";

  if (!course || !inspection) {
    if (!log.length) return "play early";
    if (log[0].result !== "exposed") {
      return log.length === 1 ? (course ? lane : turn) : "ship";
    }
    if (!inspection && log.length === 1) return "play late";
    if (log.length === 2 && log[1].result !== "safe") return lane;
    return "ship";
  }

  // The late run starts relative to the turn, so resolve the lane first.
  if (!log.length) return "play late";
  const lateFailed = log[0].result !== "safe";
  if (lateFailed && log.length === 1) return lane;
  const firstEarly = lateFailed ? 2 : 1;
  if (log.length === firstEarly) return "play early";
  if (log[firstEarly].result === "exposed") return "ship";

  // Shorten the inspection before replacing a lane that passed late.
  if (log.length === firstEarly + 1) return turn;
  if (lateFailed) return "ship";
  if (log.length === 3) return "play early";
  if (log.length === 4 && log[3].result !== "exposed") return lane;
  return "ship";
}
