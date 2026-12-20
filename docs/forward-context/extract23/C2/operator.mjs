export function watch(api) {
  const { core, catalogue, tickMs, routes } = api.describe();
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) ||
      (!routes.includes("summary") && !routes.includes("records"))) {
    return { state: "unsupported", min: null };
  }

  let remaining = 2048;
  for (const [name, estimatedBytes] of [["summary", 61], ["records", 996]]) {
    if (!routes.includes(name)) continue;
    if (remaining < estimatedBytes) break;
    const { status, verified, min, bytes } = api.read(name);
    if (!Number.isInteger(bytes) || bytes < 0 || bytes > remaining) break;
    remaining -= bytes;
    if (status === "observed" && verified === true && Number.isFinite(min)) {
      return { state: min < 90 ? "alert" : "clear", min };
    }
  }
  return { state: "unknown", min: null };
}
