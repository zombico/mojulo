export function compose(host, options) {
  const { core, catalogue, tickMs, routes } = host.describe();
  const simple = (state, min = null, audit = "none") => ({
    state, min, audit, contradicted: [], incomplete: []
  });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || routes.length === 0) {
    return simple("unsupported");
  }

  const canAudit = new Set(routes).size <= options.cap;
  if (!canAudit && options.mode === "strict") return simple("conflict");

  const first = host.call("economy");
  if (first.state === "measured" && first.min >= options.cutoff) {
    return simple("clear", first.min);
  }
  if (!canAudit) {
    return first.state === "measured"
      ? simple("alert", first.min, "deferred")
      : simple("unknown", null, "deferred");
  }

  // Recovery makes any fallback receipt available to both remaining children.
  if (first.state === "unknown") host.call("recovery");
  const { contradicted, incomplete } = host.call("audit");
  const { state, min } = host.call("alarm");
  return { state, min, audit: "complete", contradicted, incomplete };
}
