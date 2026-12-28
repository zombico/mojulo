export function act({kind,request,receipt,access,log,gas}) {
  const open = field => access.includes(field);
  const reset = field => "set " + field + " " + receipt[field];
  const done = cmd => log.some(entry => entry.cmd === cmd);
  if (kind === "yard") {
    if (open("kg")) {
      const weight = log.find(entry => entry.cmd === "get kg");
      if (!weight) return "get kg";
      const kg = Number(weight.result);
      if ((kg <= 50 || kg > 100) && !done(reset("kg"))) return reset("kg");
    }
    if (open("roster") && !done(reset("roster"))) return reset("roster");
    return "ship";
  }

  const course = open("course") && !done(reset("course"));
  const inspection = open("inspection") && !done(reset("inspection"));
  if (!course && !inspection) return "ship";

  // Only the early run depends on how long the keeper inspects.
  const last = log[log.length - 1];
  if (!last || last.cmd.startsWith("set ")) return "play early";
  if (last.cmd === "play late") {
    return last.result === "safe" ? "ship" : reset("course");
  }
  if (last.result === "exposed") return course ? "play late" : "ship";
  if (inspection && (last.result === "safe" || !course)) {
    return reset("inspection");
  }
  return reset("course");
}
