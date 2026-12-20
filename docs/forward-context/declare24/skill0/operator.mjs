export function perform(api, options) {
  const { core, catalogue, tickMs, routes } = api.describe();
  const result = (state, min = null) => ({
    state, min, contradicted: [], incomplete: []
  });

  if (core !== 'mojulo/1' || catalogue !== '0.3.0' ||
      tickMs !== 50 || routes.length === 0) {
    return result('unsupported');
  }

  for (const name of ['summary', 'records']) {
    if (!routes.includes(name)) continue;
    const { status, min, verified } = api.read(name);
    if (status === 'observed' && verified === true && Number.isFinite(min)) {
      return result(min < options.cutoff ? 'alert' : 'clear', min);
    }
  }

  return result('unknown');
}
