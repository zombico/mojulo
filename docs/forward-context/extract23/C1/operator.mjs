export function watch(api) {
  const { core, catalogue, tickMs, routes } = api.describe();
  const priority = ["summary", "records"];
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || !priority.some(name => routes.includes(name))) {
    return { state: "unsupported", min: null };
  }

  let remaining = 2048;
  for (const name of priority) {
    if (remaining === 0) break;
    if (!routes.includes(name)) continue;
    const { status, verified, min, bytes } = api.read(name);
    if (!Number.isInteger(bytes) || bytes < 0 || bytes > remaining) break;
    remaining -= bytes;
    if (status === "observed" && verified === true && Number.isFinite(min)) {
      return { state: min < 90 ? "alert" : "clear", min };
    }
  }
  return { state: "unknown", min: null };
}
