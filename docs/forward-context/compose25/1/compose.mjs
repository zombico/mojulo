export function compose(host, options) {
  const { core, catalogue, tickMs, routes } = host.describe();
  const result = (state, min = null, audit = "none") => ({
    state, min, audit, contradicted: [], incomplete: []
  });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || routes.length === 0) {
    return result("unsupported");
  }

  // A full investigation can touch every distinct route, including the first.
  const canAudit = new Set(routes).size <= options.cap;
  if (!canAudit && options.mode === "strict") return result("conflict");

  const first = host.call("economy");
  if (first.state === "measured" && first.min >= options.cutoff) {
    return result("clear", first.min);
  }
  if (!canAudit) {
    return first.state === "measured"
      ? result("alert", first.min, "deferred")
      : result("unknown", null, "deferred");
  }

  const evidence = first.state === "unknown" ? host.call("recovery") : first;
  const { contradicted, incomplete } = host.call("audit");
  const decision = host.call("alarm");
  // All verified observations cover the same window.
  const min = decision.state === "unknown" ? null : evidence.min;
  return { state: decision.state, min, audit: "complete", contradicted, incomplete };
}
