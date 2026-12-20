export function compose(host, options) {
  const { core, catalogue, tickMs, routes } = host.describe();
  const result = (state, min = null, audit = "none", report = null) => ({
    state, min, audit,
    contradicted: report ? report.contradicted : [],
    incomplete: report ? report.incomplete : []
  });
  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || !routes.length) return result("unsupported");

  const fits = new Set(routes).size <= options.cap;
  if (!fits && options.mode === "strict") return result("conflict");

  const first = host.call("economy");
  const measured = first.state === "measured";
  if (measured && first.min >= options.cutoff) return result("clear", first.min);

  // No other child is guaranteed to stay on the cheapest route.
  if (!fits) return measured
    ? result("alert", first.min, "deferred")
    : result("unknown", null, "deferred");

  const report = host.call("audit");
  if (!measured) {
    const fallback = host.call("recovery");
    if (fallback.state === "unknown") return result("unknown", null, "complete", report);
  }
  // Full coverage makes the summary-first alarm free of extra physical reads.
  const decision = host.call("alarm");
  return result(decision.state, decision.min, "complete", report);
}
