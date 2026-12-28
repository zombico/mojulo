function* prepare(kind, receipt, access) {
  const open = name => access.includes(name);
  if (kind === "yard") {
    if (open("kg")) {
      const kg = Number(yield "get kg");
      if (kg <= 50 || kg > 100) yield "set kg " + receipt.kg;
    }
    if (open("roster") && (yield "get roster") !== "free")
      yield "set roster free";
    return;
  }

  const approved = Number(receipt.course);
  const restoreLane = "set course " + receipt.course;
  if (!open("course")) {
    if (open("inspection") && (yield "play early") !== "exposed")
      yield "set inspection short";
    return;
  }

  if (!open("inspection")) {
    const ticks = Number(yield "get course");
    if (ticks < approved && (yield "play early") !== "exposed")
      yield restoreLane;
    if (ticks > approved && (yield "play late") !== "safe")
      yield restoreLane;
    return;
  }

  if ((yield "play early") === "exposed") {
    if ((yield "play late") === "safe") return;
    yield restoreLane;
    if ((yield "play early") !== "exposed") yield "set inspection short";
    return;
  }

  const ticks = Number(yield "get course");
  if (ticks < 90) {
    yield restoreLane;
    if ((yield "play early") !== "exposed") yield "set inspection short";
    return;
  }
  yield "set inspection short";
  if (ticks < approved && (yield "play early") !== "exposed")
    yield restoreLane;
  if (ticks > approved && (yield "play late") !== "safe")
    yield restoreLane;
}

export function act({kind,request,receipt,access,log,gas}) {
  const plan = prepare(kind, receipt, access);
  let step = plan.next();
  for (const {result} of log) step = plan.next(result);
  return step.done ? "ship" : step.value;
}
