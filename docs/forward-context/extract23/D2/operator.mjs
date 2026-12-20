export function watch(api) {
  const {core, catalogue, tickMs, routes} = api.describe();
  const order = ["summary", "records"];
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || !order.some(name => routes.includes(name))) {
    return {state: "unsupported", min: null};
  }

  let remaining = 2048;
  for (const name of order) {
    if (!routes.includes(name) || remaining === 0) continue;
    const {status, min, verified, bytes} = api.read(name);
    if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes > remaining) break;
    remaining -= bytes;
    if (status === "observed" && verified === true && Number.isFinite(min)) {
      return {state: min < 90 ? "alert" : "clear", min};
    }
  }
  return {state: "unknown", min: null};
}
