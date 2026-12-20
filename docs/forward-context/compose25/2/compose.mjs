export function compose(host, options) {
  const { core, catalogue, tickMs, routes } = host.describe();
  const result = (state, min = null, audit = "none") => ({
    state, min, audit, contradicted: [], incomplete: []
  });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || routes.length === 0) {
    return result("unsupported");
  }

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

  const { contradicted, incomplete } = host.call("audit");
  const evidence = first.state === "unknown" ? host.call("recovery") : first;
  const decision = host.call("alarm");
  // With shared receipts, failed recovery leaves no verified route for alarm.
  const { state, min } = evidence.state === "unknown" ? evidence : decision;
  return { state, min, audit: "complete", contradicted, incomplete };
}
