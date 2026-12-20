export function watch(api) {
  let remaining = 2048;
  const host = api.describe();
  if (host?.core !== "mojulo/1" || host.catalogue !== "0.3.0" ||
      host.tickMs !== 50 || !Array.isArray(host.routes) ||
      !(host.routes.includes("summary") || host.routes.includes("records"))) {
    return { state: "unsupported", min: null };
  }

  for (const [name, bound] of [["summary", 60], ["records", 996]]) {
    if (!host.routes.includes(name) || bound > remaining) continue;
    const result = api.read(name);
    const bytes = result?.bytes;
    if (!Number.isSafeInteger(bytes) || bytes < 0) break;
    remaining -= bytes;
    if (remaining < 0) break;

    if (result.status === "observed" && result.verified === true &&
        Number.isFinite(result.min)) {
      const min = result.min;
      return { state: min < 90 ? "alert" : "clear", min };
    }
  }
  return { state: "unknown", min: null };
}
