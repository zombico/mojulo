export function perform(api, options) {
  const { core, catalogue, tickMs, routes } = api.describe();
  const result = (state, min = null) => ({ state, min, contradicted: [], incomplete: [] });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 || routes.length === 0) {
    return result("unsupported");
  }

  const order = options.preferred === "records"
    ? ["records", "summary"]
    : ["summary", "records"];
  let attempts = 0;
  for (const name of order) {
    if (!routes.includes(name)) continue;
    const { status, min, verified } = api.read(name);
    attempts++;
    if (status === "observed" && Number.isFinite(min) && verified === true) {
      return result(attempts === 1 ? "direct" : "recovered", min);
    }
  }
  return result("unknown");
}
