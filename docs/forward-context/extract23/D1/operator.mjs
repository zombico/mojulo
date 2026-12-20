export function watch(api) {
  const {core, catalogue, tickMs, routes} = api.describe();
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50) {
    return {state: "unsupported", min: null};
  }

  let remaining = 2048;
  for (const name of ["summary", "records"]) {
    if (!routes.includes(name)) continue;
    let result;
    try {
      result = api.read(name);
    } catch {
      continue;
    }
    if (!result || !Number.isInteger(result.bytes) || result.bytes < 0) break;
    remaining -= result.bytes;
    if (remaining < 0) break;
    if (result.status === "observed" && result.verified === true &&
        Number.isFinite(result.min)) {
      return {state: result.min < 90 ? "alert" : "clear", min: result.min};
    }
    if (remaining === 0) break;
  }
  return {state: "unknown", min: null};
}
