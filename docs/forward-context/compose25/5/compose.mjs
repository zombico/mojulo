export function compose(host, options) {
  const { core, catalogue, tickMs, routes } = host.describe();
  const result = (state, min = null, audit = "none", report = null) => ({
    state, min, audit,
    contradicted: report ? report.contradicted : [],
    incomplete: report ? report.incomplete : []
  });

  if (core !== "mojulo/1" || catalogue !== "0.3.0" || tickMs !== 50 ||
      !Array.isArray(routes) || routes.length === 0) {
    return result("unsupported");
  }

  const canAudit = new Set(routes).size <= options.cap;
  if (!canAudit && options.mode === "strict") return result("conflict");

  const probe = host.call("economy");
  const measured = probe.state === "measured";
  if (measured && probe.min >= options.cutoff) {
    return result("clear", probe.min);
  }
  if (!canAudit) {
    return measured ? result("alert", probe.min, "deferred")
                    : result("unknown", null, "deferred");
  }

  const report = host.call("audit");
  // All installed receipts are now cached. A failed probe leaves at most
  // one route capable of supplying a verified minimum.
  if (!measured) {
    const retry = host.call("recovery");
    if (retry.state === "unknown") return result("unknown", null, "complete", report);
  }
  const alarm = host.call("alarm");
  return result(alarm.state, alarm.min, "complete", report);
}
