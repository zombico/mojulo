export function perform(api, options) {
  const { core, catalogue, tickMs, routes } = api.describe();
  const contradicted = [];
  const incomplete = [];

  if (core !== "mojulo/1" || catalogue !== "0.3.0" ||
      tickMs !== 50 || routes.length === 0) {
    return { state: "unsupported", min: null, contradicted, incomplete };
  }

  for (const name of new Set(routes)) {
    const { status, verified } = api.read(name);
    if (status === "incomplete") {
      incomplete.push(name);
    } else if (status === "observed" && !verified) {
      contradicted.push(name);
    }
  }

  return {
    state: "audited",
    min: null,
    contradicted: contradicted.sort(),
    incomplete: incomplete.sort()
  };
}
