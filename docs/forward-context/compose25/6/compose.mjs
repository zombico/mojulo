export function compose(host, options) {
  const { core, catalogue, tickMs, routes } = host.describe();
  const result = (state, min = null, audit = "none", report) => ({
    state, min, audit,
    contradicted: report?.contradicted ?? [],
    incomplete: report?.incomplete ?? []
  });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || !routes.length) {
    return result("unsupported");
  }
  const canCover = new Set(routes).size <= options.cap;
  if (!canCover && options.mode === "strict") return result("conflict");

  const first = host.call("economy");
  const failed = first.state === "unknown";
  if (!failed && first.min >= options.cutoff) return result("clear", first.min);

  // Neither fallback nor a summary-first alarm is guaranteed to stay on
  // the cheapest route. Use the verified first result alone under this cap.
  if (!canCover) return result(failed ? "unknown" : "alert", first.min, "deferred");

  const report = host.call("audit");
  const evidence = failed ? host.call("recovery") : first;
  if (evidence.state === "unknown") return result("unknown", null, "complete", report);

  // Audit has populated every receipt, so alarm adds no physical reads.
  const decision = host.call("alarm");
  return result(decision.state, evidence.min, "complete", report);
}
