export function perform(api, options) {
  const { core, catalogue, tickMs, routes } = api.describe();
  const result = (state, min = null) => ({
    state, min, contradicted: [], incomplete: []
  });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" ||
      tickMs !== 50 || routes.length === 0) {
    return result("unsupported");
  }

  const preferred = options.preferred ?? options.prefer ?? options.preferredRoute;
  const order = preferred === "records" ? ["records", "summary"] : ["summary", "records"];
  let failed = false;
  for (const route of order) {
    if (!routes.includes(route)) continue;
    const { status, verified, min } = api.read(route);
    if (status === "observed" && verified) {
      return result(failed ? "recovered" : "direct", min);
    }
    failed = true;
  }
  return result("unknown");
}
