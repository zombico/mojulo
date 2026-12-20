export function watch(api) {
  let remaining = 2048;
  const { core, catalogue, tickMs, routes } = api.describe();
  const priority = [["summary", 60], ["records", 996]];
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || !priority.some(([name]) => routes.includes(name))) {
    return { state: "unsupported", min: null };
  }

  for (const [name, bound] of priority) {
    if (!routes.includes(name) || bound > remaining) continue;
    const result = api.read(name);
    if (!Number.isSafeInteger(result?.bytes) || result.bytes < 0) break;
    remaining -= result.bytes;
    if (remaining < 0) break;
    const { status, verified, min } = result;
    if (status === "observed" && verified === true && Number.isFinite(min)) {
      return { state: min < 90 ? "alert" : "clear", min };
    }
  }
  return { state: "unknown", min: null };
}
