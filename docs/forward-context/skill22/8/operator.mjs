export function watch(api) {
  const routes = new Set(api.eligible());
  for (const route of routes) {
    const result = api.check(route);
    if (result !== null) return result;
  }
  return {state: routes.size ? "unknown" : "unsupported", min: null};
}
