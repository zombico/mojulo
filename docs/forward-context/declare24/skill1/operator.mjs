export function perform(api, options) {
  const { core, catalogue, tickMs, routes, quote } = api.describe();
  const result = (state, min = null) => ({
    state, min, contradicted: [], incomplete: []
  });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || routes.length === 0) {
    return result("unsupported");
  }

  const cheapest = routes.reduce((best, name) =>
    quote[name] < quote[best] ? name : best
  );
  const { status, min, verified } = api.read(cheapest);
  if (status === "observed" && Number.isFinite(min) && verified === true) {
    return result("measured", min);
  }
  return result("unknown");
}
